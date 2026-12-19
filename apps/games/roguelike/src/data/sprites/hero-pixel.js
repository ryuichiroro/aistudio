// 選択画面の 32×32 の絵と、その 8 方向のポーズを盤面のドットに縮める。
import { swapPalette } from "@kit/pixel";
import { HERO_CHOICES } from "../hero-look.js";
import { heroFrameArt } from "./hero-frames.js";

export const HERO_BOARD_SIZE = Object.freeze({ width: 16, height: 24 });

const SOURCE_WIDTH = 32;
const SOURCE_HEIGHT = 32;
const OUTLINE = "k";
const OUTLINE_COLOR = "#0d0d14";
const BOARD_PALETTES = Object.freeze({
  A: swapPalette(HERO_CHOICES[0].sprite.palette, { [OUTLINE]: OUTLINE_COLOR, C: "#35447c", R: "#983247", p: "#46405e" }),
  B: swapPalette(HERO_CHOICES[1].sprite.palette, { [OUTLINE]: OUTLINE_COLOR, C: "#25556b", R: "#329797", p: "#57435a" }),
});
const AMBER_ITEM_X = 20;
const AMBER_ITEM_Y = 20;
const AMBER_ITEM_WIDTH = 4;
const AMBER_ITEM_HEIGHT = 6;
const AMBER_ITEM = HERO_CHOICES[1].sprite.rows
  .slice(AMBER_ITEM_Y, AMBER_ITEM_Y + AMBER_ITEM_HEIGHT)
  .map(row => row.slice(AMBER_ITEM_X, AMBER_ITEM_X + AMBER_ITEM_WIDTH));

/**
 * 各出力ドットに重なる元の色を面積で比較する。色の追加や透明との混色はしない。
 * 不透明色が同面積なら輪郭より内側の色を残す。
 * @param {readonly string[]} rows
 */
function reducePixels(rows) {
  const { width, height } = HERO_BOARD_SIZE;
  const columns = SOURCE_WIDTH / width;
  return Array.from({ length: height }, (_, y) => {
    const top = y * SOURCE_HEIGHT;
    const bottom = top + SOURCE_HEIGHT;
    return Array.from({ length: width }, (_, x) => {
      const left = x * columns;
      const weights = new Map();
      let filled = 0;
      for (let sy = Math.floor(top / height); sy < Math.ceil(bottom / height); sy++) {
        const overlap = Math.min(bottom, (sy + 1) * height) - Math.max(top, sy * height);
        for (const symbol of rows[sy].slice(left, left + columns)) {
          if (symbol === ".") continue;
          weights.set(symbol, (weights.get(symbol) ?? 0) + overlap);
          filled += overlap;
        }
      }
      if (filled * 3 < columns * SOURCE_HEIGHT) return ".";
      let best = ".", weight = 0;
      for (const [symbol, area] of weights) {
        if (area > weight || (area === weight && best === OUTLINE)) {
          best = symbol;
          weight = area;
        }
      }
      return best;
    }).join("");
  });
}

/** 縮小で途切れた輪郭を上下左右の 1 ドットだけ補う。 @param {readonly string[]} rows */
function outlinePixels(rows) {
  return rows.map((row, y) => [...row].map((symbol, x) => {
    if (symbol !== ".") return symbol;
    const neighbors = [row[x - 1], row[x + 1], rows[y - 1]?.[x], rows[y + 1]?.[x]];
    return neighbors.some(color => color && color !== "." && color !== OUTLINE) ? OUTLINE : symbol;
  }).join(""));
}

/**
 * 若葉の旅人が持つ物を、元の正面絵から切り出したまま手元に付ける。
 * @param {readonly string[]} rows @param {import("@kit/pixel").Anchor} hand
 */
function withAmberItem(rows, hand) {
  const pixels = rows.map(row => [...row]);
  AMBER_ITEM.forEach((row, y) => {
    [...row].forEach((symbol, x) => {
      if (symbol !== ".") pixels[hand.y - 1 + y][hand.x + x] = symbol;
    });
  });
  return pixels.map(row => row.join(""));
}

/**
 * 元絵の形と手持ち品を残し、輪郭と服の明暗を盤面用に調整した 1 コマ。
 * 攻撃の専用クリップが入るまでは待機絵を使い、既存の踏み込みは描画側で適用する。
 * @param {import("../hero-look.js").HeroLook} look
 * @param {import("./index.js").HeroView} view
 * @param {import("./index.js").HeroPose} pose
 * @param {number} index
 * @param {boolean} armed
 */
export function heroPixelArt(look, view, pose, index, armed) {
  const front = view === "down";
  const amber = look === "B";
  const sprite = HERO_CHOICES[amber ? 1 : 0].sprite;
  const motion = pose === "walk" ? pose : "idle";
  const customItem = !armed && amber && !front;
  const frame = heroFrameArt(look, view, motion, index, armed || customItem);
  let source = frame.rows;
  if (!armed && front && motion === "idle" && index === 0) {
    const padding = ".".repeat(amber ? 3 : 1);
    source = sprite.rows.map(row => (padding + row).slice(0, SOURCE_WIDTH));
  } else if (customItem) {
    source = withAmberItem(source, frame.anchors.hand);
  }
  /** @param {import("@kit/pixel").Anchor} position */
  const resizeAnchor = position => ({
    ...position,
    x: Math.floor(position.x * HERO_BOARD_SIZE.width / SOURCE_WIDTH),
    y: Math.floor(position.y * HERO_BOARD_SIZE.height / SOURCE_HEIGHT),
  });
  return {
    rows: outlinePixels(reducePixels(source)),
    palette: BOARD_PALETTES[look],
    anchors: { hand: resizeAnchor(frame.anchors.hand), body: resizeAnchor(frame.anchors.body) },
  };
}
