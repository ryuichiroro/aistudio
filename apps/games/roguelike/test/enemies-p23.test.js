// P23 敵の追加（GD 28 章）: 出現の再現性、景色と階による偏り、行動の特徴（眠り・撃つ・逃げる・群れ）。
import { test } from "node:test";
import assert from "node:assert/strict";
import { createRng } from "@kit/rng";
import { chebyshev } from "@kit/grid";
import { reduce, createGame } from "../src/core/reduce.js";
import { monsterStats, pickSpecies, speciesForFloor, spawnMonsters } from "../src/core/monster.js";
import { SPECIES, speciesById } from "../src/data/monsters.js";
import { THEMES } from "../src/data/themes/index.js";
import { MONSTER_SPRITES } from "../src/data/sprites/index.js";
import { BEHAVIOR } from "../src/data/rules.js";
import { fromAscii } from "./helpers.js";

/** @typedef {import("../src/core/reduce.js").GameState} GameState */

const NEW_SPECIES = ["nemuritake", "potari", "kaimoguri", "kirabane", "yakeiwa", "hitodamari", "hyougaeru", "shimonoke", "karayoroi", "yorubasa"];

/**
 * 図の m を種族 species に差し替えた state（HP は最大に、スキルは skills）。
 * @param {string[]} rows
 * @param {string} species
 * @param {{ skills?: { id: string, cd: number }[], rooms?: { x: number, y: number, w: number, h: number }[] }} [opts]
 * @returns {GameState}
 */
function withSpecies(rows, species, opts = {}) {
  const s = fromAscii(rows, { rooms: opts.rooms ?? [{ x: 1, y: 1, w: rows[0].length - 2, h: rows.length - 2 }] });
  for (const m of s.monsters) {
    m.species = species;
    m.skills = opts.skills ?? [];
    m.hp = monsterStats(m).hp;
  }
  return s;
}

test("新しい 10 種: 絵（待機 2 コマ・色違いのパレット）・景色・出てくる階がそろっている", () => {
  const themeIds = THEMES.map((t) => t.id);
  for (const id of NEW_SPECIES) {
    const s = speciesById(id);
    assert.equal(MONSTER_SPRITES[id].frames.length, 2, id);
    assert.ok(MONSTER_SPRITES[id].shinyPalette, id);
    assert.ok(s.themes && s.themes.every((t) => themeIds.includes(t)), id);
    assert.ok(s.recruitRate > 0, id);
  }
  for (const t of THEMES) assert.ok(NEW_SPECIES.some((id) => speciesById(id).themes?.includes(t.id)), `${t.id} に新種がいる`);
});

test("同じシードで同じ出現（冒険の開始と、追加の出現）", () => {
  for (const seed of [1, 7, 42]) {
    assert.deepEqual(createGame(seed).monsters, createGame(seed).monsters);
    const s = createGame(seed);
    assert.deepEqual(spawnMonsters(createRng(seed), s), spawnMonsters(createRng(seed), s));
  }
});

test("景色の偏り: その景色の新種はほかの景色に出ず、出る景色では出やすい", () => {
  assert.ok(!speciesForFloor(1, "sunkenRuins").includes("nemuritake"));
  assert.ok(speciesForFloor(1, "mossCave").includes("nemuritake"));
  assert.ok(!speciesForFloor(3, "frozenHollow").includes("yakeiwa"));
  const rng = createRng(5);
  /** @type {Record<string, number>} */
  const count = {};
  for (let i = 0; i < 4000; i++) { const id = pickSpecies(rng, 1, "mossCave"); count[id] = (count[id] ?? 0) + 1; }
  const others = speciesForFloor(1, "mossCave").filter((id) => !speciesById(id).themes);
  const avgOther = others.reduce((a, id) => a + (count[id] ?? 0), 0) / others.length;
  assert.ok(count.nemuritake > avgOther * 2, `ネムリタケ ${count.nemuritake} / ほか平均 ${avgOther}`);
});

test("深い階ほど強い種族: 出る種族の基礎能力の合計の平均が階とともに上がる", () => {
  const power = (/** @type {number} */ floor) => {
    const ids = SPECIES.filter((s) => s.themes && floor >= s.floors.min && floor <= s.floors.max).map((s) => s.id);
    return ids.reduce((a, id) => { const b = speciesById(id).base; return a + b.hp + b.atk * 2 + b.def * 2 + b.spd; }, 0) / ids.length;
  };
  assert.ok(power(1) < power(3) && power(3) < power(5), `${power(1)} / ${power(3)} / ${power(5)}`);
});

