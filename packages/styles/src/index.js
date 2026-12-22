// 見た目のトークン（色・フォント・角丸）。暗い背景の画面向け。何の画面かは知らない。

/**
 * 色のトークン（CSS の色）。役割の名前で引く。
 * - background: 画面の背景 / surface: パネル・ボタン / border: 枠線
 * - text: 本文 / muted: 補足（読む文字。background と surface の上で 4.5:1 以上） / disabled: 使用不可の文字 / decor: 飾りの灰色（文字には使わない）
 * - accent: 強調 / danger: 危険 / success: 良い状態・味方 / rare: 珍しいもの
 * - hot: 熱いもの / cold: 冷たいもの・水 / earth: 土・石 / blood: 血
 * - overlay: 画面に重ねる半透明の幕 / void: 何もない所（真っ黒）
 */
export const COLOR = Object.freeze({
  background: "#12141a",
  surface: "#1e2230",
  border: "#3a4054",
  text: "#c9ccd6",
  white: "#fff9ea",
  muted: "#8b90a0",
  disabled: "#7a7f8c",
  decor: "#7a7f8c",
  accent: "#ffd36b",
  danger: "#ff6b6b",
  success: "#5dff9a",
  rare: "#c79bff",
  hot: "#ff8f3c",
  cold: "#7cc8ff",
  earth: "#b58a5c",
  blood: "#c8202f",
  overlay: "rgba(10, 11, 15, 0.88)",
  void: "#000000",
});

/** フォントのトークン（CSS の font-family） */
export const FONT = Object.freeze({
  mono: "ui-monospace, Consolas, 'Courier New', monospace",
});

/** 角丸のトークン（px） */
export const RADIUS = Object.freeze({ small: 4, large: 6 });
