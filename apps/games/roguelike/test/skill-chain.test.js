// 技つなぎの作り替え（GD 265 章）: 連続の数え方、倍率と残りターン、効く相手、札、途中セーブ、好相性、自動プレイ。
import { test } from "node:test";
import assert from "node:assert/strict";
import { createRng } from "@kit/rng";
import { STYLES, decide } from "../scripts/bot.js";
import { takeHero } from "../scripts/hero-arg.js";
import { chainTally, recordChain } from "../scripts/balance-chain.js";
import { playerPower } from "../src/core/effective.js";
import { partyDamage } from "../src/core/gear-effects.js";
import { offerWeight, pairsFor } from "../src/core/hero-synergy.js";
import { reduce } from "../src/core/reduce.js";
import { isSavedGame } from "../src/core/save.js";
import { chainUp } from "../src/core/skill-chain.js";
import { CHAIN, PASSIVES, passiveById } from "../src/data/passives.js";
import { PASSIVE_BRIEFS } from "../src/data/pick-text.js";
import { skillById } from "../src/data/skills.js";
import { effectBriefs, effectChip, effectLines, effectTip, unitEffects } from "../src/ui/effects.js";
import { passiveRows } from "../src/ui/sheet-text.js";
import { fromAscii } from "./helpers.js";

/** @typedef {import("../src/core/reduce.js").GameState} GameState */
/** @typedef {import("../src/core/reduce.js").Action} Action */

const near = (/** @type {number} */ a, /** @type {number} */ b, why = "") => assert.ok(Math.abs(a - b) < 1e-9, `${why} ${a} ≠ ${b}`);
const copy = (/** @type {GameState} */ s) => /** @type {GameState} */ (JSON.parse(JSON.stringify(s)));

/** 主人公の右に、動かず倒れない敵。待ちは、使うたびに 0 に戻す @param {string[]} [passives] @param {string[]} [skills] */
function field(passives = ["chain"], skills = ["rockbreak"]) {
  const s = fromAscii(["########", "#M@m...#", "########"], { rooms: [{ x: 1, y: 1, w: 6, h: 1 }] });
  Object.assign(s.player, { level: 20, hp: 9999, passives, skills: skills.map((id) => ({ id, cd: 0 })) });
  Object.assign(s.monsters[0], { hp: 99999, sleep: 0, skills: [] });
  s.monsters[0].ail.bind = 99;
  return s;
}
/** @param {GameState} s @param {number} [slot] */
function use(s, slot = 0) {
  const ready = copy(s);
  for (const k of ready.player.skills) k.cd = 0;
  const next = reduce(ready, { type: "skill", slot, dir: "e", target: "player" });
  assert.equal(next.turn, s.turn + 1);
  return next;
}
const wait = (/** @type {GameState} */ s) => reduce(s, { type: "wait" });
const link = (/** @type {GameState} */ s) => [s.player.flow?.n, Math.round(chainUp(s.player) * 100), s.player.link?.turns ?? 0];

test("続けた回数で +10%・+15%・+20%。残りは 2・4・6・6 ターン。重ねた数だけ掛かる", () => {
  for (const n of [1, 2, 3]) {
    let s = field(Array(n).fill("chain"));
    const got = [];
    for (let i = 0; i < 6; i++) { s = use(s); got.push(link(s)); }
    assert.deepEqual(got, [[1, 0, 0], [2, 10 * n, 2], [3, 15 * n, 4], [4, 20 * n, 6], [5, 20 * n, 6], [6, 20 * n, 6]]);
  }
});

test("1 ターン空けると 1 回目に戻り、バフは残りのターンが終わるまで残る", () => {
  let s = use(use(use(field())));
  assert.deepEqual(link(s), [3, 15, 4]);
  for (const left of [3, 2, 1]) { s = wait(s); assert.deepEqual(link(s), [3, 15, left]); }
  s = wait(s);
  assert.equal(s.player.link, undefined);
  assert.deepEqual(link(use(s)), [1, 0, 0]);
});

test("最大の段が残っている間に低い段まで組み直しても、段もターンも延びない。同じ段になったら 2 ターン延びる", () => {
  let s = field();
  for (let i = 0; i < 4; i++) s = use(s);
  s = wait(s);
  assert.deepEqual(link(s), [4, 20, 5]);
  s = use(s);
  assert.deepEqual(link(s), [1, 20, 4]);
  s = use(s);
  assert.deepEqual(link(s), [2, 20, 3], "2 回目");
  s = use(s);
  assert.deepEqual(link(s), [3, 20, 2], "3 回目");
  assert.deepEqual(link(use(s)), [4, 20, 4], "4 回目で同じ段");
});

test("補助・回復・専用技・大技も、同じ技でも数える。パッシブがなくても回数は数える", () => {
  const s = field(["chain"], ["shell", "soothe", "kinship", "stepslash", "rally"]);
  let t = s;
  for (let slot = 0; slot < 5; slot++) { t = use(t, slot); assert.equal(t.player.flow?.n, slot + 1, t.player.skills[slot].id); }
  const art = copy(use(use(field())));
  Object.assign(art, { hero: "A", encore: { until: art.turn + 1 } });
  art.player.art = "fullmoon";
  assert.equal(reduce(art, { type: "art" }).player.flow?.n, 3, "大技");
  let none = field([]);
  for (let i = 0; i < 4; i++) none = use(none);
  assert.deepEqual([none.player.flow?.n, none.player.link], [4, undefined]);
});

