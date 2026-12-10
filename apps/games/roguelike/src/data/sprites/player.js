// 主人公の絵（16×16）の組み立て。銀髪の旅剣士: 後ろで結んだ長い銀髪・紺のマント・赤い服。
// 描く向きは 5 種類（down 下・up 上・side 右・downSide 右下・upSide 右上）。左・左下・左上は左右反転（index.js の HERO_FACING）。
// 各向きのコマ: 待機 2・歩き 2・攻撃 1。anchors はコマごとの取り付け位置: hand = 武器を持つ手、body = 胸の左上。
// pose は付ける絵の向き（hand: 省略=前に構える / raise=横で振り上げ / down=下げて持つ / overhead=頭上に振り上げ、body: 省略=横 / front=正面 / back=背中）。
import { SIDE, DOWN_SIDE, UP_SIDE } from "./player-side.js";
import { DOWN, UP } from "./player-front.js";

/** @typedef {{ hand: import("@kit/pixel").Anchor, body: import("@kit/pixel").Anchor }} Anchors */

/**
 * 1 つの向きの絵: 5 コマ（待機 1・2、歩き 1・2、攻撃）と、同じ並びの取り付け位置。
 * @param {readonly (readonly string[])[]} f
 * @param {readonly Anchors[]} a
 */
const view = (f, a) => Object.freeze({
  poses: Object.freeze({ idle: Object.freeze([f[0], f[1]]), walk: Object.freeze([f[2], f[3]]), attack: Object.freeze([f[4]]) }),
  anchors: Object.freeze({ idle: Object.freeze([a[0], a[1]]), walk: Object.freeze([a[2], a[3]]), attack: Object.freeze([a[4]]) }),
});

/** @type {readonly Anchors[]} 横・斜め（体の形が同じ） */
const SIDE_ANCHORS = Object.freeze([
  { hand: { x: 12, y: 9 }, body: { x: 6, y: 8 } },
  { hand: { x: 12, y: 9 }, body: { x: 6, y: 9 } },
  { hand: { x: 12, y: 9 }, body: { x: 6, y: 8 } },
  { hand: { x: 12, y: 9 }, body: { x: 6, y: 9 } },
  { hand: { x: 14, y: 8, pose: "raise" }, body: { x: 7, y: 8 } },
]);

export const PLAYER_SPRITE = Object.freeze({
  palette: Object.freeze({ ".": null, k: "#0d0d14", h: "#dfe6f0", H: "#9aa6bc", s: "#f2c79a", S: "#c9925f", e: "#0d0d14", c: "#3b4fa8", C: "#232f6e", t: "#c8463c", T: "#8a2c28", b: "#e0b04a", p: "#3a3550", o: "#4a3326" }),
  views: Object.freeze({
    down: view(DOWN, [
      { hand: { x: 4, y: 11, pose: "down" }, body: { x: 5, y: 9, pose: "front" } },
      { hand: { x: 4, y: 12, pose: "down" }, body: { x: 5, y: 10, pose: "front" } },
      { hand: { x: 4, y: 11, pose: "down" }, body: { x: 5, y: 9, pose: "front" } },
      { hand: { x: 4, y: 11, pose: "down" }, body: { x: 5, y: 9, pose: "front" } },
      { hand: { x: 2, y: 7, pose: "overhead" }, body: { x: 5, y: 9, pose: "front" } },
    ]),
    up: view(UP, [
      { hand: { x: 11, y: 11, pose: "down" }, body: { x: 5, y: 9, pose: "back" } },
      { hand: { x: 11, y: 12, pose: "down" }, body: { x: 5, y: 10, pose: "back" } },
      { hand: { x: 11, y: 11, pose: "down" }, body: { x: 5, y: 9, pose: "back" } },
      { hand: { x: 11, y: 11, pose: "down" }, body: { x: 5, y: 9, pose: "back" } },
      { hand: { x: 13, y: 7, pose: "overhead" }, body: { x: 5, y: 9, pose: "back" } },
    ]),
    side: view(SIDE, SIDE_ANCHORS),
    downSide: view(DOWN_SIDE, SIDE_ANCHORS),
    upSide: view(UP_SIDE, SIDE_ANCHORS),
  }),
});
