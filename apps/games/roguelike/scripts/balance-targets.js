// バランスの目標値（案）。ここを直して npm run balance を実行すると、docs/BALANCE.md の「目標と現状」が作り直される。
// [下限, 上限]。慎重に進む自動プレイ（bot.js の careful）の値と比べる。
/** @typedef {readonly [number, number]} Range */

export const TARGETS = Object.freeze({
  /** クリア率（%）。10〜25% に収める */
  clear: Object.freeze([10, 25]),
  /** その階に着いた回のうち、その階で倒れた割合（%）。どの階もこの幅に入れば、急に難しくなる階がない */
  floorDeath: Object.freeze([18, 36]),
  /** 1 階だけの幅。初めての人が最初の階で終わりにくいように低めにする（2026-12-23、BAL1） */
  firstFloorDeath: Object.freeze([12, 20]),
  /** 次の階との倒れる割合の差（ポイント）の上限 */
  floorStep: Object.freeze([0, 8]),
  /** クリアした冒険のターン数（P63 の平均 3416 を基準に、2026-12-19 に 1200〜1800 から見直した） */
  turns: Object.freeze([2900, 3900]),
  /** 階に着いたときの主人公の Lv（1〜5 階） */
  level: Object.freeze([[1, 1], [5, 7], [9, 11], [13, 16], [19, 21]]),
  /** 5 階まで着いた冒険 1 回の仲間の申し出。仲間が増えるのが醍醐味なので多めにする（P63 の平均 26.0 を基準に、2026-12-19 に 10〜16 から見直した） */
  offers: Object.freeze([20, 32]),
  /** 色違いに会う冒険の割合（%）。数回に 1 回 */
  shiny: Object.freeze([20, 40]),
  /** 使った数 ÷ 拾った数（%） */
  healUse: Object.freeze([70, 90]),
  foodUse: Object.freeze([60, 85]),
  /** クリアした冒険のうち、満腹度が 20 以下になったことがある割合（%） */
  hungry: Object.freeze([20, 50]),
  /** 中ボス・大ボスに勝つ割合（%） */
  mid: Object.freeze([75, 92]),
  boss: Object.freeze([65, 85]),
});
