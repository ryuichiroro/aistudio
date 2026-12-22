// まだ先がある所（GD 217 章）: 見えている床のうち、隣にまだ見ていない床がある所。地図の ＋・盤面の矢印・マスの名前は、すべてこの判定を使う。
import { DIRECTIONS, step, toIndex } from "@kit/grid";
import { WAYS } from "../data/first-steps.js";
import { distance } from "./body.js";
import { canStep, isWalkable } from "./map.js";
import { roomAt } from "./vision.js";

/** @typedef {import("./reduce.js").GameState} GameState */
/** @typedef {import("@kit/grid").Point} Point */
/** 先がある所 1 つ。at は印を出すマス、toward は先の向き @typedef {{ at: Point, toward: Point }} Way */

/**
 * まだ先がある所。続いたマス・同じ通路の両端・印が重なる近さのものは、主人公に近い 1 つにまとめる。先が残っていれば必ず 1 つ以上ある。
 * 1 歩先に床があるかだけを使い、その先の部屋・中ボス・階段は見ない。
 * @param {Pick<GameState, "map" | "seen" | "player">} state
 * @returns {Way[]}
 */
export function openWays(state) {
  const { map, player } = state;
  /** @type {(Way & { ends: Set<number> })[]} */
  const chosen = [];
  const groups = edgeGroups(state).map((cells) => ({ cells, at: middleOf(cells) })).sort((a, b) => distance(a.at, player) - distance(b.at, player));
  for (const { cells, at } of groups) {
    const own = new Set(cells.map((c) => toIndex(c, map.width)));
    if (chosen.some((w) => distance(w.at, at) < WAYS.spacing || [...own].some((i) => w.ends.has(i)))) continue;
    const toward = beyond(state, at)[0];
    chosen.push({ at, toward: { x: toward.x - at.x, y: toward.y - at.y }, ends: farEnds(state, cells) });
  }
  return chosen.map(({ at, toward }) => ({ at, toward }));
}

/** p から 1 歩で行ける、まだ見ていない床（縦横が先） @param {Pick<GameState, "map" | "seen">} state @param {Point} p @returns {Point[]} */
function beyond({ map, seen }, p) {
  const next = DIRECTIONS.map((d) => step(p, d)).filter((q) => canStep(map, p, q) && seen[toIndex(q, map.width)] !== 1);
  return next.sort((a, b) => Number(a.x !== p.x && a.y !== p.y) - Number(b.x !== p.x && b.y !== p.y));
}

/** 先がある見えている床を、隣り合うものどうしでまとめる @param {Pick<GameState, "map" | "seen">} state @returns {Point[][]} */
function edgeGroups(state) {
  const { width, tiles } = state.map;
  /** @type {Map<number, Point>} */
  const left = new Map();
  for (let i = 0; i < tiles.length; i++) {
    if (state.seen[i] !== 1) continue;
    const p = { x: i % width, y: Math.floor(i / width) };
    if (isWalkable(state.map, p) && beyond(state, p).length > 0) left.set(i, p);
  }
  /** @type {Point[][]} */
  const groups = [];
  for (const [i, first] of left) {
    left.delete(i);
    const group = [first];
    for (const p of group) for (const d of DIRECTIONS) {
      const k = toIndex(step(p, d), width);
      const q = left.get(k);
      if (q && distance(p, q) === 1) { left.delete(k); group.push(q); }
    }
    groups.push(group);
  }
  return groups;
}

/** まとまりの真ん中に一番近いマス @param {readonly Point[]} cells @returns {Point} */
function middleOf(cells) {
  const [x, y] = [cells.reduce((n, c) => n + c.x, 0) / cells.length, cells.reduce((n, c) => n + c.y, 0) / cells.length];
  const off = (/** @type {Point} */ c) => (c.x - x) ** 2 + (c.y - y) ** 2;
  return cells.reduce((best, c) => (off(c) < off(best) ? c : best));
}

/**
 * from から、見ていない通路だけをたどって出られる、見えている床の添字（同じ通路の反対の端）。部屋は通り抜けない。分かれ道の先は WAYS.short 歩まで。
 * @param {Pick<GameState, "map" | "seen">} state
 * @param {readonly Point[]} from
 * @returns {Set<number>}
 */
function farEnds(state, from) {
  const { map, seen } = state;
  const passage = (/** @type {Point} */ p) => isWalkable(map, p) && !roomAt(map, p);
  /** @type {Set<number>} */
  const ends = new Set();
  /** @type {Map<number, boolean>} 訪れたマス → 分かれ道を通ったか */
  const visited = new Map();
  let edge = from.flatMap((p) => beyond(state, p)).map((p) => ({ p, forked: false }));
  for (let steps = 1; edge.length > 0; steps++) {
    /** @type {typeof edge} */
    const next = [];
    for (const { p, forked } of edge) {
      const i = toIndex(p, map.width);
      if (!passage(p) || visited.get(i) === false || (forked && (visited.has(i) || steps > WAYS.short))) continue;
      visited.set(i, forked);
      const around = DIRECTIONS.map((d) => step(p, d)).filter((q) => canStep(map, p, q));
      const fork = forked || around.filter((q) => (q.x === p.x || q.y === p.y) && passage(q)).length > 2;
      for (const q of around) {
        const k = toIndex(q, map.width);
        if (seen[k] === 1) ends.add(k);
        else next.push({ p: q, forked: fork });
      }
    }
    edge = next;
  }
  return ends;
}
