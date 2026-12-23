// レベルアップの選択・パッシブ・GD 47 章で足したスキル。
import { test } from "node:test";
import assert from "node:assert/strict";
import { createRng } from "@kit/rng";
import { createGame, reduce } from "../src/core/reduce.js";
import { expForNext, gainExp } from "../src/core/progress.js";
import { rollOptions } from "../src/core/level-choice.js";
import { damageEnemy } from "../src/core/actions.js";
import { recruitChance } from "../src/core/allies.js";
import { leadRate, passiveAmount, playerPower } from "../src/core/effective.js";
import { cooldownOf, critChance, evadeChance, rollCritical, rollEvade } from "../src/core/gear-effects.js";
import { isSavedGame } from "../src/core/save.js";
import { skillArea } from "../src/core/skill-choice.js";
import { tickSurvival } from "../src/core/survival.js";
import { HERO_SKILLS, skillById } from "../src/data/skills.js";
import { PASSIVES } from "../src/data/passives.js";
import { passiveRows } from "../src/ui/sheet-text.js";
import { awaitsAnswer } from "../src/input/foot.js";
import { fromAscii } from "./helpers.js";

/** @typedef {import("../src/core/reduce.js").GameState} GameState */

const NEW = ["shove", "leechfang", "windblade", "firering", "bulwark", "allout", "purebreeze", "lancelight"];
const fresh = () => fromAscii(["#####", "#@..#", "#####"]);
/** @param {string[]} rows @param {string} skill @param {number} [level] */
function ready(rows, skill, level = 10) {
  const s = fromAscii(rows, { rooms: [{ x: 1, y: 1, w: rows[0].length - 2, h: rows.length - 2 }] });
  s.player.level = level;
  s.player.hp = playerPower(s).hp;
  s.player.skills = [{ id: skill, cd: 0 }];
  for (const m of s.monsters) m.hp = 999;
  return s;
}
/** 当たるまで乱数を変えて使う @param {GameState} s @param {import("@kit/grid").Dir} [dir] */
function useHit(s, dir) {
  for (let seed = 1; seed < 60; seed++) {
    const next = reduce({ ...s, rngState: seed }, { type: "skill", slot: 0, dir });
    const hits = next.events.filter((e) => e.kind === "attack" && e.attacker === "player");
    if (hits.length > 0 && hits.every((e) => e.kind === "attack" && e.hit)) return next;
  }
  throw new Error("当たらなかった");
}

test("選択肢はスキル 2 つとパッシブ 2 つで、重ならず、持っているものは出ない", () => {
  for (let seed = 1; seed <= 60; seed++) {
    const s = fresh();
    s.player.skills = [{ id: "needle", cd: 0 }];
    const options = rollOptions(s, createRng(seed), 5);
    assert.deepEqual(options.map((o) => o.kind), ["skill", "skill", "passive", "passive"]);
    assert.equal(new Set(options.map((o) => o.id)).size, 4);
    assert.ok(!options.some((o) => o.id === "needle"));
    for (const o of options.slice(0, 2)) assert.ok(HERO_SKILLS.learn.some((c) => c.id === o.id && c.level <= 5));
  }
});

test("スキル不足なら見送り、パッシブが上限でもスキルは 2 択", () => {
  const s = fresh();
  s.player.skills = HERO_SKILLS.learn.map((c) => ({ id: c.id, cd: 0 }));
  assert.deepEqual(rollOptions(s, createRng(1), 20).map((o) => o.kind), []);
  s.player.passives = PASSIVES.flatMap((p) => Array(p.max).fill(p.id));
  assert.deepEqual(rollOptions(s, createRng(1), 20), []);
  s.player.skills = [];
  assert.deepEqual(rollOptions(s, createRng(1), 20).map((o) => o.kind), ["skill", "skill"]);
});

