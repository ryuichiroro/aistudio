// 遊び心地の調整（GD 35 章）: 移動で攻撃しない、アイテムの確認、レベルアップの表示、スキルの入れ替え画面の中身。
import { test } from "node:test";
import assert from "node:assert/strict";
import { ALLOT_TEXT } from "../src/data/allot.js";
import { skillDesc } from "../src/data/skill-desc.js";
import { reduce } from "../src/core/reduce.js";
import { expForNext } from "../src/core/progress.js";
import { monsterStats } from "../src/core/monster.js";
import { playerPower } from "../src/core/effective.js";
import { INVENTORY_MAX } from "../src/data/rules.js";
import { HERO_SKILLS, SKILLS } from "../src/data/skills.js";
import { KEY_BINDINGS } from "../src/data/keys.js";
import { asksFoot, awaitsAnswer, footOptions } from "../src/input/foot.js";
import { allyLevelViews, allyNews, footDetail, levelUpView, skillFacts } from "../src/ui/play-text.js";
import { facingAfter } from "../src/ui/facing.js";
import { fromAscii } from "./helpers.js";

/** @typedef {import("../src/core/reduce.js").GameState} GameState */
/** @typedef {import("@kit/grid").Dir} Dir */

const room = [{ x: 1, y: 1, w: 5, h: 3 }];
const arena = () => fromAscii(["#######", "#.....#", "#.@mM.#", "#.....#", "#######"], { rooms: room });
/** @param {Dir} dir */
const step = (dir) => /** @type {const} */ ({ type: "move", dir, pickup: false, bump: false });

test("敵のいる方へ移動しようとしても向きが変わるだけ: ターン・敵・仲間・乱数・ログは動かない", () => {
  const s = arena();
  const next = reduce(s, step("e"));
  assert.equal(next, s, "state はそのまま");
  assert.equal(facingAfter("s", step("e"), s), "e", "向きは変わる");
  s.player.ail.bind = 3;
  assert.equal(reduce(s, step("e")), s, "足止め中も同じ");
  const free = reduce(arena(), step("w"));
  assert.deepEqual([free.player.x, free.turn], [1, 1], "敵のいない方へは動く");
});

test("設定「ぶつかると攻撃」が ON（bump: true）なら、前と同じく攻撃になる", () => {
  const s = arena();
  const bump = reduce(s, { type: "move", dir: "e", bump: true });
  assert.equal(bump.turn, 1);
  assert.deepEqual(bump, reduce(s, { type: "attack", dir: "e" }));
  assert.deepEqual(bump, reduce(s, { type: "attack", id: 1 }));
});

test("攻撃: 向いている方の隣の敵に当たる。敵がいない・壁・角の向こうならログだけでターンを使わない", () => {
  const s = arena();
  const hit = reduce(s, { type: "attack", dir: "e" });
  assert.equal(hit.turn, 1);
  assert.ok(hit.events.some((e) => e.kind === "attack" && e.attacker === "player" && e.target === 1));
  for (const dir of /** @type {Dir[]} */ (["w", "n", "se"])) {
    const miss = reduce(s, { type: "attack", dir });
    assert.deepEqual([miss.turn, miss.rngState, miss.monsters, miss.player], [0, s.rngState, s.monsters, s.player], dir);
    assert.match(miss.log.at(-1) ?? "", /相手がいない/);
  }
  const corner = fromAscii(["####", "##m#", "#@##", "####"]);
  assert.equal(reduce(corner, { type: "attack", dir: "ne" }).turn, 0, "角の向こうには届かない");
  assert.equal(reduce(s, { type: "attack", dir: /** @type {any} */ ("up") }), s);
  const asleep = arena();
  asleep.player.ail.sleep = 2;
  assert.equal(reduce(asleep, { type: "attack", dir: "e" }).turn, 1, "眠っていれば眠ったまま 1 ターン過ぎる");
});

