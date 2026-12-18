// 左右対称の絵を左半分から作る道具（GD 75 章）。

/** 1 コマの列数の半分 */
const HALF = 8;

/**
 * 左半分（8 文字）の行を左右対称の 16 文字にする。16 文字の行はそのまま。
 * @param {string} row
 * @returns {string}
 */
const widen = (row) => (row.length === HALF ? row + [...row].reverse().join("") : row);

/**
 * モンスターの絵を作る。2 コマ目は squash 行目を抜いて 1 ドット沈ませ（息をしているように見える）、over の行を差し替える。
 * @param {Record<string, string>} colors 記号 → 色（k の輪郭と透明は足される）
 * @param {Record<string, string>} shiny 色違いで変わる色
 * @param {string} art 1 コマ目の左半分（16 行。前後の空行と行頭の空白は除く）
 * @param {number} squash 2 コマ目で抜く行（0 から）
 * @param {Readonly<Record<number, string>>} [over] 2 コマ目で差し替える行（0 から）→ 左半分
 * @returns {import("./index.js").MonsterSprite}
 */
export function mirrored(colors, shiny, art, squash, over = {}) {
  const palette = Object.freeze({ ".": null, k: "#0d0d14", ...colors });
  const rows = art.trim().split("\n").map((r) => widen(r.trim()));
  const low = [".".repeat(HALF * 2), ...rows.filter((_, y) => y !== squash)].map((r, y) => (over[y] ? widen(over[y]) : r));
  return Object.freeze({ palette, shinyPalette: Object.freeze({ ...palette, ...shiny }), frames: Object.freeze([Object.freeze(rows), Object.freeze(low)]) });
}

/**
 * 左右対称でないモンスターの絵を作る（GD 175 章）。2 コマ目は over の行だけを差し替える。
 * @param {Record<string, string>} colors 記号 → 色（k の輪郭と透明は足される）
 * @param {Record<string, string>} shiny 色違いで変わる色
 * @param {string} art 1 コマ目（16 文字 × 16 行。前後の空行と行頭の空白は除く）
 * @param {Readonly<Record<number, string>>} over 2 コマ目で差し替える行（0 から）→ 16 文字
 * @returns {import("./index.js").MonsterSprite}
 */
export function posed(colors, shiny, art, over) {
  const palette = Object.freeze({ ".": null, k: "#0d0d14", ...colors });
  const rows = art.trim().split("\n").map((r) => r.trim());
  return Object.freeze({ palette, shinyPalette: Object.freeze({ ...palette, ...shiny }), frames: Object.freeze([Object.freeze(rows), Object.freeze(rows.map((r, y) => over[y] ?? r))]) });
}