/** 会心を出さない乱数での、主人公か仲間のダメージ @param {GameState} s @param {string} [id] @param {boolean} [ally] */
const damage = (s, id, ally = false) => partyDamage(s, { ...createRng(1), chance: () => false }, ally ? s.allies[0] : s.player, s.monsters[0], 10000, id ? skillById(id) : undefined);

test("効くのは主人公の攻撃と攻撃の技だけ。続けたその技から効く。毒・壁当て・アイテムには効かない", () => {
  const s = field();
  const on = copy(s);
  on.player.link = { step: 4, turns: 3 };
  assert.deepEqual([damage(on), damage(on, "rockbreak")], [damage(s) * 1.2, damage(s, "rockbreak") * 1.2].map((n) => Math.floor(n + 1e-9)));
  assert.equal(damage(on, undefined, true), damage(s, undefined, true), "仲間");
  const hurt = (/** @type {GameState} */ t, /** @type {Action} */ action) => { const m = reduce(t, action).monsters[0]; return t.monsters[0].hp - m.hp; };
  for (const t of [s, on]) { t.allies = []; t.monsters[0].ail.poison = 5; t.inventory = ["pebble"]; delete t.counts; }
  assert.ok(hurt(s, { type: "wait" }) > 0);
  assert.equal(hurt(on, { type: "wait" }), hurt(s, { type: "wait" }), "毒");
  assert.equal(hurt(on, { type: "use", index: 0, dir: "e" }), hurt(s, { type: "use", index: 0, dir: "e" }), "アイテム");
  const slam = (/** @type {GameState} */ t) => { const c = fromAscii(["#####", "#@m##", "#####"]); Object.assign(c.player, { ...t.player, x: 1, y: 1, passives: ["chain", "slam"], skills: [{ id: "shove", cd: 0 }] }); c.monsters[0].hp = 99999; const e = reduce(c, { type: "skill", slot: 0, dir: "e" }).events.find((o) => o.kind === "damage"); return e?.kind === "damage" ? e.amount : 0; };
  assert.ok(slam(s) > 0);
  assert.equal(slam(on), slam(s), "壁当て");
  const first = use(field());
  const dealt = (/** @type {GameState} */ t) => { const e = use(t).events.find((o) => o.kind === "attack" && o.attacker === "player"); return e?.kind === "attack" ? e.damage : 0; };
  for (let seed = 1; seed < 9; seed++) {
    const [a, b] = [["chain"], []].map((passives) => dealt({ ...first, rngState: seed, player: { ...first.player, passives } }));
    if (b > 0) assert.ok(a / b > 1.05 && a / b < 1.15, `${a} / ${b}`);
  }
});

test("技つなぎがなければ、ちがう技を続けてもダメージは変わらない", () => {
  const plain = field([], ["rockbreak", "crimsoncut"]);
  const flow = copy(plain);
  flow.player.flow = { id: "shell", turn: flow.turn - 1, n: 5 };
  for (const slot of [0, 1]) for (let seed = 1; seed < 9; seed++) {
    const [a, b] = [plain, flow].map((s) => use({ ...s, rngState: seed }, slot).monsters[0].hp);
    assert.equal(a, b);
  }
});

test("札: 今の倍率と残り、説明に連続の回数と次の見込み。バフがなければ出ない", () => {
  let s = field(Array(3).fill("chain"));
  const chip = (/** @type {GameState} */ t) => unitEffects(t, t.player).find((e) => e.id === "chain");
  s = use(s);
  assert.equal(chip(s), undefined);
  s = use(use(s));
  const e = /** @type {import("../src/ui/effects.js").Effect} */ (chip(s));
  assert.equal(effectChip(e), "技つなぎ +45%・あと 4 ターン");
  assert.match(effectTip(e), /^技つなぎ \+45%・あと 4 ターン\n.*連続 3 回.*\+60%・あと 6 ターン$/s);
  assert.ok(effectLines(s, s.player).some((l) => l.startsWith("技つなぎ +45%・あと 4 ターン")));
  assert.ok(effectBriefs(s, s.player).some((l) => l.includes("技つなぎ（残り 4 ターン）")));
  s = wait(s);
  assert.match(effectTip(/** @type {any} */ (chip(s))), /途切れ.*1 回目から/);
  assert.match(effectTip(/** @type {any} */ (chip(use(s)))), /連続 1 回。.*変わらない/);
});

test("説明の数字は、効き目の数値と同じ", () => {
  const { desc } = passiveById("chain");
  for (const n of CHAIN.up) assert.ok(desc.includes(`+${Math.round(n * 100)}%`), desc);
  assert.ok(desc.includes(`最大 ${CHAIN.most} ターン`) && desc.includes(`${CHAIN.extend} ターン延びる`));
  for (const n of [CHAIN.up[0], CHAIN.up[2]]) assert.ok(PASSIVE_BRIEFS.chain.includes(`${Math.round(n * 100)}%`));
  assert.equal(passiveRows(["chain", "chain", "chain"])[0].total, "+30%〜60%");
});