test("仲間のいるマスへの移動は、ぶつかっても攻撃しない設定でも入れ替わる", () => {
  const s = fromAscii(["#####", "#@M.#", "#####"], { rooms: [{ x: 1, y: 1, w: 3, h: 1 }] });
  assert.equal(reduce(s, step("e")).player.x, 2);
});

test("攻撃と向きのキーは、ほかのキーと重ならない", () => {
  assert.deepEqual([KEY_BINDINGS.KeyF, KEY_BINDINGS.KeyX], [{ type: "attack" }, { type: "turn" }]);
  for (const type of ["attack", "turn"]) assert.equal(Object.values(KEY_BINDINGS).filter((k) => k.type === type).length, 1);
});

/** 東隣に kind が落ちている @param {string} kind @param {string[]} [inventory] */
function beside(kind, inventory = []) {
  const s = fromAscii(["######", "#@...#", "######"], { rooms: [{ x: 1, y: 1, w: 4, h: 1 }] });
  s.items = [{ kind, x: 2, y: 1 }];
  s.inventory = inventory;
  return s;
}
const ASKED = /** @type {const} */ ({ step: "menu", cursor: 0, asked: true });

test("アイテムの確認: 乗ったときだけ出す。拾うはターンを使わず、拾わないは何もしない", () => {
  const s = beside("bread");
  const on = reduce(s, step("e"));
  assert.deepEqual([on.turn, on.items.length, on.inventory.length], [1, 1, 0], "乗っただけでは拾わない");
  assert.ok(asksFoot(s, on, step("e")));
  assert.ok(!asksFoot(on, reduce(on, { type: "wait" }), { type: "wait" }), "乗ったままなら聞き直さない");
  assert.ok(!asksFoot(s, s, step("w")), "動けなかったら聞かない");
  const [take, use, leave] = footOptions(on, ASKED);
  assert.equal(use.use, true);
  assert.deepEqual(take.action, { type: "pickup", free: true });
  assert.ok(leave.close && !leave.action);
  const taken = reduce(on, /** @type {any} */ (take.action));
  assert.deepEqual([taken.inventory, taken.items, taken.turn, taken.rngState], [["bread"], [], on.turn, on.rngState]);
  assert.equal(reduce(on, { type: "pickup" }).turn, 2, "足元ボタン・G キーで拾うと 1 ターン");
  assert.deepEqual(footOptions(on, { step: "menu", cursor: 0 })[0].action, { type: "pickup" });
  assert.equal(reduce(taken, { type: "pickup", free: true }), taken, "足元に何もなければ何もしない");
});

test("アイテムの確認: いっぱいなら「交換する」を選べる（1 ターン使う）", () => {
  const s = beside("bread", new Array(INVENTORY_MAX).fill("herb"));
  const on = reduce(s, step("e"));
  assert.ok(asksFoot(s, on, step("e")));
  const [swap, , leave] = footOptions(on, ASKED);
  assert.ok(swap.next && !swap.disabled && leave.close);
  assert.equal(reduce(on, { type: "pickup", free: true }), on, "いっぱいなら拾えない");
  const give = footOptions(on, { ...ASKED, step: "swap" })[0];
  const after = reduce(on, /** @type {any} */ (give.action));
  assert.deepEqual([after.inventory[0], after.turn], ["bread", on.turn + 1]);
});

test("アイテムに乗ったときの設定: 自動で拾う（pickup: true）は移動の 1 ターンで拾い、拾わない（false）は残す", () => {
  const auto = reduce(beside("bread"), { type: "move", dir: "e", pickup: true, bump: false });
  assert.deepEqual([auto.inventory, auto.turn], [["bread"], 1]);
  assert.ok(!asksFoot(beside("bread"), auto, step("e")), "拾ったあとは聞くものがない");
  const leave = reduce(beside("bread"), step("e"));
  assert.deepEqual([leave.inventory, leave.items.length, leave.turn], [[], 1, 1]);
});

