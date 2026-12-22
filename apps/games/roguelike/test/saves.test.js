// 保存キーの引っ越しと、古い版の読み込み（docs/ARCHITECTURE.md「保存の互換」）
import { test } from "node:test";
import assert from "node:assert/strict";
import { createGame } from "../src/core/reduce.js";
import { migrateSavedGame } from "../src/core/save.js";
import { emptyDex } from "../src/core/dex.js";
import { emptyExpeditions } from "../src/core/expeditions.js";
import { ACHIEVEMENTS } from "../src/data/achievements.js";
import { HERO_CHOICES } from "../src/data/hero-look.js";
import { SAVE } from "../src/data/rules.js";
import { MOVED_KEYS, MOVED_MARK, SAVE_KEYS as K } from "../src/data/save-keys.js";
import { openSaves } from "../src/input/saves.js";

/** localStorage の代わり。full に入れたキーは書けない @param {Record<string, string>} [data] */
const memory = (data = {}) => ({
  data: { ...data },
  /** @type {Set<string>} */
  full: new Set(),
  /** @param {string} k */
  getItem(k) { return this.data[k] ?? null; },
  /** @param {string} k @param {string} v */
  setItem(k, v) { if (this.full.has(k)) throw new Error("QuotaExceededError"); this.data[k] = v; },
  /** @param {string} k */
  removeItem(k) { delete this.data[k]; },
});
/** @param {number} v @param {unknown} data */
const saved = (v, data) => JSON.stringify({ v, data });
const pairs = Object.entries(MOVED_KEYS);
const game = createGame(31, { startFloor: 3 });
const score = { score: 300, floor: 3, level: 4, kills: 2, recruits: 1, cleared: false, seed: 31 };

/** 前の版が旧キーに残した 10 個の保存（途中セーブは v16、実績は 1 つ前の版） */
const legacy = () => ({
  "aistudio.roguelike.save": saved(16, { ...game, runAchievementIds: [ACHIEVEMENTS[0].id] }),
  "aistudio.roguelike.highscores": saved(1, [score]),
  "aistudio.roguelike.run-time": saved(1, { seed: game.seed, ms: 65000 }),
  "aistudio.roguelike.dex": saved(1, emptyDex()),
  "aistudio.roguelike.achievements": saved(1, { done: [ACHIEVEMENTS[0].id, "topTeam"] }),
  "aistudio.roguelike.expeditions": saved(1, emptyExpeditions()),
  "aistudio.roguelike.hero-name": saved(1, "ミナト"),
  "aistudio.roguelike.hero-look": saved(1, HERO_CHOICES[1].id),
  "aistudio.roguelike.guide": saved(1, { seen: true }),
  "aistudio.roguelike.tips": saved(1, ["move"]),
});

test("10 キーすべてを写し、旧キーも残す。v16 の途中セーブと 1 つ前の版の実績も読める", () => {
  const old = legacy();
  assert.deepEqual(pairs.map(([, from]) => from).sort(), Object.keys(old).sort());
  const s = memory(old);
  const stores = openSaves({ useRun: true, storage: s });
  for (const [key, from] of pairs) {
    assert.ok(key.startsWith("dungeon-parade."), key);
    assert.equal(s.data[key], old[/** @type {keyof typeof old} */ (from)], key);
    assert.equal(s.data[from], old[/** @type {keyof typeof old} */ (from)], from);
  }
  assert.equal(s.data[MOVED_MARK], "1");
  const { saved: run, runIds } = stores.run.load();
  assert.equal(run?.seed, game.seed);
  assert.deepEqual(run?.map, game.map);
  assert.deepEqual(runIds, [ACHIEVEMENTS[0].id]);
  assert.deepEqual(stores.scores.load(), [score]);
  assert.deepEqual(stores.achievements.load().done, [ACHIEVEMENTS[0].id], "topTeam は前の版の直し方どおり外す");
  assert.equal(stores.heroName.load(), "ミナト");
  assert.equal(stores.heroLook.load(), HERO_CHOICES[1].id);
  assert.deepEqual(stores.guide.load(), { seen: true });
  stores.clock.begin(game.seed, true);
  assert.equal(stores.clock.seconds(), 65);
});

