// 個性のある装備 15 個（GD 70 章）、中ボスの落とし物、レア度とエピックの見た目（GD 71 章）。
import { test } from "node:test";
import assert from "node:assert/strict";
import { FX, FX_COLORS } from "../src/data/fx.js";
import { eventTimes } from "../src/ui/fx-timing.js";
import { createRng } from "@kit/rng";
import { reduce } from "../src/core/reduce.js";
import { damageEnemy, enemyAttack, leadRate, playerAttack } from "../src/core/actions.js";
import { guardRate, strikeRate } from "../src/core/gear-effects.js";
import { emptyEquipment } from "../src/core/equipment.js";
import { playerPower } from "../src/core/effective.js";
import { monsterStats } from "../src/core/monster.js";
import { MORE_GEAR } from "../src/data/gear-more.js";
import { ITEMS, itemById } from "../src/data/items.js";
import { UNIQUE_MIDBOSSES } from "../src/data/midbosses.js";
import { RARITY_NAMES, TEXT } from "../src/data/view.js";
import { SFX } from "../src/data/sound.js";
import { createFx } from "../src/ui/fx.js";
import { epicWeaponOf, wearsEpic } from "../src/ui/epic.js";
import { soundCues } from "../src/ui/sound-cues.js";
import { fromAscii } from "./helpers.js";

/** @typedef {import("../src/core/reduce.js").GameState} GameState */

const ROWS = ["#######", "#.m...#", "#M@m..#", "#.....#", "#######"];
/** 装備を着けた主人公と、隣の敵 2 体（倒れないよう HP を多く） @param {...string} ids @returns {GameState} */
function wearing(...ids) {
  const s = fromAscii(ROWS, { rooms: [{ x: 1, y: 1, w: 5, h: 3 }] });
  for (const id of ids) s.player.equipment[/** @type {"weapon" | "armor" | "accessory"} */ (itemById(id).slot)] = id;
  for (const m of s.monsters) m.hp = 9999;
  return s;
}
const gear = (/** @type {string} */ id) => ({ ...emptyEquipment(), [/** @type {string} */ (itemById(id).slot)]: id });
const right = (/** @type {GameState} */ s) => s.monsters.findIndex((m) => m.x === 3 && m.y === 2);
/** 主人公の攻撃を、当たるシードで 1 回 @param {() => GameState} make @param {(s: GameState) => boolean} [ok] */
function strike(make, ok = () => true) {
  for (let seed = 1; seed < 400; seed++) {
    const s = make();
    playerAttack(s, createRng(seed), right(s));
    const e = s.events.find((x) => x.kind === "attack");
    if (e?.kind === "attack" && e.hit && ok(s)) return { s, damage: e.damage };
  }
  throw new Error("当たらない");
}

test("武器・防具・装飾が 5 つずつあり、特殊効果は互いにも、前からある装備とも重ならない", () => {
  for (const slot of ["weapon", "armor", "accessory"]) assert.equal(MORE_GEAR.filter((g) => g.slot === slot).length, 5, slot);
  const specials = MORE_GEAR.flatMap((g) => g.special ?? []);
  assert.equal(new Set(specials).size, 14, "荒鬼の面だけは能力値の損得が個性");
  const old = new Set(ITEMS.filter((i) => !i.id.startsWith("lord")).filter((i) => !MORE_GEAR.includes(i)).map((i) => i.special));
  assert.ok(specials.every((x) => !old.has(x)));
  for (const g of MORE_GEAR) if (g.special && g.amount < 1) assert.ok(g.description.includes(`${Math.round(g.amount * 100)}%`), g.id);
});

test("夢見の木槌・凍て糸の鞭: 当たると眠り・足止めにする。中ボスには短い", () => {
  for (const [id, ail] of /** @type {const} */ ([["dreammallet", "sleep"], ["frostwhip", "bind"]])) {
    const { s } = strike(() => wearing(id), (x) => x.monsters[right(x)].ail[ail] > 0);
    assert.equal(s.monsters[right(s)].ail[ail], itemById(id).turns);
    const boss = strike(() => { const x = wearing(id); x.monsters[right(x)].home = { x: 1, y: 1 }; return x; }, (x) => x.monsters[right(x)].ail[ail] > 0).s;
    assert.equal(boss.monsters[right(boss)].ail[ail], itemById(id).strongTurns);
  }
});

