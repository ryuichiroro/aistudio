// 主人公の大技（GD 249.5）: 覚え方、専用技のあとの受付、攻撃の大技 4 種類。続く大技（息吹・鼓動）と途中セーブは hero-arts-last.test.js。
import { test } from "node:test";
import assert from "node:assert/strict";
import { createRng } from "@kit/rng";
import { artAim, artLevel, artOf, encoreLeft, offerArt } from "../src/core/hero-arts.js";
import { currentChoice } from "../src/core/choices.js";
import { createGame, reduce } from "../src/core/reduce.js";
import { expForNext, gainExp } from "../src/core/progress.js";
import { copyState } from "../src/core/copy.js";
import { ART_RULES } from "../src/data/hero-arts.js";
import { HERO_KITS } from "../src/data/heroes.js";
import { readStart } from "../src/start.js";
import { HERO_SKILLS, skillById } from "../src/data/skills.js";
import { fromAscii } from "./helpers.js";

/** @typedef {import("../src/core/reduce.js").GameState} GameState */
/** @typedef {import("../src/data/heroes.js").HeroId} HeroId */
const IDS = /** @type {HeroId[]} */ (Object.keys(HERO_KITS));
const arts = (/** @type {HeroId} */ id) => (HERO_KITS[id]?.arts ?? []).map((a) => a.skill.id);
/** 大技を覚えた主人公で、敵の HP と命中をそろえた盤面 @param {string[]} rows @param {HeroId} hero @param {string} art */
function ready(rows, hero, art) {
  const s = fromAscii(rows, { rooms: [{ x: 1, y: 1, w: rows[0].length - 2, h: rows.length - 2 }] });
  s.hero = hero;
  s.player.art = art;
  s.player.skills = [{ id: /** @type {any} */ (HERO_KITS[hero]).skill.id, cd: 0 }];
  s.player.hp = 9999;
  for (const m of s.monsters) m.hp = 9999;
  return s;
}
const strikes = (/** @type {GameState} */ s, /** @type {string} */ art) => s.events.filter((e) => e.kind === "attack" && e.skill === art).map((e) => /** @type {any} */ (e));

/** 経験値を入れて、上がるたびに選択へ答える @param {GameState} s @param {number} to @param {boolean} [atOnce] */
function levelTo(s, to, atOnce = false) {
  /** @type {number[]} */
  const seen = [];
  const options = [];
  while (s.player.level < to) {
    const draft = copyState(s);
    const rng = createRng(draft.rngState);
    gainExp(draft, rng, expForNext(atOnce ? to - 1 : draft.player.level) - draft.player.exp);
    draft.rngState = rng.getState();
    s = draft;
    for (let c = currentChoice(s); c === "art" || c === "choose" || c === "learn"; c = currentChoice(s)) {
      if (c === "art") { seen.push(/** @type {any} */ (s.artChoice).level); s = reduce(s, { type: "artPick", index: 0 }); }
      else if (c === "choose") { options.push(JSON.stringify(s.levelChoice)); s = reduce(s, { type: "choose", index: 0 }); }
      else s = reduce(s, { type: "learn", forget: null });
    }
  }
  return { s, seen, options };
}

test("どのシードでも、3 人とも Lv5〜10 で 1 回だけ大技を選ぶ。まとめて上がっても飛ばない", () => {
  const levels = new Set();
  for (const hero of IDS) for (let seed = 1; seed <= 40; seed++) {
    const start = reduce(createGame(seed, { hero }), { type: "choose", index: 0 });
    const base = { ...start, allyPick: null, skillOffer: null };
    for (const atOnce of [false, true]) {
      const { s, seen } = levelTo(base, 12, atOnce);
      assert.deepEqual(seen, [artLevel(seed)]);
      assert.equal(s.player.art, arts(hero)[0]);
      assert.ok(!s.player.skills.some((k) => skillById(k.id).art), "枠に入らない");
    }
    levels.add(artLevel(seed));
  }
  assert.deepEqual([...levels].sort((a, b) => a - b), [5, 6, 7, 8, 9, 10]);
});

