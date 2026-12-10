// 例外を出さない、バージョン付きの保存（localStorage など）。読めないときはいつも既定値を返す。

/**
 * 保存先（localStorage と同じ形の一部）。
 * @typedef {Pick<Storage, "getItem" | "setItem">} StorageLike
 */

/**
 * @template T
 * @typedef {object} StoreOptions
 * @property {string} key 保存先のキー
 * @property {number} version データの形のバージョン。保存されたものと違えば既定値を返す
 * @property {T} defaults 既定値（JSON にできる値。load は毎回複製を返す）
 * @property {(value: unknown) => value is T} [validate] 読んだ値の形を確かめる。false なら既定値
 * @property {StorageLike | null} [storage] 既定は globalThis.localStorage（なければ・触れなければ保存しない）
 */

/**
 * @template T
 * @typedef {object} Store
 * @property {() => T} load 保存された値。ない・壊れている・バージョン違い・validate 失敗・保存先がないときは既定値の複製
 * @property {(value: T) => boolean} save 保存する。できなければ false（例外は出さない）
 */

/**
 * 保存先を 1 つのキーで読み書きする。保存形式は JSON の { v: version, data }。
 * @template T
 * @param {StoreOptions<T>} options
 * @returns {Store<T>}
 * @example
 * const scores = createStore({ key: "game.scores", version: 1, defaults: [], validate: Array.isArray });
 * const list = scores.load();
 * scores.save([...list, 120]);
 */
export function createStore(options) {
  const { key, version, defaults, validate } = options;
  const copyDefaults = () => /** @type {T} */ (JSON.parse(JSON.stringify(defaults)));
  const storage = () => (options.storage !== undefined ? options.storage : defaultStorage());

  return {
    load() {
      try {
        const raw = storage()?.getItem(key);
        if (raw == null) return copyDefaults();
        const parsed = JSON.parse(raw);
        if (!parsed || typeof parsed !== "object" || parsed.v !== version || !("data" in parsed)) return copyDefaults();
        if (validate && !validate(parsed.data)) return copyDefaults();
        return parsed.data;
      } catch {
        return copyDefaults();
      }
    },
    save(value) {
      try {
        const s = storage();
        if (!s) return false;
        s.setItem(key, JSON.stringify({ v: version, data: value }));
        return true;
      } catch {
        return false;
      }
    },
  };
}

/**
 * globalThis.localStorage。ない・触ると例外になる（プライベートモードや file:// など）ときは null。
 * @returns {StorageLike | null}
 */
function defaultStorage() {
  try {
    return globalThis.localStorage ?? null;
  } catch {
    return null;
  }
}
