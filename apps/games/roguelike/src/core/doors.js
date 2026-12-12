// 大物と部屋の入口（GD 33・51・53 章）: 通路に入れない 4 マスの敵が入口に居座ると通れなくなるので、主人公が部屋の外にいる間は入口から離れる。
import { cellsOf, distance, sizeOf } from "./body.js";
import { doorways } from "./midboss-place.js";
import { canStand } from "./units.js";
import { roomAt } from "./vision.js";

/** @typedef {import("./reduce.js").GameState} GameState */
/** @typedef {import("./monster.js").Monster} Monster */
/** @typedef {import("./dungeon.js").Room} Room */
/** @typedef {import("@kit/grid").Point} Point */
/** @typedef {(draft: GameState, unit: Monster, goal: Point) => boolean} StepToward ai.js の stepToward */

/**
 * m の体を置いても room のどの入口もふさがないか調べる関数（入口のマスと、そこから入る先をあける）。
 * @param {GameState} draft
 * @param {Monster} m
 * @param {Room} room
 * @returns {(p: Point) => boolean} p は左上のマス
 */
function clearOf(draft, m, room) {
  const doors = doorways(draft.map, room);
  return (p) => doors.every((d) => distance(d, { x: p.x, y: p.y, size: m.size }) > 1);
}

/**
 * m が room の入口をふさいでいれば、あいた所へ 1 歩どく。
 * @param {GameState} draft
 * @param {Monster} m 書き換える（x, y）
 * @param {Room} room
 * @param {StepToward} stepToward
 * @returns {"clear" | "moved" | "stuck"} もうふさいでいない / どいた / どけない
 */
export function leaveDoor(draft, m, room, stepToward) {
  const clear = clearOf(draft, m, room);
  if (clear(m)) return "clear";
  /** @type {Point[]} */
  const spots = [];
  for (let y = room.y; y <= room.y + room.h - sizeOf(m); y++) for (let x = room.x; x <= room.x + room.w - sizeOf(m); x++) if (clear({ x, y }) && canStand(draft, m, { x, y })) spots.push({ x, y });
  const at = { x: m.x, y: m.y };
  const goal = spots.sort((a, b) => distance(a, at) - distance(b, at))[0];
  return goal !== undefined && stepToward(draft, m, goal) ? "moved" : "stuck";
}

/**
 * 主人公が m と同じ部屋にいない間、m があけておく部屋。同じ部屋にいる・m が 1 マス・部屋の外なら null。
 * @param {GameState} draft
 * @param {Monster} m
 * @returns {Room | null}
 */
export function roomToOpen(draft, m) {
  if (sizeOf(m) === 1) return null;
  const room = cellsOf(m).map((p) => roomAt(draft.map, p)).find((r) => r !== null) ?? null;
  return room && !roomAt({ ...draft.map, rooms: [room] }, draft.player) ? room : null;
}

/**
 * 主人公が部屋の外にいる間に、m が進んでよいマス（入口をふさがない所）か調べる関数。
 * @param {GameState} draft
 * @param {Monster} m
 * @param {Room | null} room roomToOpen の結果
 * @returns {(p: Point) => boolean}
 */
export function keepOpen(draft, m, room) {
  return room ? clearOf(draft, m, room) : () => true;
}