test("途中セーブ: 前の形も読め、技つなぎの途中で保存しても続きが同じになる。壊れた形は読まない", () => {
  const old = field();
  assert.ok(isSavedGame(copy(old)));
  old.player.flow = { id: "rockbreak", turn: old.turn - 1 };
  assert.ok(isSavedGame(copy(old)), "回数のない前の形");
  assert.deepEqual(link(use(old)), [2, 10, 2], "前の技を 1 回目と数える");
  let a = use(use(use(field(["chain", "fervor"], ["rockbreak", "kinship"]))));
  a.allies[0].spurUp = 0.2;
  let b = copy(a);
  assert.ok(isSavedGame(b));
  for (const slot of [1, 0, 0]) { a = use(a, slot); b = use(copy(b), slot); assert.deepEqual(copy(b), copy(a)); }
  for (const bad of [{ step: 5, turns: 1 }, { step: 2, turns: "1" }, 3]) { const s = copy(a); /** @type {any} */ (s.player).link = bad; assert.ok(!isSavedGame(s)); }
});

test("好相性: 新しい組だけがつながり、噛み合う技のない核のパッシブは出ない", () => {
  const hero = (/** @type {string[]} */ skills, /** @type {string[]} */ passives = []) => ({ skills: skills.map((id) => ({ id, cd: 0 })), passives });
  const every = hero(["rally", "leechfang", "bulwark", "shell", "soothe"], PASSIVES.map((p) => p.id));
  assert.deepEqual(pairsFor(every, "chain"), ["たけり声", "集中", "会心の呼吸"]);
  assert.deepEqual(pairsFor(every, "leech"), ["命すすり", "背水"]);
  assert.deepEqual(pairsFor(every, "leader"), ["たけり声", "守りの陣"]);
  assert.deepEqual(pairsFor(every, "focus"), ["技つなぎ"]);
  assert.deepEqual(pairsFor(every, "brink"), ["回復攻撃"]);
  assert.deepEqual(pairsFor(every, "shieldcraft"), ["守りの陣", "甲羅がため"]);
  assert.deepEqual(["chain", "leech", "leader", "focus", "brink"].map((id) => offerWeight(hero([]), id)), [1, 1, 1, 1, 1]);
  assert.equal(offerWeight(hero(["rally"]), "chain"), 3);
  assert.equal(offerWeight(hero([], ["chain"]), "rhythm"), 0, "弱らせる技がない");
  assert.equal(offerWeight(hero(["venomstab"], ["chain"]), "rhythm"), 3);
});

test("自動プレイ: 強い敵には技が 3 つたまるまで待ち、続けている途中なら使える技で続ける。パッシブがなければ変わらない", () => {
  const s = field(["chain"], ["rockbreak", "crimsoncut", "venomstab", "legsweep"]);
  s.monsters[0].nushi = true;
  const cds = (/** @type {number[]} */ list, passives = ["chain"], flow = false) => {
    const t = copy(s);
    t.player.passives = passives;
    t.player.level = 1;
    t.player.hp = playerPower(t).hp;
    list.forEach((cd, i) => { t.player.skills[i].cd = cd; });
    if (flow) t.player.flow = { id: "rockbreak", turn: t.turn - 1, n: 1 };
    return decide(t, STYLES.careful).type;
  };
  assert.equal(cds([0, 0, 3, 3]), "attack", "2 つでは待つ");
  assert.equal(cds([0, 0, 0, 3]), "skill");
  assert.equal(cds([3, 3, 3, 0], ["chain"], true), "skill", "途中");
  assert.equal(cds([0, 0, 3, 3], []), "skill", "パッシブなし");
  s.monsters[0].nushi = false;
  assert.equal(cds([0, 0, 3, 3]), "skill", "ふつうの敵 1 体");
});

test("計測: passive= は候補に出たら必ず選び、続けた数とバフの付いたターンを数える", () => {
  assert.equal(takeHero(["trial", "passive=chain", "x"]).passive, "chain");
  assert.deepEqual(takeHero(["trial", "passive=chain", "x"]).args, ["trial", "x"]);
  assert.throws(() => takeHero(["passive=unknown"]), /passive/);
  const s = field([]);
  s.levelChoice = { level: 5, options: [{ kind: "skill", id: "glare" }, { kind: "passive", id: "might" }, { kind: "passive", id: "chain" }], pending: [] };
  assert.deepEqual(decide(s, STYLES.careful, undefined, undefined, "chain"), { type: "choose", index: 2 });
  assert.deepEqual(decide(s, STYLES.careful, undefined, undefined, "brink"), decide(s, STYLES.careful));
  const c = chainTally();
  let t = field();
  for (let i = 0; i < 5; i++) { const next = use(t); recordChain(c, t, next); t = next; }
  assert.deepEqual(c, { n2: 1, n3: 1, n4: 2, fight: 5, on: 3 });
});
