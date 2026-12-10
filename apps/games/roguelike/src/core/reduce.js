// ゲームの状態遷移。純粋関数: 入力 state を変えず、同じ state と action からは同じ結果を返す。
import { createRng } from "@kit/rng";
import { isDir, step } from "@kit/grid";
import { generateDungeon, randomPointInRoom } from "./dungeon.js";
import { canMove } from "./map.js";

/** @typedef {import("@kit/grid").Point} Point */
/** @typedef {import("@kit/grid").Dir} Dir */

/**
 * JSON にできるゲーム状態。
 * @typedef {object} GameState
 * @property {number} seed 冒険のシード
 * @property {number} rngState 乱数の状態（@kit/rng）
 * @property {number} floor 階
 * @property {number} turn 経過ターン
 * @property {import("./dungeon.js").DungeonMap} map
 * @property {Point} player
 */

/** @typedef {{ type: "move", dir: Dir } | { type: "wait" }} Action */

/**
 * 新しい冒険を始める。
 * @param {number} seed
 * @returns {GameState}
 */
export function createGame(seed) {
  const rng = createRng(seed);
  const map = generateDungeon(rng);
  const player = randomPointInRoom(rng, rng.pick(map.rooms));
  return { seed: seed >>> 0, rngState: rng.getState(), floor: 1, turn: 0, map, player };
}

/**
 * action を適用した次の状態。進めない移動や不明な action は同じ state をそのまま返す（ターンを消費しない）。
 * @param {GameState} state
 * @param {Action} action
 * @returns {GameState}
 */
export function reduce(state, action) {
  switch (action.type) {
    case "move": {
      if (!isDir(action.dir) || !canMove(state.map, state.player, action.dir)) return state;
      return { ...state, player: step(state.player, action.dir), turn: state.turn + 1 };
    }
    case "wait":
      return { ...state, turn: state.turn + 1 };
    default:
      return state;
  }
}
