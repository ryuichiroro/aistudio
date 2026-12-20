// 階の作り直し（GD 4 章）: マップ・プレイヤーの位置・階段と中ボス・アイテム・敵。HP・満腹度・持ち物・仲間は引き継ぐ（仲間はプレイヤーの近くへ）。
import { BOSS_HALL, TILE, layoutFor } from "../data/dungeon.js";
import { dungeonById } from "../data/dungeons.js";
import { BIG_SIZE, FLOORS, SPAWN } from "../data/rules.js";
import { MESSAGES } from "../data/messages.js";
import { around, cellsOf, centerOf, distance } from "./body.js";
import { generateDungeon, randomPointInRoom, roomCenter } from "./dungeon.js";
import { createBoss, createMidBoss, monsterName, spawnMonsters } from "./monster.js";
import { placeChests } from "./chests.js";
import { placeShrines } from "./shrines.js";
import { placeItems } from "./item-place.js";
import { revealFrom } from "./vision.js";
import { markMet } from "./dex.js";
import { pushEvent, pushLog } from "./log.js";
import { roomAt } from "./vision.js";
import { speciesById } from "../data/monsters.js";
import { placeAlliesNearPlayer } from "./allies.js";
import { placeWaypoints } from "./waypoints.js";
import { planMidBoss } from "./midboss-place.js";
import { pickTheme, placeBlockers } from "./scenery.js";
import { pickMidBoss } from "./midboss-ai.js";
import { setupMidBoss } from "./midboss-guard.js";
import { pickBoss, setupBossRoom } from "./boss-ai.js";
import { VINNAGI_TRIAL, bossInfo } from "../data/bosses.js";
import { uniqueMidBoss } from "../data/midbosses.js";
import { lookCount, themeById, themeKey } from "../data/themes/index.js";
import { enlarge } from "./units.js";
import { placeLord } from "./lords.js";
import { makeSureNushi } from "./nushi.js";
import { isWalkable, tileAt } from "./map.js";

/** @typedef {import("./reduce.js").GameState} GameState */
/** @typedef {import("@kit/rng").Rng} Rng */
/** @typedef {import("./dungeon.js").Room} Room */

/**
 * draft.floor の階を作って draft に入れる。階段は開始の部屋から道のりでいちばん遠い部屋の奥に置き、その手前に中ボスを置く（GD 26.5。置けなければ部屋を広げる。
 * それでも置けないときは前のやり方: 開始の部屋以外のランダムな床に階段、その隣に中ボス）。最後の階は階段の代わりに、入口が 1 つの大部屋（GD 100 章）の真ん中にボスを置き、開始の部屋はそこから遠い部屋から選ぶ。rng は進む。
 * 景色は theme（開発用に決めるとき）か、階に合うものから rng で選ぶ。通れない飾りは駒とアイテムを置いたあと、追加の敵を出す前に置く（GD 22.2）。
 * @param {GameState} draft
 * @param {Rng} rng
 * @param {{ theme?: string, midboss?: string, boss?: string, lord?: string }} [options] 開発用: 景色の id、中ボスの種族、大ボスの種族、ぬし専用モンスターの種族
 */
