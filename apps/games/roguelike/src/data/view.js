// 表示の色・大きさ・日本語の文言。ui はここから読む（絵は data/sprites）。色は @kit/styles のトークンだけを使う。
import { COLOR, FONT, RADIUS } from "@kit/styles";

/** 見たことがないマスの色 */
export const UNKNOWN_COLOR = COLOR.void;

/**
 * 盤面の表示: 短い辺に少なくとも minCells マス見える最大の整数倍で描く（デバイスピクセル単位なのでぼけない）。
 * 1 マスは CSS で maxCellPx を超えない。盤面はプレイヤー中心にスクロールし、マップが小さければ中央に置く
 */
export const BOARD_VIEW = Object.freeze({ minCells: 11, maxCellPx: 64 });

/**
 * 画面の並べ方: 横幅が高さの wideRatio 倍以上なら盤面の右に情報パネル（幅 sideWidth px、ただし画面幅の sideMaxRatio まで）、
 * それ以外は盤面の下に並べる。縦並びでは盤面に高さの minBoardRatio 以上を残し、はみ出す情報パネルはスクロールする。
 * 持ち物のマスの最小幅 slotMinWidth（px、列数はここから決まる）とマスに出す絵の拡大率 iconScale、すき間 gap と文字の大きさ fontSize（px）
 */
export const LAYOUT = Object.freeze({ wideRatio: 1.1, sideWidth: 320, sideMaxRatio: 0.42, minBoardRatio: 0.45, slotMinWidth: 128, iconScale: 2, gap: 6, fontSize: 14 });

/** 画面全体の色 */
export const THEME = Object.freeze({
  background: COLOR.background, text: COLOR.text, muted: COLOR.muted, danger: COLOR.danger, accent: COLOR.accent, overlay: COLOR.overlay,
  panel: COLOR.surface, border: COLOR.border, font: FONT.mono, radius: RADIUS.small, buttonRadius: RADIUS.large,
});

/** HP がこの割合以下なら危険色 */
export const HP_DANGER_RATIO = 0.3;

/** ログの表示行数 */
export const LOG_LINES = 4;

/** 盤面で仲間に付ける印（マスの左上の四角）の色と、1 倍のときの大きさ（ドット） */
export const ALLY_MARK = Object.freeze({ color: COLOR.success, size: 3 });

/** タッチ操作: 画面幅がこれ未満か指で操作する端末ならパッドとボタンを出す（px）、パッドのボタンの大きさ、画面ボタンの幅、すき間（px）、スワイプ直後のクリックを無視する時間（ミリ秒） */
export const TOUCH = Object.freeze({ breakpoint: 640, buttonSize: 48, buttonWidth: 76, gap: 4, swipeClickGuardMs: 400 });

/** モンスターのメニューの幅（px）。画面の右端からはみ出さないように開く位置を寄せる */
export const MENU_WIDTH = 160;

/** 満腹度がこの値以下なら危険色 */
export const SATIETY_DANGER = 20;

/** 持ち物の番号キーの表示（KEY_BINDINGS の slot と同じ並び） */
export const SLOT_LABELS = Object.freeze(["1", "2", "3", "4", "5", "6", "7", "8", "9", "0", "-", "="]);

