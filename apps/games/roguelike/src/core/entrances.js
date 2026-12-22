// 部屋の入口（GD 214 章）: 部屋を囲む壁の輪のうち通れるマス。続いたマスは 1 つの入口にまとめる。盤面に柱を立て、まだ先がある入口には矢印を付ける。
import { toIndex } from "@kit/grid";
import { isWalkable } from "./map.js";
import { openWays } from "./ways.js";

/** @typedef {import("./reduce.js").GameState} GameState */
/** @typedef {import("./dungeon.js").DungeonMap} DungeonMap */
/** @typedef {import("@kit/grid").Point} Point */
/** 入口 1 つ。id は最初のマスの添字、cells は並んだマス、at は印を出す真ん中のマス、out は部屋から出る向き @typedef {{ id: number, cells: Point[], at: Point, out: Point }} Entrance */

/** 同じ地図では作り直さない（tiles は冒険中に書き換えない） @type {WeakMap<readonly number[], Entrance[]>} */
const cache = new WeakMap();

/**
 * 地図にあるすべての入口（見つけたかは問わない）。
 * @param {DungeonMap} map
 * @returns {Entrance[]}
 */
export function entrances(map) {
  const made = cache.get(map.tiles);
  if (made) return made;
  /** @type {Entrance[]} */
  const list = [];
  for (const r of map.rooms) {
    const sides = [
      { from: { x: r.x, y: r.y - 1 }, step: { x: 1, y: 0 }, length: r.w, out: { x: 0, y: -1 } },
      { from: { x: r.x, y: r.y + r.h }, step: { x: 1, y: 0 }, length: r.w, out: { x: 0, y: 1 } },
      { from: { x: r.x - 1, y: r.y }, step: { x: 0, y: 1 }, length: r.h, out: { x: -1, y: 0 } },
      { from: { x: r.x + r.w, y: r.y }, step: { x: 0, y: 1 }, length: r.h, out: { x: 1, y: 0 } },
    ];
    for (const { from, step, length, out } of sides) {
      /** @type {Point[]} */
      let cells = [];
      for (let i = 0; i <= length; i++) {
        const p = { x: from.x + step.x * i, y: from.y + step.y * i };
        if (i < length && isWalkable(map, p)) { cells.push(p); continue; }
        if (cells.length > 0) list.push({ id: toIndex(cells[0], map.width), cells, at: cells[Math.floor((cells.length - 1) / 2)], out });
        cells = [];
      }
    }
  }
  cache.set(map.tiles, list);
  return list;
}

/**
 * 見つけた入口。open はまだ先がある（core/ways.js）か、toward は印の向き。
 * @param {Pick<GameState, "map" | "seen" | "player">} state
 * @returns {(Entrance & { open: boolean, toward: Point })[]}
 */
export function foundEntrances(state) {
  const { map, seen } = state;
  const ways = openWays(state);
  return entrances(map).filter((e) => e.cells.some((p) => seen[toIndex(p, map.width)] === 1)).map((e) => {
    const way = ways.find((w) => e.cells.some((c) => c.x === w.at.x && c.y === w.at.y));
    return { ...e, open: way !== undefined, toward: way?.toward ?? e.out };
  });
}
