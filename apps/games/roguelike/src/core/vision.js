// 視界と既知マップ（GD 4 章）。部屋の中は部屋全体（周りの壁まで）、通路では周囲 1 マス。壁の裏は見えない。
import { computeFov } from "@kit/fov";
import { inBounds, toIndex } from "@kit/grid";
import { VISION } from "../data/rules.js";
import { chebyshev } from "@kit/grid";
import { cellsOf, inCells } from "./body.js";
import { isSeeThrough } from "./map.js";
import { speciesById } from "../data/monsters.js";
import { bossInfo } from "../data/bosses.js";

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
 * 見える範囲の外枠（部屋なら壁を含む矩形、通路なら周囲 radius マス）。
 * @param {DungeonMap} map
 * @param {Point} origin
 */
function sightBox(map, origin) {
  const room = roomAt(map, origin);
  const r = VISION.corridorRadius;
  return room
    ? { x0: room.x - 1, y0: room.y - 1, x1: room.x + room.w, y1: room.y + room.h }
    : { x0: origin.x - r, y0: origin.y - r, x1: origin.x + r, y1: origin.y + r };
}

/**
 * origin から見えるマスの添字（行優先）。limit があれば origin からその歩数（チェビシェフ）までに限る（暗い部屋・鱗粉。GD 33 章）。
 * @param {DungeonMap} map
 * @param {Point} origin
 * @param {number} [limit]
 * @returns {number[]}
 */
export function visibleIndices(map, origin, limit) {
  const box = sightBox(map, origin);
  /** @param {Point} p */
  const inBox = (p) => p.x >= box.x0 && p.x <= box.x1 && p.y >= box.y0 && p.y <= box.y1;
  const radius = Math.max(box.x1 - box.x0, box.y1 - box.y0) * 1.5;
  return computeFov(origin, radius, (p) => inBox(p) && isSeeThrough(map, p))
    .filter((p) => inBox(p) && inBounds(p, map.width, map.height) && (limit === undefined || chebyshev(p, origin) <= limit))
    .map((p) => toIndex(p, map.width));
}

/**
 * from から to が見えるか（大物は、体のどこかのマスどうしが見えればよい）。
 * @param {DungeonMap} map
 * @param {import("./body.js").Body} from
 * @param {import("./body.js").Body} to
 * @param {number} [limit] 見える歩数の上限（visibleIndices と同じ）
 * @returns {boolean}
 */
export function canSee(map, from, to, limit) {
  const targets = cellsOf(to);
  return cellsOf(from).some((p) => {
    const b = sightBox(map, p);
    return targets.some((q) => q.x >= b.x0 && q.x <= b.x1 && q.y >= b.y0 && q.y <= b.y1) // 外枠の外なら、視線を調べるまでもない
      && inCells(new Set(visibleIndices(map, p, limit)), to, map.width);
  });
}

/**
 * 主人公の視界の上限（GD 33 章）: ボス部屋にいて、大ボスが暗くする（sight がある）ときだけ。暗闇のボスは灯った燭台 1 つごとに +1。ほかは undefined（上限なし）。
 * @param {{ map: DungeonMap, player: Point, bossRoom?: Room | null, monsters: readonly { species: string }[], candles: readonly { lit: boolean }[] }} state
 * @returns {number | undefined}
 */
export function sightLimit(state) {
  const room = state.bossRoom;
  if (!room || roomAt({ ...state.map, rooms: [room] }, state.player) === null) return undefined;
  const boss = state.monsters.find((m) => speciesById(m.species).boss);
  const info = boss && bossInfo(boss.species);
  if (!info?.sight) return undefined;
  return info.style === "dark" ? info.sight + state.candles.filter((c) => c.lit).length : info.sight;
}

/**
 * 主人公から見えるマスの添字（視界の上限込み）。
 * @param {{ map: DungeonMap, player: Point, bossRoom?: Room | null, monsters: readonly { species: string }[], candles: readonly { lit: boolean }[] }} state
 * @returns {number[]}
 */
export function partyView(state) {
  return visibleIndices(state.map, state.player, sightLimit(state));
}

/**
 * 既知マップに origin から見えるマスを足した新しい配列（1 = 見たことがある）。変わらなければ同じ配列を返す。
 * @param {readonly number[]} seen
 * @param {DungeonMap} map
 * @param {Point} origin
 * @param {number} [limit] 見える歩数の上限
 * @returns {number[]}
 */
export function revealFrom(seen, map, origin, limit) {
  const fresh = visibleIndices(map, origin, limit).filter((i) => seen[i] !== 1);
  if (fresh.length === 0) return /** @type {number[]} */ (seen);
  const next = seen.slice();
  for (const i of fresh) next[i] = 1;
  return next;
}
