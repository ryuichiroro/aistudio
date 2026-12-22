// シード付き乱数（mulberry32）。状態は 32bit 符号なし整数 1 つで、取得・復元できる。
// mulberry32 は Tommy Ettinger 作（2017）、CC0 1.0（パブリックドメイン）。
// 出典: https://gist.github.com/tommyettinger/46a874533244883189143505d203312c

/**
 * @typedef {object} Rng
 * @property {() => number} float 0 以上 1 未満の小数
 * @property {(min: number, max: number) => number} int min 以上 max 以下の整数（両端を含む）
 * @property {<T>(items: readonly T[]) => T} pick 配列から 1 つ選ぶ（空配列は例外）
 * @property {<T>(items: readonly T[]) => T[]} shuffle 並べ替えた新しい配列を返す（元は変えない）
 * @property {(probability: number) => boolean} chance probability（0〜1）の確率で true
 * @property {() => number} getState 現在の状態（createRng に渡すと続きから再開できる）
 * @property {(state: number) => void} setState 状態を復元する
 */

/**
 * シード付き乱数を作る。同じ seed からは常に同じ列が出る。
 * `createRng(rng.getState())` で続きから再開できる。
 * @param {number} seed 任意の整数（32bit に丸める）
 * @returns {Rng}
 * @example
 * const rng = createRng(42);
 * rng.int(1, 6); // 1〜6
 * const saved = rng.getState();
 */
export function createRng(seed) {
  let state = seed >>> 0;

  const float = () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };

  /** @type {Rng["int"]} */
  const int = (min, max) => {
    const lo = Math.ceil(Math.min(min, max));
    const hi = Math.floor(Math.max(min, max));
    return lo + Math.floor(float() * (hi - lo + 1));
  };

  return {
    float,
    int,
    pick(items) {
      if (items.length === 0) throw new RangeError("pick: 空の配列からは選べません");
      return items[int(0, items.length - 1)];
    },
    shuffle(items) {
      const out = items.slice();
      for (let i = out.length - 1; i > 0; i--) {
        const j = int(0, i);
        [out[i], out[j]] = [out[j], out[i]];
      }
      return out;
    },
    chance(probability) {
      return float() < probability;
    },
    getState: () => state,
    setState(next) {
      state = next >>> 0;
    },
  };
}
