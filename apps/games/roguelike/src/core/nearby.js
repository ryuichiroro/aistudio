// 近くのマスを歩いて近い順にたどる（GD 43・229 章）。置き場所を探す処理で共有する。
import { DIRECTIONS, step } from "@kit/grid";
import { canMove } from "./map.js";

/** @typedef {import("@kit/grid").Point} Point */

/**
 * origin から歩いて近い順に、通れるマスを 1 つずつ返す（origin は含まない）。壁の向こうへは行かず、壁の角を挟む斜めも通らない。駒は見ない。
 * @param {import("./dungeon.js").DungeonMap} map
 * @param {Point} origin
 * @param {number} [reach] 歩数の上限（省けば階全体）
 * @returns {Generator<Point, void, void>}
 */
export function* cellsByWalk(map, origin, reach = Infinity) {
  const seen = new Set([`${origin.x},${origin.y}`]);
  const queue = [{ at: { x: origin.x, y: origin.y }, steps: 0 }];
  for (const { at, steps } of queue) {
    if (steps >= reach) return;
    for (const dir of DIRECTIONS) {
      const p = step(at, dir);
      const key = `${p.x},${p.y}`;
      if (seen.has(key) || !canMove(map, at, dir)) continue;
      seen.add(key);
      queue.push({ at: p, steps: steps + 1 });
      yield p;
    }
  }
}
