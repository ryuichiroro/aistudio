// ダンジョン生成（GD 4 章）。部屋を重ならないように置き、隣どうしを L 字の通路でつなぐ。
import { ROOMS, MAX_REGENERATE, TILE } from "../data/dungeon.js";

/** @typedef {import("@kit/rng").Rng} Rng */
/** @typedef {import("@kit/grid").Point} Point */
/** @typedef {{ x: number, y: number, w: number, h: number }} Room 内側の床の左上と寸法 */
/** @typedef {{ width: number, height: number, tiles: number[], rooms: Room[] }} DungeonMap tiles は行優先 */
/** @typedef {{ width: number, height: number, roomsMin: number, roomsMax: number }} Layout 大きさと部屋数（data/dungeon.js の FLOOR_LAYOUT の行） */

/**
 * 1 階分のマップを layout の大きさ・部屋数で作る。同じ rng の状態からは同じマップになる。rng は進む。
 * @param {Rng} rng
 * @param {Layout} layout
 * @returns {DungeonMap}
 */
export function generateDungeon(rng, layout) {
  for (let i = 0; i < MAX_REGENERATE; i++) {
    const rooms = placeRooms(rng, layout, rng.int(layout.roomsMin, layout.roomsMax));
    if (rooms.length >= layout.roomsMin) return carve(rng, layout, rooms);
  }
  throw new Error("generateDungeon: 部屋を置けませんでした（data/dungeon.js の数値を確認）");
}

/**
 * 部屋の中心。
 * @param {Room} room
 * @returns {Point}
 */
export function roomCenter(room) {
  return { x: room.x + Math.floor(room.w / 2), y: room.y + Math.floor(room.h / 2) };
}

/**
 * 部屋の中のランダムな床。
 * @param {Rng} rng
 * @param {Room} room
 * @returns {Point}
 */
export function randomPointInRoom(rng, room) {
  return { x: rng.int(room.x, room.x + room.w - 1), y: rng.int(room.y, room.y + room.h - 1) };
}

/**
 * @param {Rng} rng
 * @param {Layout} layout
 * @param {number} target
 * @returns {Room[]}
 */
function placeRooms(rng, layout, target) {
  const { width, height } = layout;
  /** @type {Room[]} */
  const rooms = [];
  for (let i = 0; i < ROOMS.placeAttempts && rooms.length < target; i++) {
    const w = rng.int(ROOMS.minWidth, ROOMS.maxWidth);
    const h = rng.int(ROOMS.minHeight, ROOMS.maxHeight);
    const room = { x: rng.int(1, width - w - 1), y: rng.int(1, height - h - 1), w, h };
    if (rooms.every((r) => !overlaps(r, room, ROOMS.gap + 1))) rooms.push(room);
  }
  return rooms;
}

/**
 * margin マスの余白を含めて重なるか。
 * @param {Room} a
 * @param {Room} b
 * @param {number} margin
 */
function overlaps(a, b, margin) {
  return a.x - margin < b.x + b.w && b.x - margin < a.x + a.w && a.y - margin < b.y + b.h && b.y - margin < a.y + a.h;
}

/**
 * 壁で埋めたマップに部屋と通路を掘る。部屋は左から順に並べ、隣どうしをつなぐので全部屋が連結する。
 * @param {Rng} rng
 * @param {Layout} layout
 * @param {Room[]} placed
 * @returns {DungeonMap}
 */
function carve(rng, layout, placed) {
  const { width, height } = layout;
  const tiles = new Array(width * height).fill(TILE.wall);
  const rooms = placed.slice().sort((a, b) => a.x - b.x || a.y - b.y);
  /** @param {number} x @param {number} y */
  const dig = (x, y) => { tiles[y * width + x] = TILE.floor; };

  for (const r of rooms) {
    for (let y = r.y; y < r.y + r.h; y++) for (let x = r.x; x < r.x + r.w; x++) dig(x, y);
  }
  for (let i = 1; i < rooms.length; i++) {
    const a = roomCenter(rooms[i - 1]);
    const b = roomCenter(rooms[i]);
    const corner = rng.pick([{ x: b.x, y: a.y }, { x: a.x, y: b.y }]);
    for (const [from, to] of [[a, corner], [corner, b]]) {
      for (let x = Math.min(from.x, to.x); x <= Math.max(from.x, to.x); x++) {
        for (let y = Math.min(from.y, to.y); y <= Math.max(from.y, to.y); y++) dig(x, y);
      }
    }
  }
  return { width, height, tiles, rooms };
}
