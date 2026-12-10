// 表示の色・大きさ・日本語の文言。ui はここから読む（絵は data/sprites）。

/** 見たことがないマスの色 */
export const UNKNOWN_COLOR = "#000000";

/** 盤面の拡大率（整数）の範囲と、幅を測るときに引く左右の余白（px）。画面幅に収まる最大の倍率を選ぶ */
export const BOARD_SCALE = Object.freeze({ min: 1, max: 4, margin: 32 });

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

/** 開発用ページ（sprites.html）の拡大率と文言 */
export const SPRITE_SHEET = Object.freeze({
  scale: 4,
  title: "絵の一覧（開発用）",
  tiles: "タイル",
  lit: "見えている",
  seen: "見たことがある",
  player: "プレイヤー",
  monsters: "モンスター",
  normal: "通常",
  shiny: "色違い",
  /** @param {number} n */
  frame: (n) => `${n} コマ目`,
  animated: "アニメ",
});
