// 階の作り直し（GD 4 章）: マップ・プレイヤーの位置・階段と中ボス・アイテム・敵。HP・満腹度・持ち物・仲間は引き継ぐ（仲間はプレイヤーの近くへ）。
import { TILE, layoutFor } from "../data/dungeon.js";
import { FLOORS, SPAWN } from "../data/rules.js";
import { MESSAGES } from "../data/messages.js";
import { generateDungeon, randomPointInRoom, roomCenter } from "./dungeon.js";
import { createBoss, createMidBoss, speciesForFloor, spawnMonster } from "./monster.js";
import { DIRECTIONS, chebyshev, step } from "@kit/grid";
import { placeItems } from "./items.js";
import { revealFrom } from "./vision.js";
import { pushEvent, pushLog } from "./log.js";
import { roomAt } from "./vision.js";
import { speciesById } from "../data/monsters.js";
import { BOSS } from "../data/rules.js";
import { placeAlliesNearPlayer } from "./allies.js";
import { isWalkable, tileAt } from "./map.js";

/** @typedef {import("./reduce.js").GameState} GameState */
/** @typedef {import("@kit/rng").Rng} Rng */
/** @typedef {import("./dungeon.js").Room} Room */

/**
 * draft.floor の階を作って draft に入れる。階段の隣には中ボスを置く。最後の階は階段の代わりに、開始の部屋からいちばん遠い部屋にボスと取り巻きを置く。rng は進む。
 * @param {GameState} draft
 * @param {Rng} rng
 */
export function enterFloor(draft, rng) {
  const map = generateDungeon(rng, layoutFor(draft.floor));
  const start = rng.pick(map.rooms);
  const pos = randomPointInRoom(rng, start);
  const others = map.rooms.filter((r) => r !== start);
  const isLast = draft.floor >= FLOORS.last;
  /** @type {import("@kit/grid").Point | null} */
  let stairs = null;
  if (!isLast) {
    stairs = randomPointInRoom(rng, rng.pick(others));
    map.tiles[stairs.y * map.width + stairs.x] = TILE.stairs;
  }
  draft.map = map;
  draft.player.x = pos.x;
  draft.player.y = pos.y;
  draft.monsters = [];
  placeAlliesNearPlayer(draft);
  draft.items = placeItems(rng, map, pos, draft.floor);
  draft.recruitBonus = 0;
  draft.bossRoom = null;
  draft.bossMet = false;
  draft.stairsPrompt = false;
  draft.trail = [];
  draft.seen = new Array(map.width * map.height).fill(0);
  pushLog(draft, MESSAGES.arrive(draft.floor));

  if (stairs) placeMidBoss(draft, rng, stairs);
  if (isLast) {
    const room = farthestRoom(others, start);
    const p = randomPointInRoom(rng, room);
    draft.bossRoom = { ...room };
    draft.monsters.push(createBoss({ id: draft.nextId, x: p.x, y: p.y }));
    draft.nextId += 1;
    pushLog(draft, MESSAGES.bossArrive);
  }
  const count = isLast ? FLOORS.bossEscorts : SPAWN.initial;
  for (let i = 0; i < count; i++) addMonster(draft, rng);
  draft.seen = revealFrom(draft.seen, map, draft.player);
}

/**
 * 階段の隣の床（プレイヤーのいないマス）に中ボスを 1 体置く。置けなければ置かない（階段は封印されない）。
 * @param {GameState} draft
 * @param {Rng} rng
 * @param {import("@kit/grid").Point} stairs
 */
function placeMidBoss(draft, rng, stairs) {
  const cells = DIRECTIONS.map((d) => step(stairs, d))
    .filter((p) => tileAt(draft.map, p) === TILE.floor && (p.x !== draft.player.x || p.y !== draft.player.y) && !draft.allies.some((a) => a.x === p.x && a.y === p.y));
  if (cells.length === 0) return;
  const p = rng.pick(cells);
  draft.monsters.push(createMidBoss(rng, { id: draft.nextId, species: rng.pick(speciesForFloor(draft.floor)), floor: draft.floor, x: p.x, y: p.y }));
  draft.nextId += 1;
}

/**
 * from の中心からいちばん遠い（チェビシェフ距離）部屋。同じ距離なら並びの先。
 * @param {Room[]} rooms 空でない
 * @param {Room} from
 * @returns {Room}
 */
export function farthestRoom(rooms, from) {
  const c = roomCenter(from);
  return rooms.reduce((best, r) => (chebyshev(roomCenter(r), c) > chebyshev(roomCenter(best), c) ? r : best));
}

/**
 * 出せる場所があれば 1 体追加する。
 * @param {GameState} draft
 * @param {Rng} rng
 */
export function addMonster(draft, rng) {
  const m = spawnMonster(rng, draft);
  if (!m) return;
  draft.monsters.push(m);
  draft.nextId += 1;
}

/**
 * 部屋の入口（部屋を囲む壁の輪のうち通れるマス。角は除く）のうち、上の行・左から最初のもの。なければ null。
 * @param {import("./dungeon.js").DungeonMap} map
 * @param {Room} room
 * @returns {import("@kit/grid").Point | null}
 */
export function doorwayOf(map, room) {
  for (let y = room.y - 1; y <= room.y + room.h; y++) {
    for (let x = room.x - 1; x <= room.x + room.w; x++) {
      const ring = x === room.x - 1 || x === room.x + room.w || y === room.y - 1 || y === room.y + room.h;
      const corner = (x === room.x - 1 || x === room.x + room.w) && (y === room.y - 1 || y === room.y + room.h);
      if (ring && !corner && isWalkable(map, { x, y })) return { x, y };
    }
  }
  return null;
}

/**
 * プレイヤーが初めてボス部屋に入ったら、台詞をログに出して事実を残す。
 * @param {GameState} draft
 */
export function meetBoss(draft) {
  if (!draft.bossRoom || draft.bossMet || roomAt({ ...draft.map, rooms: [draft.bossRoom] }, draft.player) === null) return;
  draft.bossMet = true;
  const name = speciesById(BOSS.species).name;
  pushLog(draft, MESSAGES.bossRoomEnter(name));
  pushEvent(draft, { kind: "bossRoom", name });
}