test("大技の選択があっても、ふだんの候補と冒険の乱数は変わらない。候補に大技は出ない", () => {
  for (const hero of IDS) {
    const base = { ...reduce(createGame(7, { hero }), { type: "choose", index: 0 }), allyPick: null };
    const a = levelTo(base, 12);
    const b = levelTo({ ...base, player: { ...base.player, art: arts(hero)[1] } }, 12); // もう覚えていれば出ない
    assert.deepEqual([a.seen.length, b.seen.length], [1, 0]);
    assert.deepEqual(a.options, b.options);
    assert.equal(a.s.rngState, b.s.rngState);
  }
  assert.ok(!HERO_SKILLS.learn.some((k) => skillById(k.id).art));
});

test("選ぶ Lv を過ぎた続きは次のレベルアップで選ぶ。主人公の指定がない冒険では出ない。選ぶまでほかの行動はできない", () => {
  const s = createGame(3, { hero: "A" });
  s.player.level = 14;
  offerArt(s, 15);
  assert.deepEqual(s.artChoice, { level: 15, options: arts("A") });
  assert.equal(reduce(s, { type: "wait" }), s);
  assert.equal(reduce(s, { type: "artPick", index: 2 }), s);
  assert.equal(reduce(s, { type: "artPick", index: 1 }).player.art, "fullmoon");
  const old = createGame(3);
  offerArt(old, 15);
  assert.equal(old.artChoice, undefined);
  assert.equal(currentChoice(createGame(3, { hero: "B", startLevel: ART_RULES.to })), "art", "開発用に高い Lv で始めると、すぐ選べる");
  assert.equal(createGame(3, { startLevel: ART_RULES.to }).artChoice, undefined);
  assert.equal(createGame(3, { hero: "B", startLevel: ART_RULES.from - 1 }).artChoice, undefined);
});

test("受付は次のターンから 3 ターン。1 回使うと終わり、専用技の待ちは変わらない", () => {
  const start = ready(["#######", "#.@k..#", "#.....#", "#######"], "A", "silverflash");
  assert.equal(encoreLeft(start), 0);
  assert.equal(reduce(start, { type: "art", dir: "e" }), start, "受付中でなければ何も起きない");
  let s = reduce(start, { type: "skill", slot: 0, dir: "e" });
  const cds = [];
  for (const left of [3, 2, 1, 0]) {
    assert.equal(encoreLeft(s), left);
    cds.push(s.player.skills[0].cd);
    if (left) s = reduce(s, { type: "wait" });
  }
  assert.equal(s.encore, undefined);
  let t = reduce(start, { type: "skill", slot: 0, dir: "e" });
  t = reduce(t, { type: "art", dir: "e" });
  assert.equal(t.player.skills[0].cd, cds[1], "待ちは、使わずに 1 ターン過ぎたときと同じ");
  assert.equal(encoreLeft(t), 0);
  assert.equal(reduce(t, { type: "art", dir: "e" }), t);
  const none = ready(["#######", "#.@k..#", "#.....#", "#######"], "A", "silverflash");
  delete none.player.art;
  assert.equal(reduce(none, { type: "skill", slot: 0, dir: "e" }).encore, undefined, "覚えていなければ受付もない");
});

