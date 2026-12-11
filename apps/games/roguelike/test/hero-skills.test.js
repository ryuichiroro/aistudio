import { test } from "node:test";
import assert from "node:assert/strict";
import { createRng } from "@kit/rng";
import { chebyshev } from "@kit/grid";
import { createGame, reduce } from "../src/core/reduce.js";
import { gainExp } from "../src/core/progress.js";
import { playerPower, allyPower } from "../src/core/effective.js";
import { isSavedGame } from "../src/core/save.js";
import { HERO_SKILLS, SKILL_RULES, skillById } from "../src/data/skills.js";
import { fromAscii } from "./helpers.js";

/** @typedef {import("../src/core/reduce.js").GameState} GameState */

/** @param {string[]} ids */
const slots = (ids) => ids.map((id) => ({ id, cd: 0 }));

/** @returns {GameState} Lv1 の主人公（経験値 8 で Lv2、32 で Lv3…） */
const fresh = () => fromAscii(["#####", "#@..#", "#####"]);

test("レベルが上がるたびに主人公用の候補から 1 つ覚え、同じシードなら同じ結果", () => {
  for (let seed = 1; seed <= 30; seed++) {
    const a = fresh();
    const b = fresh();
    gainExp(a, createRng(seed), 72); // 累計 72 で Lv4
    gainExp(b, createRng(seed), 72);
    assert.equal(a.player.level, 4);
    assert.equal(a.player.skills.length, 3, "Lv2・3・4 で 1 つずつ");
    assert.deepEqual(a.player.skills, b.player.skills);
    for (const s of a.player.skills) assert.ok(HERO_SKILLS.learn.some((c) => c.id === s.id && c.level <= 4), s.id);
    assert.equal(new Set(a.player.skills.map((s) => s.id)).size, a.player.skills.length, "同じスキルは覚えない");
  }
  const seen = new Set();
  for (let seed = 1; seed <= 60; seed++) { const s = fresh(); gainExp(s, createRng(seed), 8); seen.add(s.player.skills[0].id); }
  assert.ok(seen.size >= 2, "候補からランダムに選ぶ");
});

test("6 つ埋まっていると返事待ちになり、選んだものを忘れて覚えるか、覚えない。その間はほかの行動をしない", () => {
  const s = fresh();
  s.player.level = 9;
  s.player.exp = 8 * 81 - 1;
  s.player.skills = slots(["rockbreak", "needle", "shell", "whirl", "glare", "kinship"]);
  gainExp(s, createRng(2), 1);
  assert.equal(s.player.level, 10);
  assert.equal(s.player.skills.length, HERO_SKILLS.max);
  const offer = /** @type {import("../src/core/skills.js").SkillOffer} */ (s.skillOffer);
  assert.equal(offer.who, "player");
  assert.ok(!s.player.skills.some((k) => k.id === offer.skill));
  assert.equal(reduce(s, { type: "wait" }), s, "返事待ちの間は動けない");
  const replaced = reduce(s, { type: "learn", forget: 2 });
  assert.equal(replaced.player.skills[2].id, offer.skill);
  assert.equal(replaced.skillOffer, null);
  assert.equal(replaced.turn, s.turn, "ターンを使わない");
  const skipped = reduce(s, { type: "learn", forget: null });
  assert.deepEqual(skipped.player.skills, s.player.skills);
  assert.equal(skipped.skillOffer, null);
});

test("スキルを使う: 向きの要るものは向きが要り、使うとクールタイム、1 ターンごとに減り、0 までは使えない", () => {
  const s = fromAscii(["#######", "#@m...#", "#######"], { rooms: [{ x: 1, y: 1, w: 5, h: 1 }] });
  s.monsters[0].hp = 999;
  s.player.skills = slots(["rockbreak"]);
  assert.equal(reduce(s, { type: "skill", slot: 0 }), s, "向きが要る");
  assert.equal(reduce(s, { type: "skill", slot: 3, dir: "e" }), s, "スキルのない枠");
  const used = reduce(s, { type: "skill", slot: 0, dir: "e" });
  assert.equal(used.turn, 1);
  assert.ok(used.monsters[0].hp < 999);
  assert.equal(used.player.skills[0].cd, skillById("rockbreak").cooldown - 1, "ターンの終わりに 1 減る");
  assert.equal(reduce(used, { type: "skill", slot: 0, dir: "e" }), used, "クールタイム中");
  assert.ok(used.events.some((e) => e.kind === "skill" && e.unit === "player"));
  const none = reduce(s, { type: "skill", slot: 0, dir: "w" });
  assert.equal(none.turn, 0, "届く相手がいなければターンを使わない");
  assert.match(none.log.at(-1) ?? "", /届く相手がいない/);
});

