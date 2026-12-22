// 開発用ページ（sprites.html）だけで使う表示の設定。ゲーム本体では読み込まない。
/** 開発用ページ（sprites.html）の拡大率と文言 */
export const SPRITE_SHEET = Object.freeze({
  scale: 4,
  title: "絵の一覧（開発用）",
  tiles: "タイル",
  bossRoom: "ボス部屋",
  /** @param {string} name @param {readonly number[]} f 出てくる階 */ theme: (name, f) => `景色: ${name}（${f[0]}〜${f[1]}F）`, sample: "並べた例", blockTag: "（通れない）",
  lit: "見えている",
  seen: "見たことがある",
  player: "プレイヤー",
  items: "アイテム",
  monsters: "モンスター",
  /** @param {string} name */
  lineage: (name) => `［${name}］`,
  nushi: "ぬし",
  normal: "通常",
  shiny: "色違い",
  /** @param {number} n */
  frame: (n) => `${n} コマ目`,
  animated: "アニメ",
  /** コマの名前（ポーズ → 何コマ目） */
  poseName: (/** @type {string} */ pose, /** @type {number} */ n) => `${({ idle: "待機", walk: "歩き", attack: "攻撃", down: "やられ" })[pose] ?? pose} ${n}`,
  /** 8 方向の名前 */
  dirNames: Object.freeze({ s: "下", sw: "左下", w: "左", nw: "左上", n: "上", ne: "右上", e: "右", se: "右下" }),
  heroGear: "主人公 × 武器（向き × コマ）",
  heroCombos: "主人公 × 武器（全部の向きとコマを順に）",
  bare: "装備なし",
});
