// P31 取りこぼしの対応（GD 36 章）: 雑魚 6 種、景色の見分けやすさ、形態の変わる大ボスの図鑑の記録。
import { test } from "node:test";
import assert from "node:assert/strict";
import { createStore } from "@kit/storage";
import { createRng } from "@kit/rng";
import { createMonster, pickSpecies, speciesForFloor } from "../src/core/monster.js";
import { initialSkills } from "../src/core/skills.js";
import { emptyDex, isDex, markMet, updateDex } from "../src/core/dex.js";
import { SPECIES, speciesById } from "../src/data/monsters.js";
import { LEARNSETS, skillById } from "../src/data/skills.js";
import { NUSHI_SKILLS } from "../src/data/nushi.js";
import { DEX_DESC, DEX_STORE } from "../src/data/dex.js";
import { formsOf } from "../src/data/bosses.js";
import { THEMES, lookCount, themeById, themeKey } from "../src/data/themes/index.js";
import { ITEM_SPRITES, MONSTER_SPRITES } from "../src/data/sprites/index.js";
import { fromAscii } from "./helpers.js";

/** @typedef {import("../src/core/reduce.js").GameState} GameState */

const ZAKO = SPECIES.filter((s) => !s.boss && !s.unique);
const P31 = { nehori: "rootHollow", neishi: "rootHollow", shidagakure: "mushroomGrotto", tsuyukurage: "mushroomGrotto", sunamori: "sandTemple", karehane: "boneVale" };

test("全部の雑魚に、絵・色違い・説明文・スキルの候補・ぬしの特技がある。ぬしの特技は種族ごとに別", () => {
  for (const s of ZAKO) {
    assert.equal(MONSTER_SPRITES[s.id].frames.length, 2, s.id);
    assert.notDeepEqual(MONSTER_SPRITES[s.id].frames[0], MONSTER_SPRITES[s.id].frames[1], s.id);
    assert.notDeepEqual(MONSTER_SPRITES[s.id].palette, MONSTER_SPRITES[s.id].shinyPalette, s.id);
    assert.ok(DEX_DESC[s.id], s.id);
    assert.ok(LEARNSETS[s.id].learn.length > 0 && LEARNSETS[s.id].learn.every((l) => skillById(l.id)), s.id);
    assert.match(skillById(NUSHI_SKILLS[s.id]).desc, /ぬし専用/, s.id);
  }
  assert.equal(new Set(ZAKO.map((s) => NUSHI_SKILLS[s.id])).size, ZAKO.length);
  assert.equal(new Set(SPECIES.map((s) => s.name)).size, SPECIES.length, "名前が重ならない");
});

test("どの景色にもその景色を住みかにする敵（themes の先頭）がいて、新しい 6 種は自分の景色と階で出る", () => {
  for (const t of THEMES) assert.ok(ZAKO.some((s) => s.themes?.[0] === t.id), `${t.id} の敵`);
  for (const [id, theme] of Object.entries(P31)) {
    const s = speciesById(id);
    const rng = createRng(5);
    for (let f = s.floors.min; f <= s.floors.max; f++) {
      assert.ok(speciesForFloor(f, theme).includes(id), id);
      assert.ok(Array.from({ length: 400 }, () => pickSpecies(rng, f, theme)).includes(id), `${id} ${f}F`);
    }
  }
});

test("離れて撃つツユクラゲは、出たときから遠距離スキルを持つ", () => {
  for (let seed = 1; seed <= 20; seed++) {
    const ids = initialSkills(createRng(seed), "tsuyukurage", 1).map((s) => s.id);
    assert.ok(ids.includes("dewshot"));
  }
  assert.ok(createMonster(createRng(1), { id: 1, species: "tsuyukurage", level: 2, x: 0, y: 0, scale: 1 }).skills.length > 0);
});

/** @param {string} hex @returns {number[]} OKLab ×100 */
function lab(hex) {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  return [100 * (0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s), 100 * (1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s), 100 * (0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s)];
}
/** @param {readonly number[]} a @param {readonly number[]} b */
const gap = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
/** @param {readonly string[]} rows @param {Readonly<Record<string, string | null>>} pal */
const dots = (rows, pal) => rows.flatMap((r) => [...r].map((c) => pal[c] ?? null));
/** @param {(string | null)[]} a */
const mean = (a) => { const l = a.flatMap((c) => (c ? [lab(c)] : [])); return [0, 1, 2].map((k) => l.reduce((s, v) => s + v[k], 0) / l.length); };

