// 図鑑のマップと BGM の記録（GD 269 章）: 起動時に前からの保存を引き継ぎ、冒険の場面で新しく集めたときだけ保存する。
import { createStore } from "@kit/storage";
import { collect, emptyCollection, inherit, soundCollection } from "../core/collection.js";
import { COLLECTION_STORE } from "../data/collection.js";

/** @typedef {import("../core/collection.js").Collection} Collection */

/** @param {Pick<Storage, "getItem" | "setItem">} [storage] */
export function createCollectionStore(storage) {
  const store = createStore({ key: COLLECTION_STORE.key, version: COLLECTION_STORE.version, defaults: emptyCollection(), storage });
  return { ...store, load: () => soundCollection(store.load()) };
}

/**
 * @param {object} options
 * @param {ReturnType<typeof createCollectionStore>} options.store
 * @param {boolean} options.enabled 保存するか（開発用の ?debug では、その場の表示だけ）
 * @param {Parameters<typeof inherit>[1]} options.saves 前からの保存
 */
export function createCollection({ store, enabled, saves }) {
  let now = store.load();
  /** @param {Collection} next */
  const set = (next) => {
    if (next === now) return;
    now = next;
    if (enabled) store.save(now);
  };
  set(inherit(now, saves));
  return {
    /** @returns {Collection} */
    now: () => now,
    /** その景色の階に入った（同じ景色なら何もしない） @param {string} id */
    enter: (id) => set(collect(now, "maps", [id])),
    /** ゲームの場面で曲が流れ始めた @param {string} id */
    hear: (id) => set(collect(now, "songs", [id])),
  };
}
