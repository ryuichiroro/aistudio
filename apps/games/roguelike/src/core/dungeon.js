// ダンジョン生成（GD 4 章）。部屋を重ならないように置き、通路でつなぐ（つなぎ方は corridors.js）。
import { ROOMS, MAX_REGENERATE, TILE } from "../data/dungeon.js";
import { digCorridor, digNooks, isDeadEnd, planLinks } from "./corridors.js";

/** @typedef {import("@kit/rng").Rng} Rng */
/** @typedef {import("@kit/grid").Point} Point */
/** @typedef {{ x: number, y: number, w: number, h: number }} Room 内側の床の左上と寸法 */
/** @typedef {{ width: number, height: number, tiles: number[], rooms: Room[], nooks?: Point[] }} DungeonMap tiles は行優先。nooks は宝のある行き止まりの奥 */
/** @typedef {{ width: number, height: number, roomsMin: number, roomsMax: number, hall?: { w: number, h: number, path: number } }} Layout 大きさと部屋数、大ボスの大部屋（data/dungeon.js の FLOOR_LAYOUT の行） */

/**
 * 1 階分のマップを layout の大きさ・部屋数で作る。同じ rng の状態からは同じマップになる。rng は進む。
 * @param {Rng} rng
 * @param {Layout} layout
 * @returns {DungeonMap & { hall?: Room }} hall は大ボスの大部屋（rooms の最後にも入る）
 */
export function generateDungeon(rng, layout) {
  if (layout.hall) return addHall(rng, layout, layout.hall);
  for (let i = 0; i < MAX_REGENERATE; i++) {
    const rooms = placeRooms(rng, layout, rng.int(layout.roomsMin, layout.roomsMax));
    if (rooms.length >= layout.roomsMin) return carve(rng, layout, rooms);
  }
  throw new Error("generateDungeon: 部屋を置けませんでした（data/dungeon.js の数値を確認）");
}

/**
 * 大ボスの大部屋のある地図（GD 100 章）: 左右どちらかの端を空けてふつうの地図を作り、空けた所に大部屋と、入口からのまっすぐな道だけを掘って近くの部屋へつなぐ。
 * 空けた所にはほかに何も掘らないので、入口は必ず 1 つ。
 * @param {Rng} rng
 * @param {Layout} layout
 * @param {{ w: number, h: number, path: number }} size
 * @returns {DungeonMap & { hall: Room }}
 */
function addHall(rng, layout, size) {
  const { width, height } = layout;
  const strip = size.w + 1 + size.path;
  const base = generateDungeon(rng, { width: width - strip, height, roomsMin: layout.roomsMin - 1, roomsMax: layout.roomsMax - 1 });
  const right = rng.chance(0.5);
  const shift = right ? 0 : strip;
  const tiles = new Array(width * height).fill(TILE.wall);
  base.tiles.forEach((t, i) => { tiles[Math.floor(i / base.width) * width + (i % base.width) + shift] = t; });
  const rooms = base.rooms.map((r) => ({ ...r, x: r.x + shift }));
  /** @type {Room} */
  const hall = { x: right ? width - 1 - size.w : 1, y: rng.int(1, height - size.h - 1), w: size.w, h: size.h };
  for (let y = hall.y; y < hall.y + hall.h; y++) for (let x = hall.x; x < hall.x + hall.w; x++) tiles[y * width + x] = TILE.floor;
  const map = { width, height, tiles, rooms: [...rooms, hall] };
  const y = roomCenter(hall).y;
  const door = { x: right ? hall.x - 1 : hall.x + hall.w, y };
  const outer = { x: right ? door.x - size.path + 1 : door.x + size.path - 1, y };
  for (let x = Math.min(door.x, outer.x); x <= Math.max(door.x, outer.x); x++) tiles[y * width + x] = TILE.floor;
  const far = (/** @type {Point} */ c) => Math.abs(c.x - outer.x) + Math.abs(c.y - outer.y);
  digCorridor(rng, map, outer, rooms.map(roomCenter).reduce((a, c) => (far(c) < far(a) ? c : a)));
  return { ...map, nooks: (base.nooks ?? []).map((p) => ({ x: p.x + shift, y: p.y })).filter((p) => isDeadEnd(map, p)), hall };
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

  for (const r of rooms) {
    for (let y = r.y; y < r.y + r.h; y++) for (let x = r.x; x < r.x + r.w; x++) tiles[y * width + x] = TILE.floor;
  }
  const map = { width, height, tiles, rooms };
  const centers = rooms.map(roomCenter);
  const { tree, loops } = planLinks(rng, centers);
  for (const e of [...tree, ...loops]) digCorridor(rng, map, centers[e.a], centers[e.b]);
  return { ...map, nooks: digNooks(rng, map, centers) };
}
