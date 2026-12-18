// 自動プレイが、予告されたマス（ボスの攻撃・大波・満ち潮）をよける判断（bot.js から呼ぶ）。
import { DIRECTIONS, delta } from "@kit/grid";
import { distanceField } from "@kit/pathfinding";
import { canStep } from "../src/core/map.js";
import { speciesById } from "../src/data/monsters.js";
import { isOccupied } from "../src/core/units.js";

/** @typedef {import("../src/core/reduce.js").GameState} GameState */
/** @typedef {import("../src/core/actions.js").Action} Action */
/** @typedef {import("@kit/grid").Point} Point */

/**
 * 予告したマスに立っていたら予告の外へ向かう。打つターンの分かる予告（GD 167 章）は何歩でも歩き、ほかは隣だけを見る。よけなくてよければ null。
 * @param {GameState} s
 * @returns {Action | null}
 */
export function dodgeOmen(s) {
  const inOmen = (/** @type {Point} */ q) => s.monsters.some((m) => m.omen?.cells.some((c) => c.x === q.x && c.y === q.y));
  if (!inOmen(s.player)) return null;
  const free = (/** @type {Point} */ from, /** @type {Point} */ to) => canStep(s.map, from, to) && !isOccupied(s, to);
  const around = DIRECTIONS.map((dir) => { const v = delta(dir); return { dir, q: { x: s.player.x + v.x, y: s.player.y + v.y } }; }).filter(({ q }) => free(s.player, q));
  const near = around.find(({ q }) => !inOmen(q));
  if (near) return { type: "move", dir: near.dir };
  if (!s.monsters.some((m) => m.omen?.at !== undefined)) return null;
  const { width, height } = s.map;
  const far = (/** @type {Point} */ from) => {
    const field = distanceField(from, { width, height, canPass: free, limit: 6 });
    return field.reduce((best, d, i) => (d >= 0 && d < best && !inOmen({ x: i % width, y: Math.floor(i / width) }) ? d : best), 99);
  };
  const best = around.map((a) => ({ ...a, d: far(a.q) })).sort((a, b) => a.d - b.d)[0];
  return best && best.d < 99 ? { type: "move", dir: best.dir } : null;
}

/**
 * 安全なマスにいて、その 1 歩で予告の中へ入ってしまうなら、その場で待つ（すぐ打たれる予告と、満ち潮の間だけ）。ほかは act のまま。
 * @param {GameState} s
 * @param {Action} act
 * @returns {Action}
 */
export function keepOff(s, act) {
  if (act.type !== "move") return act;
  const v = delta(act.dir);
  const to = { x: s.player.x + v.x, y: s.player.y + v.y };
  const risky = s.monsters.some((m) => m.omen?.at !== undefined && m.omen.at >= s.turn && ((m.locked && speciesById(m.species).boss) || m.omen.at - s.turn <= 1) && m.omen.cells.some((c) => c.x === to.x && c.y === to.y));
  return risky ? { type: "wait" } : act;
}