test("「自動で拾う」は、持ち物がいっぱいで拾えなかったときだけ確認を出す。「拾わない」は出さない", () => {
  const go = /** @type {const} */ ({ type: "move", dir: "e", pickup: true, bump: true });
  const room = beside("bread"), picked = reduce(room, go);
  assert.deepEqual([picked.inventory, asksFoot(room, picked, go, "auto")], [["bread"], false]);
  assert.ok(picked.log.some((l) => l.includes("パン")), "拾った物はログに出る");
  const full = beside("bread", new Array(INVENTORY_MAX).fill("herb")), on = reduce(full, go);
  assert.deepEqual([on.items.length, on.inventory.includes("bread"), asksFoot(full, on, go, "auto")], [1, false, true]);
  assert.equal(asksFoot(full, on, go, "leave"), false);
});

test("「ぶつかると攻撃」が ON でも、仲間のマスへの移動は入れ替わる", () => {
  const s = fromAscii(["#####", "#@M.#", "#####"]);
  const next = reduce(s, { type: "move", dir: "e", pickup: true, bump: true });
  assert.deepEqual([next.player.x, next.allies[0].hp, next.turn], [2, s.allies[0].hp, 1]);
});

test("アイテムの確認は、仲間の申し出・スキルの入れ替え・階段の確認に答えるまで待つ", () => {
  const s = beside("bread");
  assert.ok(!awaitsAnswer(s));
  assert.ok(awaitsAnswer({ ...s, stairsPrompt: true }));
  assert.ok(awaitsAnswer({ ...s, skillOffer: { who: "player", skill: "whirl" } }));
});

test("アイテムの説明: 装備品なら今の装備との能力の差も出す", () => {
  const at = (/** @type {string} */ kind) => reduce(beside(kind), step("e"));
  assert.deepEqual(footDetail(at("bread")), ["満腹度を 50 回復する"]);
  const bare = at("club");
  assert.deepEqual(footDetail(bare).slice(1), ["今の装備: なし", "付け替えると: 攻撃 +3"]);
  bare.player.equipment.weapon = "dagger";
  assert.equal(footDetail(bare)[2], "付け替えると: 攻撃 −3");
  bare.player.equipment.weapon = "club";
  assert.equal(footDetail(bare)[2], "能力の差はない");
});

/** 東隣の弱った敵を、経験値 exp を持って倒す @param {number} exp @param {number} monsterLevel */
function kill(exp, monsterLevel) {
  const s = fromAscii(["#######", "#M@m..#", "#######"], { rooms: [{ x: 1, y: 1, w: 5, h: 1 }], level: 1 });
  s.player.exp = s.allies[0].exp = exp;
  s.monsters[0].level = monsterLevel;
  s.monsters[0].hp = 1;
  for (let seed = 1; seed < 50; seed++) {
    const next = reduce({ ...s, rngState: seed }, { type: "attack", dir: "e" });
    if (next.kills > 0) return { s, next };
  }
  throw new Error("倒せなかった");
}

test("レベルアップの出来事: 1 レベルごとに能力の前と後（装備込み）が載り、身につけるものを選ぶ", () => {
  const { s, next } = kill(expForNext(1) - 1, 1);
  const up = next.events.find((e) => e.kind === "levelUp" && e.unit === "player");
  assert.ok(up?.kind === "levelUp");
  assert.equal(up.level, 2);
  assert.deepEqual(up.before, playerPower(s));
  assert.deepEqual(up.after, playerPower(next));
  assert.equal(next.levelChoice?.level, 2);
  const view = levelUpView(next.events);
  assert.deepEqual([view?.from, view?.to], [1, 2]);
  assert.deepEqual(view?.stats.find((x) => x.label === "攻撃"), { label: "攻撃", before: up.before.atk, after: up.after.atk });
});

