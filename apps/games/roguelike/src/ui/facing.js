// 主人公の向き（GD 20 章）。見た目だけの情報なので state には持たず、ui の view が持つ。DOM を使わない。
// 移動した方向・攻撃した方向・クリックした方向・向きを選んだスキルの方向を向く。足踏みやアイテムの使用（投げるのを含む）では変えない。
import { isDir } from "@kit/grid";
import { attackDir } from "../core/command.js";

/** @typedef {import("@kit/grid").Dir} Dir */
/** @typedef {import("../core/reduce.js").GameState} GameState */
/** @typedef {import("../core/reduce.js").Action} Action */

/**
 * action を渡す直前の向きの更新。move はその方向（壁で進めなくても向きは変える）、attack は相手の方向（dir ならその向き）。
 * 冒険中でないとき・眠っているとき・確認（仲間の申し出・階段・スキルの習得）に答えている間は変えない。
 * @param {Dir} facing 今の向き
 * @param {Action} action
 * @param {GameState} state action を渡す前の state
 * @returns {Dir}
 */
export function facingAfter(facing, action, state) {
  if (state.status !== "playing" || state.offer || state.allyPick || state.skillOffer || state.artChoice || state.levelChoice || state.player.ail.sleep > 0) return facing;
  if (action.type === "move") return isDir(action.dir) ? action.dir : facing;
  if (action.type === "attack" && "dir" in action) return action.dir;
  if (action.type === "attack") return attackDir(state, action.id) ?? facing;
  if (action.type === "skill" || action.type === "art") return isDir(action.dir) ? action.dir : facing;
  return facing;
}

/**
 * クリックしたマスの方向を向く（8 方向。同じマスなら今の向きのまま）。
 * @param {Dir} facing
 * @param {{ x: number, y: number }} from 主人公の位置
 * @param {{ x: number, y: number }} to クリックしたマス
 * @returns {Dir}
 */
export function faceToward(facing, from, to) {
  const dx = Math.sign(to.x - from.x);
  const dy = Math.sign(to.y - from.y);
  if (dx === 0 && dy === 0) return facing;
  return /** @type {Dir} */ (`${dy < 0 ? "n" : dy > 0 ? "s" : ""}${dx > 0 ? "e" : dx < 0 ? "w" : ""}`);
}
