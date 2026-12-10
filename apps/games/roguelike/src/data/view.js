// 表示の文字・色・日本語の文言。ui はここから読む。
import { TILE } from "./dungeon.js";

/** マスの表示（文字、見えているときの色、見たことがあるだけのときの色） @type {Readonly<Record<number, { glyph: string, color: string, seenColor: string }>>} */
export const TILE_VIEW = Object.freeze({
  [TILE.wall]: Object.freeze({ glyph: "#", color: "#8a91a3", seenColor: "#3b4050" }),
  [TILE.floor]: Object.freeze({ glyph: "·", color: "#5d6474", seenColor: "#2a2e38" }),
});

/** 見たことがないマス */
export const UNKNOWN_VIEW = Object.freeze({ glyph: " ", color: "#000000" });

/** プレイヤーの表示 */
export const PLAYER_VIEW = Object.freeze({ glyph: "@", color: "#ffd75e" });

/** 画面全体の色 */
export const THEME = Object.freeze({
  background: "#12141a", text: "#c9ccd6", muted: "#7a7f8c", danger: "#ff6b6b", overlay: "rgba(10, 11, 15, 0.88)",
});

/** HP がこの割合以下なら危険色 */
export const HP_DANGER_RATIO = 0.3;

/** ログの表示行数 */
export const LOG_LINES = 4;

/** 画面の文言 */
export const TEXT = Object.freeze({
  /** @param {{ floor: number, level: number, hp: number, maxHp: number, turn: number }} s */
  status: (s) => `${s.floor}F　Lv ${s.level}　HP ${s.hp}/${s.maxHp}　ターン ${s.turn}`,
  help: "移動・攻撃: 矢印 / テンキー / WASD+QEZC（斜めは QEZC・テンキー 7913）　足踏み: スペース",
  gameOverTitle: "ゲームオーバー",
  /** @param {{ floor: number, level: number, turn: number, kills: number, seed: number }} s */
  gameOverStats: (s) => [`到達階 ${s.floor}F`, `Lv ${s.level}`, `ターン ${s.turn}`, `倒した数 ${s.kills}`, `シード ${s.seed}`],
  gameOverHint: "Enter で最初から",
});