test("使えないときは理由だけをログに出し、ターンも受付も使わない", () => {
  /** @param {GameState} s @param {import("../src/core/reduce.js").Action} action @param {RegExp} why */
  const refused = (s, action, why) => {
    const next = reduce(s, action);
    assert.equal(next.turn, s.turn);
    assert.deepEqual(next.encore, s.encore);
    assert.equal(next.rngState, s.rngState);
    assert.match(next.log.at(-1) ?? "", why);
  };
  const room = ["########", "#@..k..#", "#M.....#", "########"];
  const open = (/** @type {HeroId} */ hero, /** @type {string} */ art, /** @type {object} */ more = {}) => {
    const s = ready(room, hero, art);
    s.encore = { until: s.turn + 2, ...more };
    return s;
  };
  refused(open("A", "silverflash"), { type: "art", dir: "e" }, /届く相手がいない/);
  refused(open("A", "fullmoon"), { type: "art" }, /隣に敵がいない/);
  refused(open("B", "galechain"), { type: "art" }, /入れ替わった仲間がいない/);
  const mate = open("B", "galechain");
  refused({ ...mate, encore: { until: mate.turn, ally: mate.allies[0].id } }, { type: "art" }, /隣に、斬れる敵がいない/);
  refused(open("C", "huntcall", { foe: 999 }), { type: "art" }, /もういない/);
  const hunt = () => { const s = open("C", "huntcall"); s.encore = { until: s.turn, foe: s.monsters[0].id }; return s; };
  const held = hunt();
  held.monsters[0].ail.sleep = 3;
  refused(held, { type: "art" }, /攻撃できない/);
  const alone = hunt();
  alone.allies = [];
  refused(alone, { type: "art" }, /攻撃できる仲間がいない/);
  const dozing = hunt();
  dozing.allies[0].ail.sleep = 3;
  refused(dozing, { type: "art" }, /攻撃できる仲間がいない/);
});

test("銀閃は隣の 1 体を ×2.5 で斬り、斬り込みも働く。円月は隣の全員に当たってひるませる", () => {
  assert.deepEqual([skillById("silverflash").power, skillById("fullmoon").power], [2.5, 1.5]);
  const s = ready(["#######", "#..M..#", "#.@k..#", "#.k...#", "#######"], "A", "silverflash");
  s.encore = { until: s.turn };
  const cut = strikes(reduce(s, { type: "art", dir: "e" }), "silverflash");
  assert.deepEqual(cut.map((e) => [e.target, e.backers]), [[s.monsters[0].id, 1]]);
  const m = ready(["#######", "#.....#", "#.@k..#", "#.k..k#", "#######"], "A", "fullmoon");
  m.encore = { until: m.turn };
  let hits = 0;
  for (let seed = 1; seed <= 20; seed++) {
    m.rngState = createRng(seed).getState();
    const next = reduce(m, { type: "art" });
    const near = strikes(next, "fullmoon");
    assert.equal(near.length, 2, "2 マス先の敵には当たらない");
    for (const e of near.filter((x) => x.hit)) {
      hits++;
      assert.ok(!next.events.some((x) => x.kind === "attack" && x.attacker === e.target), "ひるんだ敵は、そのターン動けない");
      assert.equal(next.monsters.find((x) => x.id === e.target)?.ail.bind, 0);
    }
  }
  assert.ok(hits > 20);
});

test("風の連撃: 離れた仲間の隣の敵を、旅人・仲間の順に斬る。2 体以上なら選ぶ", () => {
  const rows = ["###########", "#@.....Mk.#", "#......k..#", "###########"];
  const s = ready(rows, "B", "galechain");
  s.encore = { until: s.turn, ally: s.allies[0].id };
  assert.equal(artAim(s), null, "どちらを斬るか、まだ選んでいない");
  assert.equal(reduce(s, { type: "art" }), s);
  const [foe, other] = s.monsters;
  const next = reduce(s, { type: "art", target: foe.id });
  assert.deepEqual(strikes(next, "galechain").map((e) => [e.attacker, e.target]), [["player", foe.id], [s.allies[0].id, foe.id]]);
  foe.ail.sleep = 5;
  assert.deepEqual(artAim(s)?.foes, [other], "眠っている敵は選べないので、残りの 1 体に決まる");
  assert.equal(artAim(s, undefined, foe.id)?.foes.length, 0);
  foe.ail.sleep = 0;
  s.allies[0].ail.sleep = 5;
  assert.deepEqual(strikes(reduce(s, { type: "art", target: foe.id }), "galechain").map((e) => e.attacker), ["player"], "眠った仲間は斬らない");
  s.allies[0].ail.sleep = 0;
  for (let seed = 1, downs = 0; downs < 3; seed++) {
    foe.hp = 1;
    s.rngState = createRng(seed).getState();
    const down = strikes(reduce(s, { type: "art", target: foe.id }), "galechain");
    if (!down[0].hit) continue;
    downs++;
    assert.equal(down.length, 1, "旅人の一撃で倒れたら、仲間の分は出ない");
  }
});