/** 画面の文言 */
export const TEXT = Object.freeze({
  /** @param {{ floor: number, level: number, hp: number, maxHp: number, satiety: number, exp: number, nextExp: number | null, turn: number }} s */
  status: (s) => `${s.floor}F　Lv ${s.level}　HP ${s.hp}/${s.maxHp}　満腹度 ${s.satiety}　EXP ${s.exp}/${s.nextExp ?? "—"}　ターン ${s.turn}`,
  help: [
    "移動・攻撃: 矢印 / テンキー / WASD",
    "斜め: QEZC / テンキー 7913　足踏み: スペース",
    "階段を降りる: 階段の上で Enter",
    "持ち物: I（番号キーかクリックで使う。乗せると説明）",
    "仲間一覧: P　モンスターをクリック: 攻撃・調べる",
    "仲間の申し出: Enter で加える / Esc で断る",
    "仲間のいるマスへ動くと入れ替わる",
  ].join("\n"),
  /** @param {number} count @param {number} max */
  inventoryTitle: (count, max) => `持ち物 ${count}/${max}（I）`,
  inventoryEmpty: "何も持っていない",
  /** @param {string} key @param {string} name */
  inventoryItem: (key, name) => `${key} ${name}`,
  /** @param {string} name @param {string} description */
  itemTooltip: (name, description) => `${name}\n${description}`,
  /** @param {{ name: string, hp: number, maxHp: number }[]} allies */
  allyBar: (allies) => (allies.length === 0 ? "" : `仲間: ${allies.map((a) => `${a.name} ${a.hp}/${a.maxHp}`).join("　")}`),
  /** @param {number} count @param {number} max */
  alliesTitle: (count, max) => `仲間 ${count}/${max}（P、選ぶと詳細）`,
  alliesEmpty: "仲間はいない",
  /** @param {{ name: string, level: number, hp: number, maxHp: number, rank: string }} a */
  allyRow: (a) => `${a.name}  Lv ${a.level}  HP ${a.hp}/${a.maxHp}  ランク ${a.rank}`,
  /** @param {Record<"hp" | "atk" | "def" | "spd", number>} s @param {Record<"hp" | "atk" | "def" | "spd", number>} iv @param {number} total */
  allyDetail: (s, iv, total) => [
    `能力  HP ${s.hp} / 攻 ${s.atk} / 防 ${s.def} / 速 ${s.spd}`,
    `個体値 HP ${iv.hp} / 攻 ${iv.atk} / 防 ${iv.def} / 速 ${iv.spd}（合計 ${total}）`,
  ],
  /** @param {string} name */
  offerTitle: (name) => `${name}が仲間に加わりたそうだ`,
  offerAccept: "加える（Enter）",
  offerDecline: "断る（Esc）",
  menuAttack: "攻撃",
  menuAttackFar: "隣にいないので攻撃できない",
  menuExamine: "調べる",
  /** @param {{ name: string, level: number, rank: string, shiny: boolean }} e */
  examine: (e) => [`${e.name}`, `Lv ${e.level}`, `ランク ${e.rank}`, e.shiny ? "色違い" : "通常の色"],
  gameOverTitle: "ゲームオーバー",
  clearTitle: "ダンジョン踏破！",
  /** @param {{ floor: number, level: number, turn: number, kills: number, recruits: number, score: number, seed: number }} s */
  endStats: (s) => [`到達階 ${s.floor}F`, `Lv ${s.level}`, `ターン ${s.turn}`, `倒した数 ${s.kills}`, `仲間にした数 ${s.recruits}`, `スコア ${s.score}`, `シード ${s.seed}`],
  endHint: "Enter / タップでタイトルへ",
  gameTitle: "ローグライク",
  gameSubtitle: "5 階の主を倒せ。倒したモンスターが仲間になることも",
  titleHint: "Enter / タップで開始",
  highScoresTitle: "ハイスコア",
  noHighScores: "まだ記録がない",
  /** @param {number} rank 0 始まり @param {{ score: number, floor: number, level: number, cleared: boolean }} e */
  highScoreRow: (rank, e) => `${rank + 1}. ${String(e.score).padStart(5)}  ${e.floor}F Lv${e.level}${e.cleared ? " 踏破" : ""}`,
  /** @param {number} rank 0 始まり */
  newRecord: (rank) => `ハイスコア ${rank + 1} 位！`,
});

/** 開発用ページ（sprites.html）の拡大率と文言 */
export const SPRITE_SHEET = Object.freeze({
  scale: 4,
  title: "絵の一覧（開発用）",
  tiles: "タイル",
  lit: "見えている",
  seen: "見たことがある",
  player: "プレイヤー",
  items: "アイテム",
  monsters: "モンスター",
  normal: "通常",
  shiny: "色違い",
  /** @param {number} n */
  frame: (n) => `${n} コマ目`,
  animated: "アニメ",
});
