// ゲームオーバーの記録の保存先（GD 261 章）。
import { createStore } from "@kit/storage";
import { soundDefeats } from "../core/defeats.js";
import { DEFEATS } from "../data/ending.js";

/** @param {Pick<Storage, "getItem" | "setItem">} [storage] */
export function createDefeatStore(storage) {
  const store = createStore({ key: DEFEATS.key, version: DEFEATS.version, defaults: /** @type {import("../core/defeats.js").DefeatEntry[]} */ ([]), validate: (v) => Array.isArray(v), storage });
  return { ...store, load: () => soundDefeats(store.load()) };
}