test("追い風の双剣: 同じ相手にもう一度。旋風の戟: 隣のほかの敵にも", () => {
  const twin = strike(() => wearing("twinblades"));
  assert.equal(9999 - twin.s.monsters[right(twin.s)].hp, twin.damage + Math.max(1, Math.floor(twin.damage * itemById("twinblades").amount)));
  const gale = strike(() => wearing("galehalberd"));
  const other = gale.s.monsters.find((m) => m.y === 1);
  assert.equal(9999 - (other?.hp ?? 0), Math.max(1, Math.floor(gale.damage * itemById("galehalberd").amount)));
  assert.equal(9999 - gale.s.monsters[right(gale.s)].hp, gale.damage);
});

test("背水の刀・一番槍の羽根飾り・綿雲の羽織・不動の胴丸: HP の割合で倍率が変わる", () => {
  const m = wearing().monsters[0];
  m.hp = 1;
  assert.deepEqual([strikeRate(gear("lastblade"), m, 1), strikeRate(gear("lastblade"), m, 0.5)], [1, 1.5]);
  assert.equal(strikeRate(gear("vanfeather"), m), 1);
  m.hp = monsterStats(m).hp;
  assert.equal(strikeRate(gear("vanfeather"), m), 1.5);
  assert.deepEqual([1, 0.9, 0.5].map((r) => guardRate(gear("cloudcoat"), r)), [0.5, 1, 1]);
  assert.deepEqual([1, 0.9, 0.5].map((r) => guardRate(gear("steadfast"), r)), [1, 1, 0.7]);
});

test("霜降りの鎧は受けた相手を足止めし、軽業師の装束は外れた相手に反撃する", () => {
  const seen = { bind: false, counter: false };
  for (let seed = 1; seed < 400; seed++) {
    const a = wearing("frostmail");
    a.player.hp = 999;
    enemyAttack(a, createRng(seed), a.monsters[0], a.player);
    if (a.monsters[0].ail.bind > 0) { seen.bind = true; assert.equal(a.monsters[0].ail.bind, itemById("frostmail").turns); }
    const b = wearing("tumblersuit");
    b.player.hp = 999;
    enemyAttack(b, createRng(seed), b.monsters[0], b.player);
    const missed = b.events.some((e) => e.kind === "attack" && !e.hit);
    assert.equal(b.monsters[0].hp < 9999, missed, "外れたときだけ反撃");
    if (missed) { seen.counter = true; assert.equal(9999 - b.monsters[0].hp, playerPower(b).atk); }
  }
  assert.deepEqual(seen, { bind: true, counter: true });
});

test("暁の聖鎧: 倒した者だけ HP が戻る。軍師の扇: 仲間の威力が上がる。薬師の指輪: 癒し草が 1.5 倍", () => {
  const s = wearing("dawnmail");
  s.player.hp = 1;
  damageEnemy(s, createRng(1), s.monsters[0], 99999, s.player);
  assert.ok(s.events.some((e) => e.kind === "heal" && e.unit === "player"));
  const other = wearing("dawnmail");
  other.player.hp = 1;
  damageEnemy(other, createRng(1), other.monsters[0], 99999, other.allies[0]);
  assert.ok(!other.events.some((e) => e.kind === "heal" && e.unit === "player"));
  assert.ok(Math.abs(leadRate(wearing("warfan")) - leadRate(wearing()) - 0.15) < 1e-9);
  const healed = (/** @type {string[]} */ ids) => {
    const x = wearing(...ids);
    x.monsters = [];
    x.player.level = 30;
    x.player.hp = 1;
    x.inventory = ["herb"];
    const e = reduce(x, { type: "use", index: 0 }).events.find((y) => y.kind === "heal");
    return e?.kind === "heal" ? e.amount : 0;
  };
  assert.deepEqual([healed([]), healed(["healring"])], [30, 45]);
});

test("荒鬼の面: 攻撃が上がって防御が下がり、符号を付けて表示する。防御は 0 より下がらない", () => {
  const [a, b] = [playerPower(wearing()), playerPower(wearing("ogremask"))];
  assert.deepEqual([b.atk - a.atk, b.def - a.def], [8, -4]);
  assert.equal(TEXT.bonusText(itemById("ogremask").bonus ?? {}), "攻撃 +8 防御 −4");
});

test("中ボスの落とし物の表は、どれも装備だけ。階に出るレア度を守る", () => {
  for (const u of UNIQUE_MIDBOSSES) {
    assert.ok(u.drops.length >= 3, u.species);
    for (const d of u.drops) {
      assert.equal(itemById(d.id).effect, "equip", `${u.species}: ${d.id}`);
      if (u.floors.min < 4) assert.notEqual(itemById(d.id).rarity, "epic", `${u.species}: ${d.id}`);
    }
  }
});

