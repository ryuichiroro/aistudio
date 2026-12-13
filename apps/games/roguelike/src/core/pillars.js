// 風のボスの部屋に立つ柱（GD 105 章）: 立てる・片付ける・風下の陰のマス。柱の間そのマスは通れない（TILE.block）。乱数は使わない。
import { step } from "@kit/grid";
import { GALE } from "../data/bosses.js";
import { TILE } from "../data/dungeon.js";
import { distance } from "./body.js";
import { isWalkable, tileAt } from "./map.js";
import { doorways } from "./midboss-place.js";
import { isOccupied } from "./units.js";

/** @typedef {import("./reduce.js").GameState} GameState */
/** @typedef {import("@kit/grid").Point} Point */
/** @typedef {import("@kit/grid").Dir} Dir */

/**
 * 今立っている柱。
 * @param {GameState} state
 * @returns {Point[]}
 */
export function pillarsOf(state) {
  return (state.marks ?? []).filter((k) => k.kind === "pillar");
}

/**
 * ボス部屋の中ほどを囲む 4 か所に柱を立てる。駒・階段・入口のそばとは重ならないよう、近くのマスへずらす。draft を書き換える。
 * @param {GameState} draft
 */
export function raisePillars(draft) {
  const r = draft.bossRoom;
  if (!r) return;
  const doors = doorways(draft.map, r);
  /** @type {Point[]} */
  const inside = [];
  for (let y = r.y; y < r.y + r.h; y++) for (let x = r.x; x < r.x + r.w; x++) inside.push({ x, y });
  const dx = Math.max(1, Math.floor(r.w * GALE.insetX));
  const dy = Math.max(1, Math.floor(r.h * GALE.insetY));
  /** @type {Point[]} */
  const placed = [];
  for (const y of [r.y + dy, r.y + r.h - 1 - dy]) for (const x of [r.x + dx, r.x + r.w - 1 - dx]) {
    const at = inside.filter((p) => distance(p, { x, y }) <= 1 && tileAt(draft.map, p) === TILE.floor && !isOccupied(draft, p)
      && !doors.some((d) => distance(d, p) <= 1) && !placed.some((q) => distance(q, p) <= 1))
      .sort((a, b) => distance(a, { x, y }) - distance(b, { x, y }))[0];
    if (at) placed.push(at);
  }
  setTiles(draft, placed, TILE.block);
  draft.marks = placed.map((p) => ({ kind: "pillar", x: p.x, y: p.y, t: 0 }));
}

/**
 * 柱を全部片付けて、床に戻す。draft を書き換える。
 * @param {GameState} draft
 */
export function clearPillars(draft) {
  setTiles(draft, pillarsOf(draft), TILE.floor);
  draft.marks = (draft.marks ?? []).filter((k) => k.kind !== "pillar");
}

/**
 * dir へ吹く風をしのげるマス（柱の風下の GALE.shade マスまで。部屋の中の通れるマスだけ）。
 * @param {GameState} state
 * @param {Dir} dir
 * @returns {Point[]}
 */
export function shelterCells(state, dir) {
  /** @type {Point[]} */
  const cells = [];
  for (const pillar of pillarsOf(state)) {
    let p = step(pillar, dir);
    for (let i = 0; i < GALE.shade && isWalkable(state.map, p); i++, p = step(p, dir)) cells.push(p);
  }
  return cells;
}

/**
 * 舞い上がった風のボスが次の突風を知らせていれば、しのげるマス（なければ null）。
 * @param {GameState} state
 * @returns {Point[] | null}
 */
export function galeShelter(state) {
  const m = state.monsters.find((x) => x.aloft && x.wind);
  return m?.wind ? shelterCells(state, m.wind.dir) : null;
}

/**
 * マスの種類を変える（地図は前の state と共有しているので、写してから書く）。
 * @param {GameState} draft
 * @param {readonly Point[]} cells
 * @param {number} tile
 */
function setTiles(draft, cells, tile) {
  const tiles = draft.map.tiles.slice();
  for (const p of cells) tiles[p.y * draft.map.width + p.x] = tile;
  draft.map = { ...draft.map, tiles };
}