test("群れ: 群れで出る種族は packSize の数まで隣に同じ種族が出て、limit を超えない", () => {
  let seen = false;
  for (let seed = 1; seed < 200 && !seen; seed++) {
    const s = { ...createGame(seed), floor: 1, theme: "sunkenRuins", monsters: [] };
    const group = spawnMonsters(createRng(seed), s);
    if (group[0]?.species !== "potari") continue;
    seen = true;
    assert.ok(group.length >= 1 && group.length <= BEHAVIOR.packSize.max);
    for (const m of group) { assert.equal(m.species, "potari"); assert.ok(chebyshev(m, group[0]) <= 1); }
    assert.deepEqual(new Set(group.map((m) => m.id)).size, group.length, "id が重ならない");
    assert.equal(spawnMonsters(createRng(seed), s, 1).length, 1);
  }
  assert.ok(seen, "ポタリが出るシードがある");
});

test("最初は眠っている: 出たときは眠り、遠くでは動かず、近づかれると起きる（起きたターンは動かない）", () => {
  for (let seed = 1; seed < 300; seed++) {
    const s = { ...createGame(seed), floor: 1, theme: "mossCave", monsters: [] };
    const group = spawnMonsters(createRng(seed), s);
    if (group[0]?.species === "nemuritake") { assert.equal(group[0].dormant, true); break; }
  }
  let s = withSpecies(["#########", "#@.....m#", "#########"], "nemuritake");
  s.monsters[0].dormant = true;
  s = reduce(s, { type: "wait" });
  assert.deepEqual([s.monsters[0].x, s.monsters[0].dormant], [7, true], "遠くでは眠ったまま");
  s = { ...s, player: { ...s.player, x: 5 } };
  s = reduce(s, { type: "wait" });
  assert.deepEqual([s.monsters[0].x, s.monsters[0].dormant], [7, false], "近づかれると起きる");
  assert.ok(s.log.some((l) => l.includes("目を覚ました")));
  s = reduce(s, { type: "wait" });
  assert.equal(s.monsters[0].x, 6, "次のターンから動く");
});

test("最初は眠っている: 傷を負うと起きる", () => {
  let s = withSpecies(["#########", "#@.....m#", "#########"], "kaimoguri");
  s.monsters[0].dormant = true;
  s.monsters[0].hp -= 1;
  s = reduce(s, { type: "wait" });
  assert.equal(s.monsters[0].dormant, false);
});

test("離れて撃つ: 狙える位置では寄らずに撃ち、狙えない位置からは近づく", () => {
  const shot = [{ id: "glintshot", cd: 1 }];
  let s = withSpecies(["#########", "#@..m...#", "#########"], "kirabane", { skills: shot });
  s = reduce(s, { type: "wait" });
  assert.equal(s.monsters[0].x, 4, "クールタイム中も寄らない");
  const hp = s.player.hp;
  s = reduce(s, { type: "wait" });
  assert.ok(s.player.hp < hp || s.log.some((l) => l.includes("きらめき撃ち")), "クールタイム明けに撃つ");
  let t = withSpecies(["#########", "#@......#", "#.......#", "#...m...#", "#.......#", "#########"], "kirabane", { skills: shot });
  const before = chebyshev(t.monsters[0], t.player);
  t = reduce(t, { type: "wait" });
  assert.ok(chebyshev(t.monsters[0], t.player) < before, "線の上にいなければ近づく");
});

test("HP が減ると逃げる: fleeBelow 以下で相手から遠ざかり、ログを 1 回だけ出す。HP が多いうちは向かってくる", () => {
  let s = withSpecies(["##########", "#@.m.....#", "##########"], "hitodamari");
  s.monsters[0].hp = Math.floor(monsterStats(s.monsters[0]).hp * BEHAVIOR.fleeBelow);
  s = reduce(s, { type: "wait" });
  assert.ok(s.monsters[0].x > 3, "遠ざかる");
  s = reduce(s, { type: "wait" });
  assert.equal(s.log.filter((l) => l.includes("逃げ出した")).length, 1);
  let t = withSpecies(["##########", "#@....m..#", "##########"], "hitodamari");
  t = reduce(t, { type: "wait" });
  assert.ok(t.monsters[0].x < 6, "HP が多いうちは向かってくる");
});
