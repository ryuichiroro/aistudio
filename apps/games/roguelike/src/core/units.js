// 盤面の駒（プレイヤー・仲間・敵）の位置の問い合わせ。state を変えない。

/** @typedef {import("./reduce.js").GameState} GameState */
/** @typedef {import("@kit/grid").Point} Point */

/**
 * p にいる敵の添字。いなければ −1。
 * @param {GameState} state
 * @param {Point} p
 * @returns {number}
 */
export function monsterIndexAt(state, p) {
  return state.monsters.findIndex((m) => m.x === p.x && m.y === p.y);
}

/**
 * p にいる仲間の添字。いなければ −1。
 * @param {GameState} state
 * @param {Point} p
 * @returns {number}
 */
export function allyIndexAt(state, p) {
  return state.allies.findIndex((a) => a.x === p.x && a.y === p.y);
}

/**
 * p にプレイヤー・仲間・敵のだれかがいるか。
 * @param {GameState} state
 * @param {Point} p
 * @returns {boolean}
 */
export function isOccupied(state, p) {
  return (state.player.x === p.x && state.player.y === p.y) || monsterIndexAt(state, p) >= 0 || allyIndexAt(state, p) >= 0;
}

/**
 * 階段が封印されているか（中ボスが生きている間）。
 * @param {GameState} state
 * @returns {boolean}
 */
export function stairsSealed(state) {
  return state.monsters.some((m) => m.home !== null);
}
