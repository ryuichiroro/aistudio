// 部屋の入口（GD 214 章）: 部屋を囲む壁の輪のうち通れるマス。続いたマスは 1 つの入口にまとめる。まだ通っていない入口に、盤面と地図で印を出す。
import { toIndex } from "@kit/grid";
import { isWalkable } from "./map.js";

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

/** @param {Entrance} e @param {Point} p */
const holds = (e, p) => e.cells.some((c) => c.x === p.x && c.y === p.y);

/** 入口のとなり（部屋の中と外）の通れるマス @param {DungeonMap} map @param {Entrance} e @returns {Point[]} */
const beside = (map, e) => e.cells.flatMap((c) => [-1, 1].map((k) => ({ x: c.x + e.out.x * k, y: c.y + e.out.y * k }))).filter((p) => isWalkable(map, p));

/**
 * 通った入口の id。記録のない途中セーブ（START1 より前）では、両側とも見たことのある入口を通ったものとみなす。
 * @param {Pick<GameState, "map" | "seen" | "passed">} state
 * @returns {readonly number[]}
 */
export function passedEntrances({ map, seen, passed }) {
  const known = (/** @type {Point} */ p) => seen[toIndex(p, map.width)] === 1;
  return passed ?? entrances(map).filter((e) => e.cells.some(known) && beside(map, e).every(known)).map((e) => e.id);
}

/**
 * 見つけた入口。open はまだ通っていないか、toward は印の向き（知らない側。両側とも知っていれば部屋の外）。
 * @param {Pick<GameState, "map" | "seen" | "passed">} state
 * @returns {(Entrance & { open: boolean, toward: Point })[]}
 */
export function foundEntrances(state) {
  const { map, seen } = state;
  const known = (/** @type {Point} */ p) => seen[toIndex(p, map.width)] === 1;
  const passed = new Set(passedEntrances(state));
  return entrances(map).filter((e) => e.cells.some(known)).map((e) => {
    const outside = { x: e.at.x + e.out.x, y: e.at.y + e.out.y };
    const inside = { x: e.at.x - e.out.x, y: e.at.y - e.out.y };
    const back = known(outside) && !known(inside);
    return { ...e, open: !passed.has(e.id), toward: back ? { x: 0 - e.out.x, y: 0 - e.out.y } : e.out };
  });
}

/**
 * 1 手で通った入口を記録する。まっすぐ跳んだときは途中の入口も数える。draft を書き換える。
 * @param {GameState} draft
 * @param {Point} start 動く前の主人公の場所
 */
export function notePassed(draft, start) {
  const to = draft.player;
  const [dx, dy] = [to.x - start.x, to.y - start.y];
  const steps = dx === 0 || dy === 0 || Math.abs(dx) === Math.abs(dy) ? Math.max(Math.abs(dx), Math.abs(dy)) : 0;
  const line = Array.from({ length: steps + 1 }, (_, i) => ({ x: to.x - Math.sign(dx) * i, y: to.y - Math.sign(dy) * i }));
  const path = line.every((p) => isWalkable(draft.map, p)) ? line : line.slice(0, 1); // 壁を越えて飛んだら、着いたマスだけ
  const before = passedEntrances(draft);
  const fresh = entrances(draft.map).filter((e) => !before.includes(e.id) && path.some((p) => holds(e, p))).map((e) => e.id);
  if (fresh.length > 0 || !draft.passed) draft.passed = [...before, ...fresh];
}