test("エピックの装備は、同じ枠のほかの装備より能力の合計が高い（武器は攻撃、防具は防御）", () => {
  assert.deepEqual(RARITY_NAMES, { rare: "レア", legendary: "レジェンダリー", epic: "エピック" });
  for (const [slot, key] of /** @type {const} */ ([["weapon", "atk"], ["armor", "def"]])) {
    const of = (/** @type {boolean} */ epic) => ITEMS.filter((i) => i.slot === slot && (i.rarity === "epic") === epic).map((i) => i.bonus?.[key] ?? 0);
    assert.ok(Math.min(...of(true)) > Math.max(...of(false)), slot);
  }
});

test("エピックの武器で当てたときだけ、赤い当たり・輪・揺れと効果音が出る", () => {
  for (const [id, epic] of /** @type {const} */ ([["galehalberd", true], ["greatsword", false]])) {
    const { s } = strike(() => wearing(id));
    const hit = s.events.find((e) => e.kind === "attack");
    assert.equal(hit ? epicWeaponOf(hit, s, s) : null, epic ? id : null);
    assert.equal(wearsEpic(s.player.equipment), epic);
    const fx = createFx({ reduced: () => false });
    fx.play(s, 0, 1);
    const kinds = fx.frame(150).overlays.map((o) => o.effect.kind);
    assert.equal(kinds.includes("wave"), epic);
    assert.equal(soundCues(s, s, { type: "wait" }, 1).some((c) => c.name === "epicHit"), epic);
  }
  assert.ok(SFX.epicHit.length > 0);
});

test("追い風の双剣の演出: 2 発目は 1 発目のあとに、もう一度踏み込んで逆向きに斬り、数字をずらして出す（GD 80 章）", () => {
  const { s } = strike(() => wearing("twinblades"));
  const i = s.events.findIndex((e) => e.kind === "damage" && e.again);
  const first = s.events.findIndex((e) => e.kind === "attack" && e.attacker === "player");
  assert.ok(i > first);
  const times = eventTimes(s.events);
  assert.ok(times[i].hit - times[first].hit >= FX.again.delay);
  const fx = createFx({ reduced: () => false });
  fx.play(s, 0, 1);
  assert.ok(fx.frame(times[i].hit).offsets.player, "2 回目の踏み込み");
  const overlays = fx.frame(times[i].hit + 1).overlays.map((o) => o.effect);
  assert.ok(overlays.some((e) => e.kind === "strike" && e.slash && e.flip));
  const xs = overlays.flatMap((e) => (e.kind === "popup" && e.color === FX_COLORS.damage ? [e.at.x] : []));
  assert.equal(new Set(xs).size, 2, "数字が重ならない");
  const gale = strike(() => wearing("galehalberd")).s;
  assert.ok(gale.events.every((e) => e.kind !== "damage" || !e.again));
});

test("エピックの武器の演出は攻撃スキルにも重なる。何体に当たっても、揺れと音は 1 回（GD 107 章）", () => {
  const play = (/** @type {string} */ weapon, /** @type {string} */ skill, targets = 2) => {
    const s = wearing(weapon);
    s.events = s.monsters.slice(0, targets).map((m) => ({ kind: "attack", from: { x: 2, y: 2 }, to: { x: m.x, y: m.y }, attacker: "player", target: m.id, hit: true, damage: 5, skill }));
    const times = eventTimes(s.events);
    const fx = createFx({ reduced: () => false });
    fx.play(s, 0, 1);
    const at = fx.frame(times[0].hit + 20);
    return { s, bursts: at.overlays.flatMap((o) => (o.effect.kind === "burst" ? [o.effect] : [])), waves: at.overlays.filter((o) => o.effect.kind === "wave").length, epicSounds: soundCues(s, s, { type: "wait" }, 1).filter((c) => c.name === "epicHit") };
  };
  const one = play("galehalberd", "crimsoncut", 1);
  assert.equal(one.bursts.length, 2, "赤い当たりとスキルの当たり");
  assert.notDeepEqual(one.bursts[0].look.colors, one.bursts[1].look.colors);
  assert.equal(one.waves, 1);
  assert.equal(play("galehalberd", "whirl").epicSounds.length, 1, "音は 1 回");
  const plain = play("greatsword", "crimsoncut", 1);
  assert.equal(plain.bursts.length, 1, "エピックでなければスキルだけ");
  assert.equal(plain.epicSounds.length, 0);
});