export function enterFloor(draft, rng, options = {}) {
  const { hall, ...map } = generateDungeon(rng, layoutFor(draft.floor)); // hall は大ボスの大部屋（最後の階だけ）
  draft.theme = options.theme ?? pickTheme(rng, draft.floor, draft.floor >= FLOORS.last, draft.pastThemes);
  draft.pastThemes = [...(draft.pastThemes ?? []), draft.theme];
  draft.look = rng.int(0, lookCount(draft.theme) - 1);
  const start = rng.pick(hall ? farRooms(map.rooms, hall) : map.rooms);
  const pos = randomPointInRoom(rng, start);
  const others = map.rooms.filter((r) => r !== start);
  const isLast = draft.floor >= FLOORS.last;
  /** @type {import("@kit/grid").Point | null} */
  let stairs = null;
  const plan = isLast ? null : planMidBoss(map, start, pos);
  if (!isLast) {
    stairs = plan ? plan.stairs : randomPointInRoom(rng, rng.pick(others));
    map.tiles[stairs.y * map.width + stairs.x] = TILE.stairs;
  }
  draft.map = map;
  draft.player.x = pos.x;
  draft.player.y = pos.y;
  draft.monsters = [];
  draft.spawned = Object.fromEntries(Object.entries(draft.spawned ?? {}).map(([id, n]) => [id, n * SPAWN.carryOver])); // 前の階で会った種族も少し出にくい（GD 146 章）
  placeAlliesNearPlayer(draft);
  draft.items = placeItems(rng, map, pos, draft.floor);
  draft.recruitBonus = 0;
  draft.nushiLure = 1;
  delete draft.marks;
  delete draft.graves;
  draft.bossRoom = null;
  draft.bossMet = false;
  draft.midRoom = null;
  draft.omen = false;
  draft.candles = [];
  draft.retreat = { streak: 0, turns: 0 };
  draft.stairsPrompt = false;
  draft.trail = [];
  for (const a of draft.allies) delete a.reborn; // 特性のよみがえりは階ごとに 1 度（GD 86 章）
  draft.seen = new Array(map.width * map.height).fill(0);
  const themeName = themeById(themeKey(draft.theme, draft.look)).name;
  pushLog(draft, MESSAGES.arrive(draft.floor, themeName));
  pushEvent(draft, { kind: "floor", floor: draft.floor, name: themeName });

  if (stairs) placeMidBoss(draft, rng, stairs, plan, options.midboss);
  if (hall) {
    const room = hall;
    const p = roomCenter(room); // 大部屋の真ん中で待つ（GD 100 章）
    draft.bossRoom = { ...room };
    const boss = createBoss({ id: draft.nextId, species: pickBoss(rng, options.boss), x: p.x, y: p.y, dungeon: draft.dungeon });
    draft.monsters.push(boss);
    enlarge(draft, boss);
    draft.nextId += 1;
    setupBossRoom(draft, room, boss, BOSS_HALL.candle);
    pushLog(draft, MESSAGES.bossArrive);
  }
  const goalAt = stairs ?? (draft.bossRoom ? roomCenter(draft.bossRoom) : null);
  draft.waypoints = placeWaypoints(map, goalAt ? [pos, goalAt] : [pos], [start, draft.midRoom, draft.bossRoom], draft.items);
  draft.chests = placeChests(rng, map, [start, draft.midRoom, draft.bossRoom], [...draft.waypoints, ...draft.items, ...draft.monsters]);
  draft.shrines = placeShrines(rng, map, draft.floor, [start, draft.midRoom, draft.bossRoom], [...draft.waypoints, ...draft.items, ...draft.monsters, ...draft.chests]);
  const avoid = [draft.player, ...draft.waypoints, ...draft.chests, ...draft.shrines, ...draft.allies, ...draft.items, ...draft.monsters, ...(stairs ? [stairs] : [])];
  placeBlockers(map, rng, draft.theme, avoid, draft.bossRoom ? [draft.bossRoom] : []);
  const count = isLast ? FLOORS.bossEscorts : dungeonById(draft.dungeon).initial;
  const before = draft.monsters.length;
  const goal = before + count; // 群れも 1 体ずつ数える
  for (let i = 0; i < count && draft.monsters.length < goal; i++) addMonster(draft, rng, goal - draft.monsters.length);
  for (const m of isLast ? [] : makeSureNushi(rng, draft.monsters.slice(before), dungeonById(draft.dungeon).nushiSure)) {
    enlarge(draft, m);
    announceNushi(draft, m);
  }
  placeLord(draft, options.lord);
  draft.seen = revealFrom(draft.seen, map, draft.player);
  markMet(draft);
}

