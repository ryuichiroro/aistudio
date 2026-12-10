// 階の作り直し（GD 4 章）: マップ・プレイヤーの位置・階段・アイテム・敵。HP・満腹度・持ち物・仲間は引き継ぐ（仲間はプレイヤーの近くへ）。
import { TILE } from "../data/dungeon.js";
import { FLOORS, SPAWN } from "../data/rules.js";
import { MESSAGES } from "../data/messages.js";
import { generateDungeon, randomPointInRoom } from "./dungeon.js";
import { createBoss, spawnMonster } from "./monster.js";
import { placeItems } from "./items.js";
import { revealFrom } from "./vision.js";
import { pushLog } from "./log.js";
import { placeAlliesNearPlayer } from "./allies.js";

/** @typedef {import("./reduce.js").GameState} GameState */
/** @typedef {import("@kit/rng").Rng} Rng */
/** @typedef {import("./dungeon.js").Room} Room */

/**
 * draft.floor の階を作って draft に入れる。最後の階は階段の代わりにボスと取り巻きを置く。rng は進む。
 * @param {GameState} draft
 * @param {Rng} rng
 */
export function enterFloor(draft, rng) {
  const map = generateDungeon(rng);
  const start = rng.pick(map.rooms);
  const pos = randomPointInRoom(rng, start);
  const others = map.rooms.filter((r) => r !== start);
  const isLast = draft.floor >= FLOORS.last;
  if (!isLast) {
    const stairs = randomPointInRoom(rng, rng.pick(others));
    map.tiles[stairs.y * map.width + stairs.x] = TILE.stairs;
  }
  draft.map = map;
  draft.player.x = pos.x;
  draft.player.y = pos.y;
  draft.monsters = [];
  placeAlliesNearPlayer(draft);
  draft.items = placeItems(rng, map, pos);
  draft.recruitBonus = 0;
  draft.seen = new Array(map.width * map.height).fill(0);
  pushLog(draft, MESSAGES.arrive(draft.floor));

  if (isLast) {
    const p = randomPointInRoom(rng, rng.pick(others));
    draft.monsters.push(createBoss({ id: draft.nextId, x: p.x, y: p.y }));
    draft.nextId += 1;
    pushLog(draft, MESSAGES.bossArrive);
  }
  const count = isLast ? FLOORS.bossEscorts : SPAWN.initial;
  for (let i = 0; i < count; i++) addMonster(draft, rng);
  draft.seen = revealFrom(draft.seen, map, draft.player);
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