test("引っ越しのあとに途中セーブや記録を消して起動し直しても、旧キーから戻らない", () => {
  const s = memory(legacy());
  openSaves({ useRun: true, storage: s }).run.save(null, []);
  assert.equal(openSaves({ useRun: true, storage: s }).run.load().saved, null);
  for (const [key] of pairs) s.removeItem(key);
  const again = openSaves({ useRun: true, storage: s });
  assert.equal(again.run.load().saved, null);
  assert.deepEqual(again.scores.load(), []);
  for (const [key] of pairs) assert.equal(s.data[key], undefined, key);
});

test("新キーに値があれば上書きしない", () => {
  const s = memory({ ...legacy(), [K.heroName]: saved(1, "アオイ") });
  assert.equal(openSaves({ useRun: true, storage: s }).heroName.load(), "アオイ");
});

test("途中で書けなくなっても旧キーのまま遊べ、その回の進み具合ごと次の起動で引き継ぐ", () => {
  const s = memory(legacy());
  s.full.add(K.guide);
  const stores = openSaves({ useRun: true, storage: s });
  for (const key of [...pairs.map(([k]) => k), MOVED_MARK]) assert.equal(s.data[key], undefined, key);
  const { saved: run } = stores.run.load();
  assert.ok(run);
  stores.run.save({ ...run, turn: run.turn + 5 }, []);
  stores.scores.save([score, score]);
  stores.achievements.save({ done: [ACHIEVEMENTS[1].id] });
  stores.expeditions.save(emptyExpeditions());
  stores.dex.save(emptyDex());
  stores.heroName.save("アオイ");
  stores.heroLook.save(HERO_CHOICES[0].id);
  stores.guide.save({ seen: false });
  stores.clock.begin(game.seed, true);
  stores.clock.tick();
  assert.deepEqual(Object.keys(s.data).sort(), Object.keys(legacy()).sort(), "どの保存先も旧キーに書く");
  s.full.clear();
  const again = openSaves({ useRun: true, storage: s });
  assert.equal(again.run.load().saved?.turn, run.turn + 5);
  assert.equal(again.scores.load().length, 2);
  assert.equal(again.heroName.load(), "アオイ");
  assert.equal(s.data[MOVED_MARK], "1");
});

test("壊れたデータはそのまま写し、起動は既定値で続ける", () => {
  for (const broken of ["", "{壊れた", "null", "[]", saved(1, { x: 1 }), saved(16, { status: "playing" }), saved(15, game), saved(99, game)]) {
    const s = memory(Object.fromEntries(pairs.map(([, from]) => [from, broken])));
    const stores = openSaves({ useRun: true, storage: s });
    assert.equal(stores.run.load().saved, null, broken);
    assert.deepEqual(stores.scores.load(), []);
    assert.deepEqual(stores.dex.load(), emptyDex());
    assert.deepEqual(stores.achievements.load(), { done: [] });
    assert.deepEqual(stores.expeditions.load(), emptyExpeditions());
    assert.deepEqual([stores.heroName.load(), stores.heroLook.load(), stores.guide.load()], [null, null, { seen: false }]);
  }
});

test("途中セーブの migrate は 1 版ずつ、やり直しの地点も一緒に直す。直し方がなければ続きなし", () => {
  const steps = { 16: (/** @type {any} */ s) => ({ ...s, a: s.turn + 1 }), 17: (/** @type {any} */ s) => ({ ...s, b: s.a * 2 }) };
  const old = { turn: 1, checkpoint: { turn: 4 } };
  assert.deepEqual(migrateSavedGame(old, 16, { steps, to: 18 }), { turn: 1, a: 2, b: 4, checkpoint: { turn: 4, a: 5, b: 10 } });
  assert.deepEqual(old, { turn: 1, checkpoint: { turn: 4 } });
  assert.deepEqual(migrateSavedGame({ turn: 1, checkpoint: null }, 17, { steps, to: 18 }), { turn: 1, b: NaN, checkpoint: null });
  assert.equal(migrateSavedGame(old, 15, { steps, to: 18 }), null);
  assert.equal(migrateSavedGame(null, 16, { steps, to: 18 }), null);
  assert.equal(migrateSavedGame(game, SAVE.version - 1), null, "15 以前の直し方はない");
});
