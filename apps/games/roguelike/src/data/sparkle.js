// キラキラの見た目（GD 41 章）: 色違いのモンスターと、レジェンダリー・エピックのアイテム。色は @kit/styles のトークンだけ。
import { COLOR } from "@kit/styles";

/** @typedef {"shiny" | "legendary" | "epic"} SparkleKind */

/**
 * kinds 種類ごとの光の数と色、cycleMs 1 つの光が次に光るまで、shineMs 光っている長さ、arm いちばん大きいときの腕の長さ（ドット）、
 * spots 光る場所（絵に対する割合）、spotStep 光ごとに場所をいくつずらすか、still 動きを減らすときの濃さ、mark・markSize カードと持ち物の絵に重ねる印
 */
export const SPARKLE = Object.freeze({
  kinds: Object.freeze({
    shiny: Object.freeze({ count: 4, colors: Object.freeze([COLOR.accent, COLOR.text]) }),
    legendary: Object.freeze({ count: 3, colors: Object.freeze([COLOR.accent, COLOR.text]) }),
    epic: Object.freeze({ count: 4, colors: Object.freeze([COLOR.danger, COLOR.hot]) }),
  }),
  cycleMs: 1600, shineMs: 640, arm: 2, still: 0.6,
  spots: Object.freeze(/** @type {const} */ ([[0.16, 0.24], [0.82, 0.14], [0.5, 0.08], [0.1, 0.62], [0.88, 0.5], [0.7, 0.8], [0.28, 0.86]])),
  spotStep: 2, mark: "✦", markSize: "10px",
});
