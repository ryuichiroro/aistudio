// 表示の文字・色・日本語の文言。ui はここから読む。
import { TILE } from "./dungeon.js";

/** マスの表示（文字と色） @type {Readonly<Record<number, { glyph: string, color: string }>>} */
export const TILE_VIEW = Object.freeze({
  [TILE.wall]: Object.freeze({ glyph: "#", color: "#5b6170" }),
  [TILE.floor]: Object.freeze({ glyph: "·", color: "#3a3f4b" }),
});

/** プレイヤーの表示 */
export const PLAYER_VIEW = Object.freeze({ glyph: "@", color: "#ffd75e" });

/** 画面全体の色 */
export const THEME = Object.freeze({ background: "#12141a", text: "#c9ccd6", muted: "#7a7f8c" });

/** 画面の文言 */
export const TEXT = Object.freeze({
  /** @param {{ floor: number, turn: number, seed: number }} s */
  status: (s) => `${s.floor}F　ターン ${s.turn}　シード ${s.seed}`,
  help: "移動: 矢印 / テンキー / WASD+QEZC（斜めは QEZC・テンキー 7913）　足踏み: スペース",
});