test("遠距離は仲間を越えて、向きの最初の敵に当たる", () => {
  const s = fromAscii(["########", "#@M.m..#", "########"], { rooms: [{ x: 1, y: 1, w: 6, h: 1 }] });
  s.monsters[0].hp = 999;
  s.player.level = 10;
  s.player.skills = slots(["needle"]);
  const after = reduce(s, { type: "skill", slot: 0, dir: "e" });
  assert.ok(after.events.some((e) => e.kind === "attack" && e.attacker === "player" && e.target === s.monsters[0].id));
});

test("主人公専用: 絆の灯は自分と仲間全員を回復する", () => {
  const s = fromAscii(["########", "#@...M.#", "########"], { rooms: [{ x: 1, y: 1, w: 6, h: 1 }] });
  s.player.skills = slots(["kinship"]);
  s.player.hp = 1;
  s.allies[0].hp = 1;
  const after = reduce(s, { type: "skill", slot: 0 });
  const rate = skillById("kinship").power ?? 0;
  assert.ok(after.player.hp >= 1 + Math.floor(playerPower(s).hp * rate) - 1);
  assert.ok(after.allies[0].hp > 1);
  assert.ok(after.allies[0].hp <= allyPower(after.allies[0]).hp);
});

test("主人公専用: 呼び寄せの合図は離れた仲間をそばへ呼ぶ。近い仲間しかいなければ使えない", () => {
  const s = fromAscii(["###########", "#@.......M#", "#.........#", "###########"], { rooms: [{ x: 1, y: 1, w: 9, h: 2 }] });
  s.player.skills = slots(["beckon"]);
  const after = reduce(s, { type: "skill", slot: 0 });
  assert.ok(chebyshev(after.allies[0], after.player) <= 2);
  const near = fromAscii(["#####", "#@M.#", "#####"]);
  near.player.skills = slots(["beckon"]);
  assert.equal(reduce(near, { type: "skill", slot: 0 }).turn, 0);
});

test("主人公専用: にらみ据えは周りの敵すべてをひるませ（動けない）、離れた敵には効かない", () => {
  const s = fromAscii(["########", "#m@k..h#", "########"], { rooms: [{ x: 1, y: 1, w: 6, h: 1 }] });
  s.player.skills = slots(["glare"]);
  const hp = s.player.hp;
  const after = reduce(s, { type: "skill", slot: 0 });
  assert.ok(after.monsters[0].ail.sleep > 0 && after.monsters[1].ail.sleep > 0);
  assert.equal(after.monsters[2].ail.sleep, 0);
  assert.equal(after.player.hp, hp, "ひるんだ敵は攻撃してこない");
});

test("敵と仲間の習得率は約 2 倍（0.8）、最大 4 つ。主人公は 6 つ", () => {
  assert.equal(SKILL_RULES.learnChance, 0.8);
  assert.equal(SKILL_RULES.max, 4);
  assert.equal(SKILL_RULES.minAtSpawn, 1);
  assert.equal(HERO_SKILLS.max, 6);
  const g = createGame(5, { startFloor: 3 });
  for (const m of g.monsters) assert.ok(m.skills.length >= 1, `${m.species} がスキルを持っていない`);
});

test("途中セーブ: 主人公のスキルを持つ state は続きに使え、持たない古い形は使わない", () => {
  const g = createGame(1);
  assert.ok(isSavedGame(JSON.parse(JSON.stringify(g))));
  const old = JSON.parse(JSON.stringify(g));
  delete old.player.skills;
  assert.equal(isSavedGame(old), false);
});
