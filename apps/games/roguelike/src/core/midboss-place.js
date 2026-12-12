// 中ボスの部屋と置き場所（GD 26.5）: スタートから道のりでいちばん遠い部屋を階段の部屋にし、奥に階段、その手前に中ボスを置く。
// 中ボスは入口から doorDistance マス以上、壁から wallMargin マス以上離す。置けなければ部屋を広げる。map を書き換えることがある。
import { distanceField } from "@kit/pathfinding";
import { BIG_SIZE, MIDBOSS_PLACE } from "../data/rules.js";
import { ROOMS, TILE } from "../data/dungeon.js";
import { around, canReach, cellsOf, distance } from "./body.js";
import { canStep, isWalkable } from "./map.js";

/** @typedef {import("./dungeon.js").DungeonMap} DungeonMap */
/** @typedef {import("./dungeon.js").Room} Room */
/** @typedef {import("@kit/grid").Point} Point */
/** @typedef {{ room: Room, stairs: Point, boss: Point }} MidBossPlan */

/**
 * from から各マスまでの道のり（歩数。届かない・limit を超えるマスは -1）。
 * @param {DungeonMap} map
 * @param {Point} from
 * @param {number} [limit]
 * @returns {number[]}
 */
export function walkDistances(map, from, limit) {
  return distanceField(from, { width: map.width, height: map.height, canPass: (a, b) => canStep(map, a, b), limit });
}

/**
 * 部屋の中のマスまでの道のりのうち最短（届かなければ -1）。
 * @param {readonly number[]} dist walkDistances の結果
 * @param {DungeonMap} map
 * @param {Room} room
 * @returns {number}
 */
export function roomDistance(dist, map, room) {
  let best = -1;
  for (const p of roomCells(room)) {
    const d = dist[p.y * map.width + p.x];
    if (d >= 0 && (best < 0 || d < best)) best = d;
  }
  return best;
}

/**
 * 部屋の入口: 部屋を囲む壁の輪のうち通れるマス（通路がつながっているところ）。
 * @param {DungeonMap} map
 * @param {Room} room
 * @returns {Point[]}
 */
export function doorways(map, room) {
  /** @type {Point[]} */
  const out = [];
  for (let y = room.y - 1; y <= room.y + room.h; y++) {
    for (let x = room.x - 1; x <= room.x + room.w; x++) {
      const ring = x === room.x - 1 || x === room.x + room.w || y === room.y - 1 || y === room.y + room.h;
      if (ring && isWalkable(map, { x, y })) out.push({ x, y });
    }
  }
  return out;
}

/**
 * 階段の部屋と、階段・中ボスの位置を決める。スタートの部屋以外を道のりの遠い順に試し、置けなければその部屋を広げてから次の部屋へ。
 * どの部屋にも置けなければ null。
 * @param {DungeonMap} map 書き換える（部屋を広げたとき）
 * @param {Room} startRoom
 * @param {Point} start
 * @returns {MidBossPlan | null}
 */
export function planMidBoss(map, startRoom, start) {
  const dist = walkDistances(map, start);
  const order = map.rooms.filter((r) => r !== startRoom)
    .map((room) => ({ room, d: roomDistance(dist, map, room) }))
    .filter((e) => e.d >= 0)
    .sort((a, b) => b.d - a.d);
  for (const { room } of order) {
    for (let g = 0; g <= MIDBOSS_PLACE.growSteps; g++) {
      const spot = findSpot(map, room);
      if (spot) return { room, ...spot };
      if (!growRoom(map, room)) break;
    }
  }
  return null;
}

/**
 * 部屋の中で、階段（いちばん奥 = 入口から遠いマス）と、その隣の中ボス（条件を満たすうち入口に近い = 手前）を選ぶ。なければ null。
 * @param {DungeonMap} map
 * @param {Room} room
 * @returns {{ stairs: Point, boss: Point } | null}
 */
export function findSpot(map, room) {
  const doors = doorways(map, room);
  /** @param {Point} p */
  const depth = (p) => doors.reduce((best, d) => Math.min(best, distance(p, d)), Infinity);
  /** 中ボスの体（4 マス。p は左上） @param {Point} p */
  const body = (p) => ({ x: p.x, y: p.y, size: BIG_SIZE });
  const m = MIDBOSS_PLACE.wallMargin;
  /** @param {Point} p */
  const inner = (p) => p.x >= room.x + m && p.x <= room.x + room.w - 1 - m && p.y >= room.y + m && p.y <= room.y + room.h - 1 - m;
  const cells = roomCells(room).sort((a, b) => depth(b) - depth(a) || a.y - b.y || a.x - b.x);
  for (const stairs of cells) {
    const boss = around(stairs, BIG_SIZE)
      .filter((p) => cellsOf(body(p)).every((c) => inner(c) && isWalkable(map, c)) && depth(body(p)) >= MIDBOSS_PLACE.doorDistance && depth(body(p)) <= depth(stairs) && canReach(map, stairs, body(p)))
      .sort((a, b) => depth(body(a)) - depth(body(b)) || a.y - b.y || a.x - b.x)[0];
    if (boss) return { stairs, boss };
  }
  return null;
}

/**
 * 部屋を広げられる辺すべてに 1 マスずつ広げ、床を掘る（マップの外周の壁とほかの部屋との間の壁は残す）。広げられなければ false。
 * @param {DungeonMap} map 書き換える
 * @param {Room} room 書き換える
 * @returns {boolean}
 */
function growRoom(map, room) {
  const others = map.rooms.filter((r) => r !== room);
  const margin = ROOMS.gap + 1;
  /** @param {Room} r */
  const fits = (r) => r.x >= 1 && r.y >= 1 && r.x + r.w <= map.width - 1 && r.y + r.h <= map.height - 1
    && others.every((o) => !(o.x - margin < r.x + r.w && r.x - margin < o.x + o.w && o.y - margin < r.y + r.h && r.y - margin < o.y + o.h));
  let grown = false;
  for (const next of [{ ...room, x: room.x - 1, w: room.w + 1 }, { ...room, w: room.w + 1 }, { ...room, y: room.y - 1, h: room.h + 1 }, { ...room, h: room.h + 1 }]) {
    const candidate = { x: Math.min(room.x, next.x), y: Math.min(room.y, next.y), w: Math.max(room.w, next.w), h: Math.max(room.h, next.h) };
    if (!fits(candidate)) continue;
    Object.assign(room, candidate);
    grown = true;
  }
  if (grown) for (const p of roomCells(room)) if (map.tiles[p.y * map.width + p.x] === TILE.wall) map.tiles[p.y * map.width + p.x] = TILE.floor;
  return grown;
}

/**
 * 部屋の中の全マス（上の行・左から）。
 * @param {Room} room
 * @returns {Point[]}
 */
function roomCells(room) {
  /** @type {Point[]} */
  const out = [];
  for (let y = room.y; y < room.y + room.h; y++) for (let x = room.x; x < room.x + room.w; x++) out.push({ x, y });
  return out;
}