test("選ぶまで動けず、選ぶと身につく。ターンは進まず、一度に 2 つ以上上がればその回数だけ選ぶ", () => {
  let s = fresh();
  gainExp(s, createRng(3), expForNext(3)); // Lv4
  assert.deepEqual([s.levelChoice?.level, s.levelChoice?.pending], [2, [3, 4]]);
  assert.ok(awaitsAnswer(s));
  assert.equal(reduce(s, { type: "wait" }), s);
  assert.equal(reduce(s, { type: "choose", index: 9 }), s);
  assert.ok(isSavedGame(JSON.parse(JSON.stringify(s))), "選んでいる途中も保存できる");
  s = reduce(s, { type: "choose", index: 0 });
  assert.deepEqual([s.player.skills.length, s.levelChoice?.level, s.turn], [1, 3, 0]);
  s = reduce(s, { type: "choose", index: 2 });
  assert.equal(s.player.passives?.length, 1);
  s = reduce(s, { type: "choose", index: 1 });
  assert.equal(s.levelChoice, null);
  assert.equal(s.player.skills.length, 2);
  assert.notEqual(reduce(s, { type: "wait" }), s);
  assert.ok(isSavedGame(JSON.parse(JSON.stringify(s))));
  assert.ok(!isSavedGame({ ...s, player: { ...s.player, passives: ["nothing"] } }), "知らないパッシブは読み込まない");
});

test("スキルの枠が埋まっていても、忘れるものを選んでから次の選択に進む", () => {
  const s = fresh();
  s.player.skills = ["rockbreak", "needle", "shell", "whirl", "glare", "kinship"].map((id) => ({ id, cd: 0 }));
  s.levelChoice = { level: 8, options: [{ kind: "skill", id: "allout" }], pending: [9] };
  const asked = reduce(s, { type: "choose", index: 0 });
  assert.deepEqual(asked.skillOffer, { who: "player", skill: "allout" });
  assert.ok(!asked.levelChoice?.options.some((o) => o.id === "allout"), "覚えようとしているものは次の選択肢に出ない");
  const done = reduce(asked, { type: "learn", forget: 1 });
  assert.equal(done.player.skills[1].id, "allout");
  assert.equal(done.levelChoice?.level, 9);
});

test("開発用の高い Lv の開始は、選び終わった状態で始まる", () => {
  const s = createGame(5, { startLevel: 12 });
  assert.deepEqual([s.player.skills.length, s.player.passives?.length, s.levelChoice, s.skillOffer], [6, 5, null, null]);
});

test("パッシブの能力アップは重なり、最大 HP が増えた分だけ回復する", () => {
  const s = fresh();
  s.player.level = 10;
  s.player.hp = 5;
  const base = playerPower(s);
  s.levelChoice = { level: 10, options: [{ kind: "passive", id: "vigor" }], pending: [] };
  const up = reduce(s, { type: "choose", index: 0 });
  const gain = playerPower(up).hp - base.hp;
  assert.ok(gain > 0);
  assert.equal(up.player.hp, 5 + gain);
  up.player.passives = ["might", "might", "guard"];
  assert.equal(playerPower(up).atk, Math.floor(base.atk * 1.16 + 1e-9));
  assert.equal(playerPower(up).def, Math.floor(base.def * 1.08 + 1e-9));
});

test("ほかのパッシブ: 会心・回避・クールタイム・仲間率・仲間の威力・撃破の回復・自然回復", () => {
  const s = fromAscii(["######", "#@m..#", "######"], { rooms: [{ x: 1, y: 1, w: 4, h: 1 }] });
  const p = s.player;
  p.level = 10;
  const rng = createRng(1);
  const [crit, evade] = [critChance(s, p), evadeChance(s, p)];
  assert.equal(cooldownOf(p, 5), 5);
  p.passives = ["fortune", "fortune", "focus", "kindly", "leader", "leader", "harvest"];
  const rolls = Array.from({ length: 400 }, () => [rollCritical(s, rng, p, 10, "a") === 20, rollEvade(s, rng, p)]);
  assert.ok(critChance(s, p) > crit && evadeChance(s, p) > evade);
  assert.ok(rolls.some((r) => r[0]) && rolls.some((r) => !r[0]) && rolls.some((r) => r[1]) && rolls.some((r) => !r[1]));
  assert.deepEqual([cooldownOf(p, 5), cooldownOf(p, 1)], [4, 1]);
  assert.equal(leadRate(s), 1.2);
  assert.ok(recruitChance("mokori", 1, passiveAmount(p, "recruit")) > recruitChance("mokori", 1, 0));
  p.hp = 10;
  damageEnemy(s, rng, s.monsters[0], 999, p);
  assert.equal(p.hp, 10 + Math.floor(playerPower(s).hp * 0.05));
  const slow = fresh();
  const fast = fresh();
  slow.player.hp = fast.player.hp = 1;
  fast.player.passives = ["recovery", "recovery"];
  for (let i = 0; i < 60; i++) { slow.turn = fast.turn = i + 1; tickSurvival(slow); tickSurvival(fast); }
  assert.ok(fast.player.hp > slow.player.hp);
});

