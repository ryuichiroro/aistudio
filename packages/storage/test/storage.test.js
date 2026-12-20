import { test } from "node:test";
import assert from "node:assert/strict";
import { createStore } from "@kit/storage";

/** Map を使った localStorage の代わり */
function memory() {
  const m = new Map();
  return {
    m,
    getItem: (/** @type {string} */ k) => (m.has(k) ? m.get(k) : null),
    setItem: (/** @type {string} */ k, /** @type {string} */ v) => { m.set(k, String(v)); },
  };
}

const isNumbers = (/** @type {unknown} */ v) => Array.isArray(v) && v.every((n) => typeof n === "number");

test("保存して読み戻せる。保存形式は { v, data }", () => {
  const storage = memory();
  const store = createStore({ key: "k", version: 2, defaults: [], storage });
  assert.equal(store.save([3, 1]), true);
  assert.deepEqual(store.load(), [3, 1]);
  assert.deepEqual(JSON.parse(storage.m.get("k")), { v: 2, data: [3, 1] });
});

test("何も保存されていなければ既定値。既定値は毎回複製で、書き換えても次に影響しない", () => {
  const store = createStore({ key: "k", version: 1, defaults: { list: [1] }, storage: memory() });
  const a = store.load();
  a.list.push(9);
  assert.deepEqual(store.load(), { list: [1] });
});

test("localStorage がない環境でも既定値を返し、save は false", () => {
  assert.equal("localStorage" in globalThis && globalThis.localStorage != null, false, "Node には localStorage がない前提");
  const store = createStore({ key: "k", version: 1, defaults: [7] });
  assert.deepEqual(store.load(), [7]);
  assert.equal(store.save([1]), false);
  const none = createStore({ key: "k", version: 1, defaults: [7], storage: null });
  assert.deepEqual(none.load(), [7]);
  assert.equal(none.save([1]), false);
});

test("保存先が例外を出しても既定値 / false", () => {
  const broken = { getItem: () => { throw new Error("denied"); }, setItem: () => { throw new Error("quota"); } };
  const store = createStore({ key: "k", version: 1, defaults: [], storage: broken });
  assert.deepEqual(store.load(), []);
  assert.equal(store.save([1]), false);
});

test("壊れた値（JSON でない・形が違う・validate 失敗）は既定値", () => {
  const storage = memory();
  const store = createStore({ key: "k", version: 1, defaults: [0], validate: isNumbers, storage });
  for (const raw of ["{not json", "null", "42", '"text"', '{"v":1}', '{"data":[1]}', '{"v":1,"data":["a"]}', '{"v":1,"data":{"x":1}}']) {
    storage.m.set("k", raw);
    assert.deepEqual(store.load(), [0], raw);
  }
});

test("古いバージョンの値は既定値", () => {
  const storage = memory();
  createStore({ key: "k", version: 1, defaults: [], storage }).save([5]);
  assert.deepEqual(createStore({ key: "k", version: 2, defaults: [], storage }).load(), []);
});

test("古いバージョンは migrate で直して読む。直した値も validate を通し、新しいバージョンや migrate の例外では既定値", () => {
  const read = (/** @type {number} */ v, /** @type {unknown} */ data, migrate = (/** @type {unknown} */ d, /** @type {number} */ from) => (from === 1 ? [d] : d)) => {
    const storage = memory();
    storage.setItem("k", JSON.stringify({ v, data }));
    return createStore({ key: "k", version: 2, defaults: [0], validate: isNumbers, migrate, storage }).load();
  };
  assert.deepEqual(read(1, 7), [7]);
  assert.deepEqual(read(1, "x"), [0]);
  assert.deepEqual(read(2, [5]), [5]);
  assert.deepEqual(read(3, [5]), [0]);
  assert.deepEqual(read(1, 7, () => { throw new Error("x"); }), [0]);
});
