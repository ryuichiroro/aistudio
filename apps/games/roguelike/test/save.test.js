import { test } from "node:test";
import assert from "node:assert/strict";
import { createStore } from "@kit/storage";
import { createGame, reduce } from "../src/core/reduce.js";
import { isSavedGame } from "../src/core/save.js";
import { SAVE } from "../src/data/rules.js";

/** @returns {Pick<Storage, "getItem" | "setItem"> & { data: Record<string, string> }} */
const memory = () => {
  /** @type {Record<string, string>} */
  const data = {};
  return { data, getItem: (k) => data[k] ?? null, setItem: (k, v) => { data[k] = v; } };
};

/** @param {Pick<Storage, "getItem" | "setItem">} storage */
const saveStore = (storage) => createStore({ key: SAVE.key, version: SAVE.version, defaults: null, validate: (v) => v === null || isSavedGame(v), storage });

test("途中の冒険を保存して読み込むと同じ state になり、同じ入力で同じ続きになる", () => {
  let s = createGame(31, { startFloor: 3 });
  for (const dir of /** @type {const} */ (["e", "s", "w", "n", "e", "e"])) s = reduce(s, { type: "move", dir });
  assert.ok(isSavedGame(s));
  const storage = memory();
  assert.ok(saveStore(storage).save(s));
  const loaded = saveStore(storage).load();
  assert.deepEqual(loaded, s);
  assert.ok(loaded);
  assert.deepEqual(reduce(loaded, { type: "wait" }), reduce(s, { type: "wait" }));
});

test("ない・壊れた・形の違う・終わった冒険の保存は続きに使わない", () => {
  const s = createGame(5);
  const storage = memory();
  assert.equal(saveStore(storage).load(), null);
  /** @type {unknown[]} */
  const bad = [
    { ...s, status: "dead" },
    { ...s, map: { ...s.map, tiles: s.map.tiles.slice(1) } },
    { ...s, seen: [] },
    { ...s, player: { ...s.player, hp: 0 } },
    { ...s, monsters: [{ x: 1 }] },
    { ...s, inventory: [1] },
    { ...s, floor: 0 },
    { ...s, rngState: "x" },
    { ...s, monsters: s.monsters.map(({ skills, ...m }) => m) }, // スキルのない古い形（P14 より前）
    { ...s, player: { ...s.player, ail: undefined } },
  ];
  for (const v of bad) {
    assert.equal(isSavedGame(v), false);
    storage.data[SAVE.key] = JSON.stringify({ v: SAVE.version, data: v });
    assert.equal(saveStore(storage).load(), null);
  }
  storage.data[SAVE.key] = "{broken";
  assert.equal(saveStore(storage).load(), null);
  storage.data[SAVE.key] = JSON.stringify({ v: SAVE.version + 1, data: s });
  assert.equal(saveStore(storage).load(), null, "版が違えば使わない");
  for (const v of [null, 1, "x", []]) assert.equal(isSavedGame(v), false);
});
