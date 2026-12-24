// クリックでの自動移動（GD 17.2）: 次の 1 歩の向きと、止まる理由。1 歩ずつ普通の move として進める（ui がくり返す）。
import { currentChoice } from "./choices.js";
import { canRest } from "./rest.js";
import { DIRECTIONS, delta, inBounds, step, toIndex } from "@kit/grid";
import { findPath } from "@kit/pathfinding";
import { TILE } from "../data/dungeon.js";
import { canReach, contact, covers, distance, inCells } from "./body.js";
import { cornerFoe } from "./command.js";
import { canStep, isWalkable, tileAt } from "./map.js";
import { partyView } from "./vision.js";
import { bagTotal } from "./bag.js";
import { itemAt } from "./items.js";

/** @typedef {import("./reduce.js").GameState} GameState */
/** @typedef {import("@kit/grid").Point} Point */
/** @typedef {import("@kit/grid").Dir} Dir */
/**
 * 自動移動の行き先。target はモンスターに近づくときのその id（行き先はそのモンスターの今の場所。隣に着いたら止まる）
 * @typedef {{ goal: Point, target: number | null }} Walk
 */
/** @typedef {"unknown" | "wall" | "corner" | "cornerFoe" | "foe" | "unreachable"} WalkBlock 押しても動けない理由 */
/** @typedef {"arrived" | "enemy" | "item" | "stairs" | "waypoint" | "damage" | "blocked" | "prompt"} WalkStop 止まる理由 */

/**
 * 行き先の今の座標（モンスターに近づくときはその場所。いなくなっていれば null）。
 * @param {GameState} state
 * @param {Walk} walk
 * @returns {Point | null}
 */
export function walkGoal(state, walk) {
  if (walk.target === null) return walk.goal;
  const m = state.monsters.find((x) => x.id === walk.target);
  return m ? contact(state.player, m).to : null;
}

/**
 * 次の 1 歩の向き。見たことのあるマスだけを通り、見えているモンスターのいるマスは避ける（仲間とは入れ替わるので通れる）。
 * 歩数が同じなら、まっすぐな道を選ぶ。見えていないモンスターは避けない（回り道で居場所がわかってしまうため。GD 125 章）。
 * 着いている・道がない・モンスターに手が届く所に着いたときは null（壁の角をはさんだ斜めなら、回り込む）。
 * @param {GameState} state
 * @param {Walk} walk
 * @returns {Dir | null}
 */
export function walkStep(state, walk) {
  const goal = walkGoal(state, walk);
  const p = state.player;
  if (!goal || (goal.x === p.x && goal.y === p.y)) return null;
  const target = state.monsters.find((m) => m.id === walk.target);
  if (target && canReach(state.map, p, target)) return null;
  const { map } = state;
  const known = new Set(visibleEnemies(state));
  const avoid = state.monsters.filter((m) => known.has(m.id) || distance(p, m) <= 1);
  const path = findPath(p, goal, {
    straight: true,
    canPass: (from, to) => canStep(map, from, to) && state.seen[toIndex(to, map.width)] === 1
      && ((to.x === goal.x && to.y === goal.y) || !avoid.some((m) => covers(m, to))),
  });
  const next = path?.[0];
  if (!next || state.monsters.some((m) => covers(m, next))) return null;
  return DIRECTIONS.find((d) => { const v = delta(d); return p.x + v.x === next.x && p.y + v.y === next.y; }) ?? null;
}

/**
 * 1 歩進んだあと、止まるか。止まるならその理由、続けるなら null。
 * 確認が出た・ダメージを受けた・進めなかった・階段に着いた・加護の残った道しるべに乗った・アイテムに乗った・新しく敵が見えた（近づいている相手は除く）・着いた、の順に調べる。
 * @param {GameState} prev 1 歩の前
 * @param {GameState} next 1 歩の後
 * @param {Walk} walk
 * @returns {WalkStop | null}
 */
export function walkStop(prev, next, walk) {
  if (next.status !== "playing" || currentChoice(next)) return "prompt";
  if (next.player.hp < prev.player.hp) return "damage";
  if (next.events.some((e) => e.kind === "danger")) return "enemy"; // ぬし専用モンスターの住みかが近い（GD 91 章）
  const p = next.player;
  if (p.x === prev.player.x && p.y === prev.player.y) return "blocked";
  if (tileAt(next.map, p) === TILE.stairs) return "stairs";
  if (canRest(next)) return "waypoint";
  if (bagTotal(next) > bagTotal(prev) || itemAt(next, p) !== null) return "item";
  const before = new Set(visibleEnemies(prev));
  if (visibleEnemies(next).some((id) => id !== walk.target && !before.has(id))) return "enemy";
  return walkStep(next, walk) === null ? "arrived" : null;
}

/**
 * プレイヤーから見えているモンスターの id。
 * @param {GameState} state
 * @returns {number[]}
 */
export function visibleEnemies(state) {
  const seen = new Set(partyView(state));
  return state.monsters.filter((m) => !m.disguised && inCells(seen, m, state.map.width)).map((m) => m.id);
}

/**
 * 盤面のマスへ自動移動を始められない理由。歩き出せるなら null。
 * @param {GameState} state
 * @param {Point} cell
 * @returns {WalkBlock | null}
 */
export function walkBlock(state, cell) {
  const { map, player } = state;
  if (!inBounds(cell, map.width, map.height) || state.seen[toIndex(cell, map.width)] !== 1) return "unknown";
  if (!isWalkable(map, cell)) return "wall";
  if ((cell.x === player.x && cell.y === player.y) || walkStep(state, { goal: cell, target: null }) !== null) return null;
  const free = findPath(player, cell, { canPass: (from, to) => canStep(map, from, to) && state.seen[toIndex(to, map.width)] === 1 });
  return free ? "foe" : "unreachable";
}

/**
 * 壁の角をはさんだ斜め隣の、見つけてある歩けるマスへ、2 歩で回り込めるか（GD 17.2）。clear なら walkStep が 2 歩の道を返す。
 * foe は見えている敵がふさいでいるとき。隠れた敵がふさいでいるときは、居場所を知らせないよう corner にする。
 * @param {GameState} state
 * @param {Point} cell
 * @returns {"clear" | "corner" | "foe" | null} 角をはさんだ斜め隣でなければ null
 */
export function cornerWalk(state, cell) {
  const { map, player: p } = state;
  const known = (/** @type {Point} */ c) => isWalkable(map, c) && state.seen[toIndex(c, map.width)] === 1;
  if (!inBounds(cell, map.width, map.height) || Math.abs(cell.x - p.x) !== 1 || Math.abs(cell.y - p.y) !== 1) return null;
  if (!known(cell) || canStep(map, p, cell)) return null;
  const side = [{ x: cell.x, y: p.y }, { x: p.x, y: cell.y }].find(known);
  if (!side) return "corner";
  const foes = state.monsters.filter((m) => covers(m, side) || covers(m, cell));
  if (foes.length === 0) return "clear";
  const seen = visibleEnemies(state);
  return foes.some((m) => seen.includes(m.id)) ? "foe" : "corner";
}

/**
 * dir へ 1 歩動けない理由のうち、見ただけでは分からないもの（壁の角）。ほかは null。
 * @param {GameState} state
 * @param {Dir} dir
 * @returns {"corner" | "cornerFoe" | null}
 */
export function stepBlock(state, dir) {
  const to = step(state.player, dir);
  if (!isWalkable(state.map, to) || canStep(state.map, state.player, to)) return null;
  return cornerFoe(state, dir) ? "cornerFoe" : "corner";
}