test("ステータス画面のパッシブ: 重ねた数をまとめて出す", () => {
  assert.deepEqual(passiveRows(), []);
  assert.deepEqual(passiveRows(["might", "fortune", "might", "plague"]).map((r) => [r.name, r.total, r.count, r.mark]), [["腕力", "+16%", 2, "2/3"], ["幸運", "+6", 1, "1/5"], ["毒の連鎖", "", 1, "最大"]]);
});

test("GD 47 章の新しいスキルは（外したものを除いて）主人公の候補に入っている", () => {
  for (const id of NEW) assert.ok(HERO_SKILLS.learn.some((c) => c.id === id), id);
});

test("影渡り: 駒を飛び越えて 3 マス先へ。壁の前で止まり、空いたマスがなければ使えない", () => {
  const s = ready(["########", "#@mM...#", "########"], "shadowstep");
  assert.deepEqual(skillArea(s, 0, "e"), [{ x: 4, y: 1 }]);
  s.player.ail.bind = 3;
  const next = reduce(s, { type: "skill", slot: 0, dir: "e" });
  assert.deepEqual([next.player.x, next.turn], [4, 1]);
  assert.equal(reduce(s, { type: "skill", slot: 0, dir: "w" }).turn, 0);
});

test("突き飛ばし: 奥へ 3 マスまで押し、壁で止まる", () => {
  const s = ready(["#########", "#@m.....#", "#########"], "shove");
  s.monsters[0].ail.bind = 9; // 押したあとに歩いて戻らない
  assert.equal(useHit(s, "e").monsters[0].x, 5);
  const wall = ready(["#####", "#@m.#", "#####"], "shove");
  wall.monsters[0].ail.bind = 9;
  assert.equal(useHit(wall, "e").monsters[0].x, 3);
});

test("命すすり: 与えたダメージの半分だけ回復する", () => {
  const s = ready(["#####", "#@m.#", "#####"], "leechfang");
  s.player.hp = 1;
  const next = useHit(s, "e");
  const hit = next.events.find((e) => e.kind === "attack" && e.attacker === "player");
  const heal = next.events.find((e) => e.kind === "heal" && e.unit === "player");
  assert.ok(hit?.kind === "attack" && heal?.kind === "heal");
  assert.equal(heal.amount, Math.floor(hit.damage * 0.5));
});

test("貫き光は並んだ敵すべて、風きり刃は最初の敵だけ、火の輪は 2 マス以内", () => {
  const rows = ["########", "#@m.m..#", "########"];
  const hits = (/** @type {GameState} */ s) => s.events.filter((e) => e.kind === "attack" && e.attacker === "player").length;
  assert.equal(hits(reduce(ready(rows, "lancelight"), { type: "skill", slot: 0, dir: "e" })), 2);
  assert.equal(skillArea(ready(rows, "lancelight"), 0, "e").length, 5);
  assert.equal(hits(reduce(ready(rows, "windblade"), { type: "skill", slot: 0, dir: "e" })), 1);
  assert.equal(hits(reduce(ready(rows, "firering"), { type: "skill", slot: 0 })), 1);
});

test("毒しずくは毒にし、守りの陣は味方の防御を上げ、清めの風は状態異常を治す", () => {
  const poison = reduce(ready(["######", "#@.m.#", "######"], "venomdrop"), { type: "skill", slot: 0, dir: "e" });
  assert.ok(poison.monsters[0].ail.poison > 0);
  const ring = reduce(ready(["######", "#@M..#", "######"], "bulwark"), { type: "skill", slot: 0 });
  assert.deepEqual([ring.player.buff?.def, ring.allies[0].buff?.def], [1.4, 1.4]);
  const s = ready(["######", "#@M..#", "######"], "purebreeze");
  s.player.ail.poison = 5;
  s.allies[0].ail.sleep = 5;
  const clean = reduce(s, { type: "skill", slot: 0 });
  assert.deepEqual([clean.player.ail.poison, clean.allies[0].ail.sleep], [0, 0]);
  assert.equal(clean.player.skills[0].cd, skillById("purebreeze").cooldown - 1);
});