/**
 * 中ボスを 1 体置く。plan の場所が空いていればそこ、なければ階段の隣の床（プレイヤーと仲間のいないマス）。置けなければ置かない（階段は封印されない）。
 * plan があれば、その部屋を中ボスの部屋（予兆の印の場所）にする。
 * @param {GameState} draft
 * @param {Rng} rng
 * @param {import("@kit/grid").Point} stairs
 * @param {import("./midboss-place.js").MidBossPlan | null} plan
 * @param {string} [forced] 中ボスの種族（開発用）
 */
function placeMidBoss(draft, rng, stairs, plan, forced) {
  /** @param {import("@kit/grid").Point} p */
  const free = (p) => tileAt(draft.map, p) === TILE.floor && (p.x !== draft.player.x || p.y !== draft.player.y) && !draft.allies.some((a) => a.x === p.x && a.y === p.y);
  const big = around(stairs, BIG_SIZE).filter((p) => cellsOf({ ...p, size: BIG_SIZE }).every(free)); // 4 マスで置ける場所を先に、なければ 1 マス
  const cells = plan && free(plan.boss) ? [plan.boss] : big.length > 0 ? big : around(stairs).filter(free);
  if (cells.length === 0) return;
  const p = rng.pick(cells);
  if (plan) draft.midRoom = { ...plan.room };
  const boss = createMidBoss(rng, { id: draft.nextId, species: pickMidBoss(rng, draft.floor, forced, draft.theme), floor: draft.floor, x: p.x, y: p.y });
  draft.monsters.push(boss);
  draft.nextId += 1;
  if (uniqueMidBoss(boss.species)?.style !== "mimic") enlarge(draft, boss); // 化けるものは正体を現すまで 1 マス
  setupMidBoss(draft, boss);
}

/**
 * from より遠いほうの半分の部屋（中心どうしのチェビシェフ距離。遠い順）。
 * @param {readonly Room[]} rooms 2 つ以上
 * @param {Room} from
 * @returns {Room[]}
 */
function farRooms(rooms, from) {
  const far = (/** @type {Room} */ r) => distance(roomCenter(r), roomCenter(from));
  return rooms.filter((r) => r !== from).sort((a, b) => far(b) - far(a)).slice(0, Math.ceil((rooms.length - 1) / 2));
}

/**
 * 出せる場所があれば敵を足す（群れで出る種族はまとめて。GD 28 章）。
 * @param {GameState} draft
 * @param {Rng} rng
 * @param {number} [limit] 足してよい数（既定はダンジョンの上限までの残り）
 */
export function addMonster(draft, rng, limit) {
  const group = spawnMonsters(rng, draft, limit);
  draft.monsters.push(...group);
  draft.nextId += group.length;
  const spawned = { ...draft.spawned };
  for (const m of group) spawned[m.species] = (spawned[m.species] ?? 0) + 1;
  draft.spawned = spawned;
  for (const m of group.filter((g) => g.nushi)) announceNushi(draft, m);
}

/** ぬしが現れた（GD 32 章）: ログと画面の知らせ @param {GameState} draft @param {import("./monster.js").Monster} m */
function announceNushi(draft, m) {
  pushLog(draft, MESSAGES.nushiOmen);
  pushEvent(draft, { kind: "nushi", at: centerOf(m), id: m.id });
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
 * プレイヤーが初めてボス部屋に入ったら（部屋の外でもボスの隣に来たら）、台詞をログに出して事実を残す。ここからボスのギミックが動く。
 * @param {GameState} draft
 */
export function meetBoss(draft) {
  if (!draft.bossRoom || draft.bossMet) return;
  const boss = draft.monsters.find((m) => speciesById(m.species).boss);
  const inRoom = roomAt({ ...draft.map, rooms: [draft.bossRoom] }, draft.player) !== null;
  if (!inRoom && !(boss && distance(boss, draft.player) <= 1)) return;
  draft.bossMet = true;
  if (!boss) return;
  const name = monsterName(boss);
  const line = boss.vinnagiForm === undefined ? bossInfo(boss.species)?.line : VINNAGI_TRIAL.forms[boss.vinnagiForm]?.line;
  pushLog(draft, MESSAGES.bossLine(name, line ?? ""));
  pushEvent(draft, { kind: "bossRoom", name });
}