test("見分けやすさ: 全景色と色違いで、床は暗く、散らす飾りは控えめで、壁と床の差があり、通れない飾りはアイテムと形か色が違う", () => {
  for (const t of THEMES) for (let i = 0; i < lookCount(t.id); i++) {
    const v = themeById(themeKey(t.id, i));
    const p = /** @type {Record<string, string>} */ (v.palettes.lit);
    const floor = lab(p.a);
    assert.ok(floor[0] <= 34.1, `${v.name}: 床が明るい ${floor[0].toFixed(1)}`);
    assert.ok(gap(lab(p.w), floor) >= 12, `${v.name}: 壁と床 ${gap(lab(p.w), floor).toFixed(1)}`);
    for (const d of v.decos) {
      const body = dots(d.rows, p);
      if (!d.block) {
        for (const c of new Set(body)) if (c) assert.ok(gap(lab(c), floor) <= 27.6 && Math.hypot(lab(c)[1], lab(c)[2]) <= 10, `${v.name}: ${d.label} ${c} ${gap(lab(c), floor).toFixed(1)}`);
        continue;
      }
      for (const [id, item] of Object.entries(ITEM_SPRITES)) {
        const b = dots(item.rows, item.palette);
        const both = body.filter((c, k) => c && b[k]).length;
        const any = body.filter((c, k) => c || b[k]).length;
        const score = gap(mean(body), mean(b)) / 10 + (1 - both / any) * 5; // 大きいほど似ていない。下限は P22 で点検した景色のいちばん似た組
        assert.ok(score >= 2.2, `${v.name}: ${d.label} と ${id} ${score.toFixed(2)}`);
      }
    }
  }
});

/** 大ボスが隣の部屋に 1 体 @param {string} species */
function lair(species) {
  const s = fromAscii(["#######", "#@.m..#", "#######"], { rooms: [{ x: 1, y: 1, w: 5, h: 1 }] });
  s.monsters[0].species = species;
  return s;
}
/** species のボスに出会い、姿を変え、最後の姿で倒すまでの図鑑 @param {import("../src/core/dex.js").Dex} dex @param {number} turns */
function hunt(dex, turns) {
  let prev = lair("mayunonushi");
  const step = (/** @type {Partial<GameState>} */ change) => { const next = /** @type {GameState} */ ({ ...structuredClone(prev), events: [], ...change }); markMet(next); dex = updateDex(dex, prev, next); prev = next; };
  step({});
  for (const form of formsOf("mayunonushi").slice(1)) step({ monsters: [{ ...prev.monsters[0], species: form }] });
  step({ turn: turns, monsters: [], events: [{ kind: "defeat", at: { x: 3, y: 1 }, id: prev.monsters[0].id, boss: true }] });
  return dex;
}

test("図鑑: マユラギアを倒すと 3 形態とも、出会った・倒した・最短撃破ターンが同じになる", () => {
  assert.deepEqual(formsOf("mayuqueen"), ["mayunonushi", "mayunonushi2", "mayuqueen"]);
  assert.deepEqual(formsOf("ooguro2"), ["ooguro", "ooguro2"]);
  assert.deepEqual(formsOf("mokori"), ["mokori"]);
  const dex = hunt(hunt(emptyDex(), 30), 20);
  for (const id of formsOf("mayunonushi")) {
    assert.deepEqual(dex.bosses[id], { met: 2, defeated: 2, bestTurns: 20 }, id);
    assert.deepEqual([dex.species[id].seen.normal, dex.species[id].defeated.normal], [1, 2], id);
  }
});

test("図鑑: 食い違った前の版の記録も読め、次に倒したときに揃う", () => {
  const zero = { normal: 0, shiny: 0, nushi: 0 };
  const entry = (/** @type {number} */ n) => ({ seen: { ...zero, normal: 1 }, defeated: { ...zero, normal: n }, recruited: { ...zero }, skills: ["shell"], bestRank: null });
  const old = { species: { mayunonushi: entry(0), mayunonushi2: entry(0), mayuqueen: entry(3) }, bosses: {
    mayunonushi: { met: 4, defeated: 0, bestTurns: null }, mayunonushi2: { met: 3, defeated: 0, bestTurns: null }, mayuqueen: { met: 3, defeated: 3, bestTurns: 25 } } };
  const raw = JSON.stringify({ v: 1, data: old });
  const store = createStore({ key: DEX_STORE.key, version: DEX_STORE.version, defaults: emptyDex(), validate: isDex, storage: { getItem: () => raw, setItem() {} } });
  assert.deepEqual(store.load(), old);
  const dex = hunt(store.load(), 40);
  for (const id of formsOf("mayunonushi")) {
    assert.deepEqual(dex.bosses[id], { met: 5, defeated: 4, bestTurns: 25 }, id);
    assert.equal(dex.species[id].defeated.normal, 4, id);
  }
});
