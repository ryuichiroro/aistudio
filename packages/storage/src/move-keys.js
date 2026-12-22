// 保存キーの引っ越し。旧キーの値を新キーへ 1 回だけ写す。旧キーは消さない。

/** @typedef {import("./index.js").StorageLike} StorageLike */
/** @typedef {StorageLike & Pick<Storage, "removeItem">} MovableStorage */

/** 読み書きできないときの保存先。createStore は既定値を返し、save は false になる @type {StorageLike} */
const NO_STORAGE = Object.freeze({
  getItem: () => null,
  setItem() { throw new Error("storage unavailable"); },
});

/**
 * 旧キーの値を新キーへ写し、以後の読み書きに使う保存先を返す。どの保存を読むよりも前に呼ぶ。例外は出さない。
 * - 済んだら doneKey に印を付け、印があれば何もしない（あとで新キーを消しても旧キーから戻らない）
 * - 新キーに値があれば上書きしない。値は中身を見ずにそのまま写す
 * - 失敗したら印を付けず、写した分を片付ける。返す保存先は新キーへの読み書きを旧キーに読み替えるので、その回も続きから使え、次の起動でやり直せる
 * @param {{ keys: Readonly<Record<string, string>>, doneKey: string, storage?: MovableStorage | null }} options keys は { 新キー: 旧キー }。storage の既定は globalThis.localStorage
 * @returns {StorageLike} createStore の storage に渡す
 */
export function moveKeys({ keys, doneKey, storage }) {
  try {
    const target = storage === undefined ? globalThis.localStorage : storage;
    if (!target) return NO_STORAGE;
    if (target.getItem(doneKey) !== null || copyAll(target, keys, doneKey)) return target;
    return withOldKeys(target, keys);
  } catch {
    return NO_STORAGE; // 引っ越し済みか分からないまま書くと、旧キーの値を引き継げなくなる
  }
}

/** @param {MovableStorage} storage @param {Readonly<Record<string, string>>} keys @param {string} doneKey @returns {boolean} 全部写して印を付けたか */
function copyAll(storage, keys, doneKey) {
  /** @type {string[]} */
  const written = [];
  try {
    for (const [key, oldKey] of Object.entries(keys)) {
      const value = storage.getItem(oldKey);
      if (value === null || storage.getItem(key) !== null) continue;
      written.push(key);
      storage.setItem(key, value);
    }
    written.push(doneKey);
    storage.setItem(doneKey, "1");
    return true;
  } catch {
    for (const key of written) {
      try { storage.removeItem(key); } catch { /* 消せずに残ったキーは withOldKeys が新キーのまま使う */ }
    }
    return false;
  }
}

/**
 * 新キーが空のものだけ旧キーに読み替える。値が残っている新キーは次の起動でも上書きされないので、そのまま使う。
 * @param {StorageLike} storage @param {Readonly<Record<string, string>>} keys @returns {StorageLike}
 */
function withOldKeys(storage, keys) {
  const routes = new Map(Object.entries(keys).filter(([key]) => storage.getItem(key) === null));
  return {
    getItem: (key) => storage.getItem(routes.get(key) ?? key),
    setItem: (key, value) => storage.setItem(routes.get(key) ?? key, value),
  };
}