test("レベルアップの画面: 一度に 2 つ以上上がったら 1 つにまとめ、上がらなかった能力は出さない", () => {
  const { s, next } = kill(0, 30);
  const ups = next.events.filter((e) => e.kind === "levelUp" && e.unit === "player");
  assert.ok(ups.length >= 2);
  const view = levelUpView(next.events);
  assert.deepEqual([view?.from, view?.to], [1, next.player.level]);
  assert.deepEqual(view?.stats.find((x) => x.label === "攻撃"), { label: "攻撃", before: playerPower(s).atk, after: playerPower(next).atk });
  assert.equal((next.levelChoice?.pending.length ?? 0) + 1, ups.length, "上がった回数だけ選ぶ");
  assert.equal(levelUpView([]), null);
  const flat = { hp: 10, atk: 5, def: 3, spd: 5, luk: 3 };
  const one = levelUpView([{ kind: "levelUp", unit: "player", level: 2, before: flat, after: { ...flat, def: 4 }, learned: null }]);
  assert.deepEqual([one?.stats, one?.points], [[{ label: "防御", before: 3, after: 4 }], ALLOT_TEXT.gained(1)]);
});

test("仲間のレベルアップ: 上がった能力をログに 1 行、カードに短い文を出す", () => {
  const { s, next } = kill(expForNext(1) - 1, 1);
  const a = next.allies[0];
  const gain = monsterStats(a).hp - monsterStats(s.allies[0]).hp;
  assert.ok(gain > 0);
  assert.equal(next.log.filter((l) => l.includes("は Lv 2 になった（") && l.includes(`最大 HP +${gain}`)).length, 1);
  assert.match(allyNews(next.events, a.id) ?? "", new RegExp(`^Lv 2！ 最大 HP \\+${gain}`));
  assert.equal(allyNews(next.events, 999), null);
});

test("仲間のレベルアップの札: 全部の能力の前と後を出し、2 つ以上上がったらまとめ、覚えたスキルの名前も出す（GD 81 章）", () => {
  const { s, next } = kill(expForNext(1) - 1, 1);
  const [view] = allyLevelViews(next);
  assert.deepEqual([view.id, view.from, view.to, view.stats.length], [next.allies[0].id, 1, next.allies[0].level, 5]);
  assert.deepEqual([view.stats[0].before, view.stats[0].after], [monsterStats(s.allies[0]).hp, monsterStats(next.allies[0]).hp]);
  const flat = { hp: 10, atk: 5, def: 3, spd: 5, luk: 3 };
  const id = next.allies[0].id;
  const events = /** @type {import("../src/core/log.js").GameEvent[]} */ ([
    { kind: "levelUp", unit: id, level: 2, before: flat, after: { ...flat, hp: 12 }, learned: "whirl" },
    { kind: "levelUp", unit: id, level: 3, before: { ...flat, hp: 12 }, after: { ...flat, hp: 15 }, learned: null },
  ]);
  const [both] = allyLevelViews({ ...next, events });
  assert.deepEqual([both.from, both.to, both.stats[0].before, both.stats[0].after, both.learned], [1, 3, 10, 15, ["つむじ払い"]]);
  assert.deepEqual(allyLevelViews({ ...next, events: [] }), []);
});

test("スキルの入れ替え画面: どのスキルにも効果・範囲・威力・クールタイムの行がある", () => {
  for (const s of SKILLS) if (s.art) assert.deepEqual(skillFacts(s.id, true).lines, [s.desc], "大技は、待ちも枠もないので全文だけ（GD 249.5）");
  for (const s of SKILLS.filter((k) => !k.art)) for (const hero of [true, false]) {
    const f = skillFacts(s.id, hero);
    assert.equal(f.name, s.name);
    assert.deepEqual([f.lines[0], f.lines[3]], [skillDesc(s), `クールタイム: ${s.cooldown} ターン`]);
    assert.match(f.lines[1], /^範囲: .+/);
    assert.match(f.lines[2], /^威力: .+/);
    assert.doesNotMatch(f.lines.join(), /undefined|NaN/, s.id);
  }
  assert.equal(skillFacts("rockbreak", true).lines[2], "威力: 攻撃 ×1.6");
  assert.equal(HERO_SKILLS.max, 6);
});
