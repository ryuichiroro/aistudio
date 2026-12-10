import { test } from "node:test";
import assert from "node:assert/strict";
import { createStore } from "@kit/storage";
import { addHighScore, isHighScoreList, scoreEntry } from "../src/core/highscores.js";
import { HIGH_SCORES } from "../src/data/rules.js";
import { fromAscii } from "./helpers.js";

/** @param {number} score */
const entry = (score) => ({ score, floor: 1, level: 1, kills: 0, recruits: 0, cleared: false, seed: score });

test("記録は終わった state から作る", () => {
  const s = { ...fromAscii(["###", "#@#", "###"]), floor: 3, kills: 4, recruits: 1, status: /** @type {const} */ ("dead") };
  assert.deepEqual(scoreEntry(s), { score: 300 + 20 + 20, floor: 3, level: 1, kills: 4, recruits: 1, cleared: false, seed: 1 });
});

test("高い順に入り、同点は先の記録が上、上位 5 件だけ残る", () => {
  let list = /** @type {ReturnType<typeof entry>[]} */ ([]);
  for (const s of [100, 300, 200, 300, 50, 400]) list = addHighScore(list, entry(s)).list;
  assert.deepEqual(list.map((e) => e.score), [400, 300, 300, 200, 100]);
  assert.equal(list[1].seed, 300);
  const low = addHighScore(list, entry(10));
  assert.equal(low.rank, -1);
  assert.equal(low.list.length, HIGH_SCORES.limit);
  assert.equal(addHighScore(list, entry(250)).rank, 3);
  assert.equal(addHighScore([], entry(1)).rank, 0);
});

test("形の確認: 壊れた一覧は受け付けない", () => {
  assert.equal(isHighScoreList([entry(5)]), true);
  assert.equal(isHighScoreList([]), true);
  assert.equal(isHighScoreList([{ ...entry(5), cleared: "yes" }]), false);
  assert.equal(isHighScoreList([{ score: 1 }]), false);
  assert.equal(isHighScoreList({}), false);
  assert.equal(isHighScoreList([null]), false);
});

test("@kit/storage で保存して読み戻せ、壊れた保存は空の一覧になる", () => {
  const m = new Map();
  const storage = { getItem: (/** @type {string} */ k) => m.get(k) ?? null, setItem: (/** @type {string} */ k, /** @type {string} */ v) => { m.set(k, v); } };
  const store = createStore({ key: HIGH_SCORES.key, version: HIGH_SCORES.version, defaults: /** @type {ReturnType<typeof entry>[]} */ ([]), validate: isHighScoreList, storage });
  store.save(addHighScore(store.load(), entry(120)).list);
  assert.deepEqual(store.load().map((e) => e.score), [120]);
  m.set(HIGH_SCORES.key, '{"v":1,"data":[{"score":"x"}]}');
  assert.deepEqual(store.load(), []);
});
