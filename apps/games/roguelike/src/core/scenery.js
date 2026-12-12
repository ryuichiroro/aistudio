// 景色（GD 22.2）: 階の景色を選び、景色の通れない飾りを部屋に置く（全部屋の連結を壊さない）。絵は描画が data/themes から引く。
import { chebyshev } from "@kit/grid";
import { TILE, BLOCKER_DOOR_GAP } from "../data/dungeon.js";
import { THEMES, themeById, themesForFloor } from "../data/themes/index.js";
import { walkDistances, doorways } from "./midboss-place.js";

/** @typedef {import("@kit/rng").Rng} Rng */
/** @typedef {import("@kit/grid").Point} Point */
/** @typedef {import("./dungeon.js").DungeonMap} DungeonMap */
/** @typedef {import("./dungeon.js").Room} Room */

/**
 * その階の景色を選ぶ（ボス階は専用、それ以外は出てくる階の範囲から、この冒険でまだ出ていないものを rng で）。範囲に合うものがなければボス専用でない全部から。rng は進む。
 * @param {Rng} rng
 * @param {number} floor
 * @param {boolean} bossFloor
 * @param {readonly string[]} [past] この冒険でもう出た景色（出さない。残りがなければ気にしない）
 * @returns {string} 景色の id
 */
export function pickTheme(rng, floor, bossFloor, past = []) {
  const all = themesForFloor(floor, bossFloor);
  const fresh = all.filter((t) => !past.includes(t.id));
  const list = fresh.length > 0 ? fresh : all;
  return rng.pick(list.length > 0 ? list : THEMES.filter((t) => !t.boss)).id;
}

/**
 * 景色の通れない飾りを部屋ごとに置く（数は景色の blockers の範囲から rng で）。入口のそば・avoid のマスとその隣・skip の部屋には置かず、
 * 置くと通れるマスどうしがつながらなくなる場所は取り消す。map を書き換え、置いたマスを返す。rng は進む。
 * @param {DungeonMap} map
 * @param {Rng} rng
 * @param {string} themeId
 * @param {readonly Point[]} avoid 主人公（先頭。連結はここから確かめる）・階段・仲間・アイテム・中ボスなど
 * @param {readonly Room[]} skip 置かない部屋（ボス部屋）
 * @returns {Point[]}
 */
export function placeBlockers(map, rng, themeId, avoid, skip) {
  const theme = themeById(themeId);
  if (!theme.decos.some((d) => d.block)) return [];
  const [min, max] = theme.blockers;
  let total = map.tiles.filter((t) => t === TILE.floor || t === TILE.stairs).length;
  /** @type {Point[]} */
  const placed = [];
  for (const room of map.rooms) {
    if (skip.some((r) => r.x === room.x && r.y === room.y)) continue;
    const doors = doorways(map, room);
    const want = rng.int(min, max);
    for (let n = 0, tries = 0; n < want && tries < want * 6; tries++) {
      const p = { x: rng.int(room.x, room.x + room.w - 1), y: rng.int(room.y, room.y + room.h - 1) };
      const i = p.y * map.width + p.x;
      if (map.tiles[i] !== TILE.floor || doors.some((d) => chebyshev(d, p) <= BLOCKER_DOOR_GAP) || avoid.some((a) => chebyshev(a, p) <= 1)) continue;
      map.tiles[i] = TILE.block;
      if (!connected(map, avoid[0] ?? p, total - 1)) { map.tiles[i] = TILE.floor; continue; }
      total -= 1;
      placed.push(p);
      n += 1;
    }
  }
  return placed;
}

/**
 * from から通れるマスが count 個すべてにたどり着けるか。
 * @param {DungeonMap} map
 * @param {Point} from
 * @param {number} count
 * @returns {boolean}
 */
function connected(map, from, count) {
  return walkDistances(map, from).filter((d) => d >= 0).length === count;
}
