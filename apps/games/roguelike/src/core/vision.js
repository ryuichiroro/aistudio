// 視界と既知マップ（GD 4 章）。部屋の中は部屋全体（周りの壁まで）、通路では周囲 1 マス。壁の裏は見えない。
import { computeFov } from "@kit/fov";
import { inBounds, toIndex } from "@kit/grid";
import { VISION } from "../data/rules.js";
import { isSeeThrough } from "./map.js";

/** @typedef {import("./dungeon.js").DungeonMap} DungeonMap */
/** @typedef {import("./dungeon.js").Room} Room */
/** @typedef {import("@kit/grid").Point} Point */

/**
 * p を内側に含む部屋。通路や壁なら null。
 * @param {DungeonMap} map
 * @param {Point} p
 * @returns {Room | null}
 */
export function roomAt(map, p) {
  return map.rooms.find((r) => p.x >= r.x && p.x < r.x + r.w && p.y >= r.y && p.y < r.y + r.h) ?? null;
}

/**
 * origin から見えるマスの添字（行優先）。
 * @param {DungeonMap} map
 * @param {Point} origin
 * @returns {number[]}
 */
export function visibleIndices(map, origin) {
  const room = roomAt(map, origin);
  /** 見える範囲の外枠（部屋なら壁を含む矩形、通路なら周囲 radius マス） */
  const box = room
    ? { x0: room.x - 1, y0: room.y - 1, x1: room.x + room.w, y1: room.y + room.h }
    : { x0: origin.x - VISION.corridorRadius, y0: origin.y - VISION.corridorRadius, x1: origin.x + VISION.corridorRadius, y1: origin.y + VISION.corridorRadius };
  /** @param {Point} p */
  const inBox = (p) => p.x >= box.x0 && p.x <= box.x1 && p.y >= box.y0 && p.y <= box.y1;
  const radius = Math.max(box.x1 - box.x0, box.y1 - box.y0) * 1.5;
  return computeFov(origin, radius, (p) => inBox(p) && isSeeThrough(map, p))
    .filter((p) => inBox(p) && inBounds(p, map.width, map.height))
    .map((p) => toIndex(p, map.width));
}

/**
 * from から to が見えるか。
 * @param {DungeonMap} map
 * @param {Point} from
 * @param {Point} to
 * @returns {boolean}
 */
export function canSee(map, from, to) {
  return visibleIndices(map, from).includes(toIndex(to, map.width));
}

/**
 * 既知マップに origin から見えるマスを足した新しい配列（1 = 見たことがある）。変わらなければ同じ配列を返す。
 * @param {readonly number[]} seen
 * @param {DungeonMap} map
 * @param {Point} origin
 * @returns {number[]}
 */
export function revealFrom(seen, map, origin) {
  const fresh = visibleIndices(map, origin).filter((i) => seen[i] !== 1);
  if (fresh.length === 0) return /** @type {number[]} */ (seen);
  const next = seen.slice();
  for (const i of fresh) next[i] = 1;
  return next;
}
