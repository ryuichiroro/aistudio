// P25 モンスターの追加（2 回目）と系統（GD 30 章・28.1）。
import { test } from "node:test";
import assert from "node:assert/strict";
import { createRng } from "@kit/rng";
import { createGame } from "../src/core/reduce.js";
import { pickSpecies, speciesForFloor, spawnMonsters } from "../src/core/monster.js";
import { SPECIES, speciesById } from "../src/data/monsters.js";
import { LINEAGES, lineageById } from "../src/data/lineages.js";
import { MONSTER_SPRITES } from "../src/data/sprites/index.js";

const P25_SPECIES = ["tsutamaki", "togemi", "kageboushi", "yukifukuro"];
const zako = SPECIES.filter((s) => !s.boss && !s.unique);

test("全部の種族（ボス・中ボスも）に、一覧にある系統が 1 つある", () => {
  for (const s of SPECIES) assert.equal(lineageById(s.lineage).id, s.lineage, s.id);
});

test("雑魚は解放で加わる40種を含めて178種。初期の雑魚は9系統あり、どの系統も5〜16種", () => {
  assert.equal(zako.length, 178);
  assert.equal(SPECIES.filter((s) => !s.lord).length, 205, "中ボス・大ボスも入れて 205 種（ぬし専用モンスターは別）");
  assert.equal(LINEAGES.length, 9);
  const counts = LINEAGES.map((l) => zako.filter((s) => s.lineage === l.id && !s.bossUnlock).length);
  assert.ok(counts.every((n) => n >= 5 && n <= 16), counts.join(","));
});

test("P25 の 4 種: 絵（待機 2 コマ・色違い）・景色・出てくる階・スキルの候補がそろい、その景色と階で出る", () => {
  for (const id of P25_SPECIES) {
    const s = speciesById(id);
    assert.equal(MONSTER_SPRITES[id].frames.length, 2, id);
    assert.ok(s.themes && s.themes.length === 1, id);
    const theme = /** @type {readonly string[]} */ (s.themes)[0];
    assert.ok(speciesForFloor(s.floors.min, theme).includes(id), id);
    const rng = createRng(3);
    let found = false;
    for (let i = 0; i < 500 && !found; i++) found = pickSpecies(rng, s.floors.min, theme) === id;
    assert.ok(found, `${id} が ${theme} で出る`);
  }
});

test("同じシードで同じ出現（新しい種族の景色でも）", () => {
  for (const [floor, theme] of /** @type {const} */ ([[1, "mossCave"], [2, "sunkenRuins"], [3, "crystalMine"], [4, "frozenHollow"]])) {
    for (const seed of [2, 9]) {
      const s = { ...createGame(seed), floor, theme, monsters: [] };
      assert.deepEqual(spawnMonsters(createRng(seed), s), spawnMonsters(createRng(seed), s));
    }
  }
});
