// 選択画面の 32×32 の絵と、その 8 方向のポーズを盤面のドットに縮める。
import { swapPalette } from "@kit/pixel";
import { HERO_CHOICES } from "../../src/data/hero-look.js";
import { heroFrameArt } from "../../src/data/sprites/hero-frames.js";
import { HERO_HEADS, SILVER_HAIR_TAIL } from "./hero-heads.js";

export const HERO_BOARD_SIZE = Object.freeze({ width: 16, height: 24 });

const SOURCE_WIDTH = 32;
const DEFAULT_CROP = Object.freeze({ left: 2, width: 26 });
const AMBER_TORSO_CROP = Object.freeze({ left: 5, width: 22 });
const HEAD_HEIGHT = 12;
const TORSO_START = 16;
const TORSO_END = 26;
const TORSO_HEIGHT = 8;
const LEG_HEIGHT = 4;
const BANDS = [
  { start: TORSO_START, end: TORSO_END, height: TORSO_HEIGHT },
  { start: TORSO_END, end: 32, height: LEG_HEIGHT },
];
const OUTLINE = "k";
const OUTLINE_COLOR = "#0d0d14";
const EYE_HIGHLIGHT = HERO_CHOICES[0].sprite.palette.h;
const BOARD_PALETTES = Object.freeze({
  A: swapPalette(HERO_CHOICES[0].sprite.palette, { [OUTLINE]: OUTLINE_COLOR, C: "#35447c", R: "#983247", p: "#46405e", W: EYE_HIGHLIGHT }),
  B: swapPalette(HERO_CHOICES[1].sprite.palette, { [OUTLINE]: OUTLINE_COLOR, C: "#25556b", R: "#329797", p: "#57435a", W: EYE_HIGHLIGHT }),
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
 * @param {{ left: number, width: number }} torsoCrop
 */
function reducePixels(rows, torsoCrop) {
  const { width } = HERO_BOARD_SIZE;
  return BANDS.flatMap(({ start, end, height }) => Array.from({ length: height }, (_, y) => {
    const crop = start === TORSO_START ? torsoCrop : DEFAULT_CROP;
    const bandHeight = end - start;
    const top = start * height + y * bandHeight;
    const bottom = top + bandHeight;
    return Array.from({ length: width }, (_, x) => {
      const left = crop.left * width + x * crop.width;
      const right = left + crop.width;
      /** @type {Map<string, number>} */
      const weights = new Map();
      let filled = 0;
      for (let sy = Math.floor(top / height); sy < Math.ceil(bottom / height); sy++) {
        const yOverlap = Math.min(bottom, (sy + 1) * height) - Math.max(top, sy * height);
        for (let sx = Math.floor(left / width); sx < Math.ceil(right / width); sx++) {
          const symbol = rows[sy][sx];
          if (symbol === ".") continue;
          const xOverlap = Math.min(right, (sx + 1) * width) - Math.max(left, sx * width);
          const area = xOverlap * yOverlap;
          weights.set(symbol, (weights.get(symbol) ?? 0) + area);
          filled += area;
        }
      }
      if (filled * 3 < crop.width * bandHeight) return ".";
      let best = ".", weight = 0;
      for (const [symbol, area] of weights) {
        if (area > weight || (area === weight && best === OUTLINE)) {
          best = symbol;
          weight = area;
        }
      }
      return best;
    }).join("");
  }));
}

/** 縮小で途切れた輪郭を上下左右の 1 ドットだけ補う。 @param {readonly string[]} rows */
function outlinePixels(rows) {
  return rows.map((row, y) => [...row].map((symbol, x) => {
    if (symbol !== ".") return x === 0 || x === row.length - 1 || y === 0 || y === rows.length - 1 ? OUTLINE : symbol;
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
 * @param {import("../../src/data/hero-look.js").HeroLook} look
 * @param {import("../../src/data/sprites/index.js").HeroView} view
 * @param {import("../../src/data/sprites/index.js").HeroPose} pose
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
  const torsoCrop = amber ? AMBER_TORSO_CROP : DEFAULT_CROP;
  /** @param {import("@kit/pixel").Anchor} position */
  const resizeAnchor = position => ({
    ...position,
    x: Math.floor((position.x - torsoCrop.left) * HERO_BOARD_SIZE.width / torsoCrop.width),
    y: HEAD_HEIGHT + Math.floor((position.y - TORSO_START) * TORSO_HEIGHT / (TORSO_END - TORSO_START)),
  });
  const rows = [...HERO_HEADS[look][view], ...reducePixels(source, torsoCrop)];
  if (!amber) {
    const left = view === "up" || view === "upSide" ? 4 : 1;
    SILVER_HAIR_TAIL[view].forEach((tail, y) => {
      const row = rows[HEAD_HEIGHT + y];
      const hair = [...tail].map((symbol, x) => symbol === "." ? row[left + x] : symbol);
      rows[HEAD_HEIGHT + y] = row.slice(0, left) + hair.join("") + row.slice(left + tail.length);
    });
  }
  return {
    rows: outlinePixels(rows),
    palette: BOARD_PALETTES[look],
    anchors: { hand: resizeAnchor(frame.anchors.hand), body: resizeAnchor(frame.anchors.body) },
  };
}
