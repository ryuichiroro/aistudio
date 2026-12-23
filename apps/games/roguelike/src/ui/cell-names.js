// マスのツールチップ（GD 27.2）: そのマスにあるものの名前。見えているマスは敵・仲間・アイテムも、見たことのあるマスは墓・階段・飾りだけ。DOM を使わない。
import { inBounds, toIndex } from "@kit/grid";
import { covers, sizeOf } from "../core/body.js";
import { partyView } from "../core/vision.js";
import { monsterName } from "../core/monster.js";
import { stairsSealed } from "../core/units.js";
import { itemById, withCount } from "../data/items.js";
import { TILE } from "../data/dungeon.js";
import { BOARD_TEXT } from "../data/board-view.js";
import { foundEntrances } from "../core/entrances.js";
import { graveAt } from "../core/graves.js";
import { effectBriefs } from "./effects.js";
import { decoAt } from "./scenery.js";

/** @typedef {import("../core/reduce.js").GameState} GameState */
/** @typedef {import("@kit/grid").Point} Point */

/**
 * cell にあるものの名前（上から 敵・仲間・アイテム・墓・宝箱・階段・飾り）。見たことのないマス・何もないマスは空。敵と仲間の一時的な効果（GD 62 章）は、名前の次の行から 1 つずつ。主人公は出さない。
 * ボス部屋の中は景色の飾りを描かないので、飾りの名前も出さない。
 * @param {GameState} state
 * @param {Point} cell
 * @param {number | null} [open] メニューを開いている敵の id。その敵のマスでは何も出さない（同じことをメニューに出している。GD 240 章）
 * @returns {string[]}
 */
export function cellNames(state, cell, open = null) {
  if (open !== null && state.monsters.some((m) => m.id === open && covers(m, cell))) return [];
  const names = thingNames(state, cell);
  const { map } = state;
  if (names === null) return [];
  const deco = inBossRoom(state, cell) ? null : decoAt(state.theme, map.tiles[toIndex(cell, map.width)], cell.x, cell.y);
  return deco ? [...names, deco.label] : names;
}

/**
 * 敵の名前。鎧や構えなどの様子があれば、括弧で続ける。
 * @param {import("../core/monster.js").Monster} m
 * @returns {string}
 */
export function foeLabel(m) {
  const name = monsterName(m);
  if (m.disguised) return BOARD_TEXT.disguised;
  if (m.under) return BOARD_TEXT.burrowed;
  if (m.dormant) return BOARD_TEXT.sleeping(name);
  if (m.locked) return BOARD_TEXT.guarded(name);
  if (m.armor) return BOARD_TEXT.armored(name, m.armor);
  if (m.fuse) return BOARD_TEXT.lit(name, m.fuse);
  if (m.stance) return BOARD_TEXT.stance(name);
  return m.mask ? BOARD_TEXT.mask[m.mask](name) : name;
}

/**
 * 敵のメニューの、名前の下に出す行（GD 240 章）: 様子（名前だけのときと、対処まで別に出す構えは除く）、一時的な効果、同じマスにあるもの。盤面の名前の札にだけ出ることがないようにする。
 * @param {GameState} state
 * @param {import("../core/monster.js").Monster} m
 * @returns {string[]}
 */
export function foeNotes(state, m) {
  const n = sizeOf(m);
  const others = { ...state, monsters: [] };
  const under = Array.from({ length: n * n }, (_, i) => thingNames(others, { x: m.x + (i % n), y: m.y + Math.floor(i / n) }) ?? []).flat();
  const label = foeLabel(m);
  return [...(label === monsterName(m) || m.stance ? [] : [label]), ...effectBriefs(state, m), ...[...new Set(under)].map(BOARD_TEXT.sameCell)];
}

/** 飾りのほかの、マスにあるものの名前。見たことのないマスは null @param {GameState} state @param {Point} cell @returns {string[] | null} */
function thingNames(state, cell) {
  const { map } = state;
  if (!inBounds(cell, map.width, map.height)) return null;
  const i = toIndex(cell, map.width);
  const visible = partyView(state).includes(i);
  const at = (/** @type {import("../core/body.js").Body} */ u) => covers(u, cell);
  if (!visible && state.seen[i] !== 1 && !state.allies.some(at)) return null;
  /** @type {string[]} */
  const names = [];
  const effects = (/** @type {import("../core/monster.js").Monster} */ u) => names.push(...effectBriefs(state, u).map((line) => `　${line}`));
  if (visible) {
    for (const m of state.monsters) if (at(m)) {
      names.push(foeLabel(m));
      if (!m.disguised && !m.under) effects(m);
    }
    for (const k of state.marks ?? []) if (at(k)) names.push(BOARD_TEXT[k.kind]);
    for (const it of state.items) if (at(it)) names.push(withCount(itemById(it.kind).name, it.n ?? 1));
  }
  for (const a of state.allies) if (at(a)) { names.push(BOARD_TEXT.ally(monsterName(a))); effects(a); } // 仲間はいつも見える（GD 76 章）
  const grave = graveAt(state, cell);
  if (grave) names.push(BOARD_TEXT.grave(grave.name));
  if (state.chests?.some(at)) names.push(BOARD_TEXT.chest);
  const n = (state.waypoints ?? []).findIndex(at);
  const w = state.waypoints?.[n];
  if (w) names.push(BOARD_TEXT.waypoint(n + 1, w.lit, w.used === true));
  const tile = map.tiles[i];
  if (tile === TILE.stairs) names.push(stairsSealed(state) ? BOARD_TEXT.stairsSealed : BOARD_TEXT.stairs);
  const way = foundEntrances(state).find((e) => e.cells.some((c) => c.x === cell.x && c.y === cell.y));
  if (way) names.push(BOARD_TEXT.entrance(way.open));
  return names;
}

/**
 * ボス部屋の絵で描くマス（部屋とそれを囲む壁の輪）か。
 * @param {GameState} state
 * @param {Point} p
 * @returns {boolean}
 */
function inBossRoom(state, p) {
  const r = state.bossRoom;
  return r !== null && r !== undefined && p.x >= r.x - 1 && p.x <= r.x + r.w && p.y >= r.y - 1 && p.y <= r.y + r.h;
}
