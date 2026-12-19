// 文字列で書いたドット絵をパレットで色に変え、canvas に整数倍で描く。絵の中身（何の絵か）は知らない。

/**
 * 絵: 1 行 1 文字列、1 文字が 1 ドットの記号。全行同じ長さ。
 * @typedef {readonly string[]} Pixmap
 */
/**
 * パレット: 記号 → CSS の色。null は透明。
 * @typedef {Readonly<Record<string, string | null>>} Palette
 */
/**
 * 描画先に必要なものだけ（CanvasRenderingContext2D の一部）。
 * @typedef {{ fillStyle: unknown, fillRect(x: number, y: number, w: number, h: number): void, imageSmoothingEnabled?: boolean }} PixelContext
 */

/**
 * 絵とパレットの問題を調べる。問題がなければ空配列。
 * 調べること: 行がない・空の行・行の長さ違い・パレットにない記号。
 * @param {Pixmap} rows
 * @param {Palette} palette
 * @returns {string[]} 問題の説明（日本語）
 */
export function checkSprite(rows, palette) {
  /** @type {string[]} */
  const problems = [];
  if (!Array.isArray(rows) || rows.length === 0) return ["行がありません"];
  const width = [...rows[0]].length;
  if (width === 0) problems.push("1 行目が空です");
  /** @type {Set<string>} */
  const missing = new Set();
  rows.forEach((row, y) => {
    const chars = [...row];
    if (chars.length !== width) problems.push(`${y + 1} 行目の長さが ${chars.length}（1 行目は ${width}）`);
    for (const c of chars) if (!Object.hasOwn(palette, c)) missing.add(c);
  });
  for (const c of missing) problems.push(`パレットにない記号「${c}」`);
  return problems;
}

/**
 * 絵の大きさ。
 * @param {Pixmap} rows
 * @returns {{ width: number, height: number }}
 */
export function spriteSize(rows) {
  return { width: rows.length === 0 ? 0 : [...rows[0]].length, height: rows.length };
}

/**
 * 絵を色の 2 次元配列にする（[y][x]、透明は null）。問題があれば Error。
 * @param {Pixmap} rows
 * @param {Palette} palette
 * @returns {(string | null)[][]}
 */
export function toColors(rows, palette) {
  const problems = checkSprite(rows, palette);
  if (problems.length > 0) throw new Error(`toColors: ${problems.join(" / ")}`);
  return rows.map((row) => [...row].map((c) => palette[c]));
}

/**
 * パレットの一部を差し替えた新しいパレット（元は変えない）。色違いや暗い版に使う。
 * @param {Palette} base
 * @param {Palette} overrides
 * @returns {Palette}
 */
export function swapPalette(base, overrides) {
  return Object.freeze({ ...base, ...overrides });
}

/**
 * 絵を ctx の (x, y) に scale 倍で描く。1 ドットは scale×scale の正方形で、ぼかさない。
 * 横に同じ色が続くドットはまとめて 1 回で塗る。問題のある絵は Error。
 * @param {PixelContext} ctx
 * @param {Pixmap} rows
 * @param {Palette} palette
 * @param {{ x?: number, y?: number, scale?: number }} [options] scale は 1 以上の整数（既定 1）
 */
export function drawSprite(ctx, rows, palette, { x = 0, y = 0, scale = 1 } = {}) {
  assertScale(scale, "drawSprite");
  const colors = toColors(rows, palette);
  if ("imageSmoothingEnabled" in ctx) ctx.imageSmoothingEnabled = false;
  colors.forEach((line, dy) => {
    let start = 0;
    for (let dx = 1; dx <= line.length; dx++) {
      if (dx < line.length && line[dx] === line[start]) continue;
      const color = line[start];
      if (color !== null) {
        ctx.fillStyle = color;
        ctx.fillRect(x + start * scale, y + dy * scale, (dx - start) * scale, scale);
      }
      start = dx;
    }
  });
}

/**
 * 絵を scale 倍で描いた新しい canvas を作る（何度も描く絵の下ごしらえに）。ブラウザ専用。
 * 描くときは描画先の imageSmoothingEnabled を false にし、整数座標に置く。
 * @param {Pixmap} rows
 * @param {Palette} palette
 * @param {number} [scale] 1 以上の整数（既定 1）
 * @returns {HTMLCanvasElement}
 */
export function createSpriteCanvas(rows, palette, scale = 1) {
  assertScale(scale, "createSpriteCanvas");
  const { width, height } = spriteSize(rows);
  const canvas = document.createElement("canvas");
  canvas.width = width * scale;
  canvas.height = height * scale;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("createSpriteCanvas: 2d context を取得できません");
  drawSprite(ctx, rows, palette, { scale });
  return canvas;
}

/**
 * 時刻から表示するコマを選ぶ。frameMs ごとに次のコマへ進み、最後まで行ったら最初に戻る。
 * @template T
 * @param {readonly T[]} frames 1 つ以上
 * @param {number} timeMs 経過時間（ミリ秒、負なら 0 扱い）
 * @param {number} frameMs 1 コマの長さ（ミリ秒、正の数）
 * @returns {T}
 */
export function pickFrame(frames, timeMs, frameMs) {
  if (frames.length === 0) throw new RangeError("pickFrame: frames が空です");
  if (!(frameMs > 0)) throw new RangeError(`pickFrame: frameMs は正の数 (${frameMs})`);
  const index = Math.floor(Math.max(0, timeMs) / frameMs) % frames.length;
  return frames[index];
}

/**
 * 左右反転した絵（右向きの絵から左向きを作る）。記号は 1 文字ずつ扱う。
 * @param {Pixmap} rows
 * @returns {Pixmap}
 */
export function flipX(rows) {
  return Object.freeze(rows.map((row) => [...row].reverse().join("")));
}

/**
 * @param {number} scale
 * @param {string} name
 */
function assertScale(scale, name) {
  if (!Number.isInteger(scale) || scale < 1) throw new RangeError(`${name}: scale は 1 以上の整数 (${scale})`);
}

export { composeLayers, attachLayer } from "./layers.js";
export { outlineOutside } from "./outline.js";
/** @typedef {import("./layers.js").Layer} Layer */
/** @typedef {import("./layers.js").Anchor} Anchor */
/** @typedef {import("./layers.js").Attachment} Attachment */