test("追い風のあとの受付は入れ替わった仲間を覚え、仲間なしなら連撃は使えない", () => {
  const s = ready(["########", "#@.Mk..#", "#......#", "########"], "B", "galechain");
  const next = reduce(s, { type: "skill", slot: 0, target: s.allies[0].id });
  assert.equal(next.encore?.ally, s.allies[0].id);
  const alone = ready(["########", "#@..k..#", "########"], "B", "galechain");
  const moved = reduce(alone, { type: "skill", slot: 0, dir: "e" });
  assert.equal(moved.turn, alone.turn + 1);
  assert.match(artAim(moved)?.why ?? "", /入れ替わった仲間がいない/);
});

test("狩りの号令: 起きている仲間全員が並び順に 1 回ずつ。位置は変わらず、反撃も受けない", () => {
  const rows = ["##########", "#@M.U..#k#", "#K.....#.#", "##########"];
  const s = ready(rows, "C", "huntcall");
  s.allies[1].tactic = "follow";
  s.allies[2].ail.sleep = 9;
  s.encore = { until: s.turn, foe: s.monsters[0].id };
  const aim = artAim(s);
  assert.equal(aim?.why, null, "壁の向こうの敵にも出せる");
  const next = reduce(s, { type: "art" });
  assert.deepEqual(strikes(next, "huntcall").map((e) => e.attacker), [s.allies[0].id, s.allies[1].id]);
  assert.ok(!next.events.some((e) => e.kind === "counter"));
  for (const a of s.allies) assert.equal(next.allies.find((x) => x.id === a.id)?.hp, a.hp);
  const first = strikes(next, "huntcall")[0];
  assert.deepEqual([first.from.x, first.from.y], [s.allies[0].x, s.allies[0].y], "その場から打つ");
});

test("狩りの号令: 倒れたらそこで終わる。+20% はけしかけるが効いている間だけ、1 回だけ掛かる", () => {
  const rows = ["#########", "#@M.U..k#", "#.......#", "#########"];
  const s = ready(rows, "C", "huntcall");
  const [foe] = s.monsters;
  foe.level = 1;
  s.encore = { until: s.turn, foe: foe.id };
  const total = (/** @type {GameState} */ g) => {
    let sum = 0;
    for (let seed = 1; seed <= 60; seed++) {
      const e = strikes(reduce({ ...g, rngState: createRng(seed).getState() }, { type: "art" }), "huntcall")[0];
      if (e.hit && !e.critical) sum += e.damage;
    }
    return sum;
  };
  for (const a of s.allies) a.level = 30;
  const up = total({ ...s, quarry: { id: foe.id, turns: 1, rate: 0.2 } }) / total(s);
  assert.ok(up > 1.17 && up < 1.22, `倍率 ${up}`);
  for (let seed = 1, downs = 0; downs < 3; seed++) {
    foe.hp = 1;
    const e = strikes(reduce({ ...s, rngState: createRng(seed).getState() }, { type: "art" }), "huntcall");
    if (!e[0].hit) continue;
    downs++;
    assert.equal(e.length, 1);
  }
});

test("?debug=art-<id> は、その主人公で大技を選ぶところから、仲間を連れて始まる", () => {
  for (const id of IDS) {
    const start = readStart(`?debug=art-${id}`);
    const s = start.newGame(5, "A");
    assert.deepEqual([start.debug, s.hero, s.artChoice?.options, s.allies.length >= 2], [true, id, arts(id), true]);
  }
  assert.equal(readStart("?debug=art-x").debug, false);
});

test("大技のない主人公は artOf が null", () => {
  assert.equal(artOf(createGame(1)), null);
});
