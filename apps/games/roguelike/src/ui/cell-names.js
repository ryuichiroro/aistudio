// マスのツールチップ（GD 27.2）: そのマスにあるものの名前。見えているマスは敵・仲間・アイテムも、見たことのあるマスは墓・階段・飾りだけ。DOM を使わない。
import { inBounds, toIndex } from "@kit/grid";
import { covers } from "../core/body.js";
import { partyView } from "../core/vision.js";
import { monsterName } from "../core/monster.js";
import { stairsSealed } from "../core/units.js";
import { itemById, withCount } from "../data/items.js";
import { TILE } from "../data/dungeon.js";
import { BOARD_TEXT } from "../data/board-view.js";
import { graveAt } from "../core/graves.js";
import { effectChip, unitEffects } from "./effects.js";
import { decoAt } from "./scenery.js";

/** @typedef {import("../core/reduce.js").GameState} GameState */
/** @typedef {import("@kit/grid").Point} Point */

/**
 * cell にあるものの名前（上から 敵・仲間・アイテム・墓・宝箱・階段・飾り）。見たことのないマス・何もないマスは空。敵と仲間の一時的な効果（GD 62 章）は名前の次の行。主人公は出さない。
 * ボス部屋の中は景色の飾りを描かないので、飾りの名前も出さない。
 * @param {GameState} state
 * @param {Point} cell
 * @returns {string[]}
 */
export function cellNames(state, cell) {
  const { map } = state;
  if (!inBounds(cell, map.width, map.height)) return [];
  const i = toIndex(cell, map.width);
  const visible = partyView(state).includes(i);
  const at = (/** @type {import("../core/body.js").Body} */ u) => covers(u, cell);
  if (!visible && state.seen[i] !== 1 && !state.allies.some(at)) return [];
  /** @type {string[]} */
  const names = [];
  const effects = (/** @type {import("../core/monster.js").Monster} */ u) => { const list = unitEffects(state, u); if (list.length > 0) names.push(`　${list.map(effectChip).join("・")}`); };
  if (visible) {
    for (const m of state.monsters) if (at(m)) {
      names.push(m.disguised ? BOARD_TEXT.disguised : m.under ? BOARD_TEXT.burrowed : m.dormant ? BOARD_TEXT.sleeping(monsterName(m)) : m.locked ? BOARD_TEXT.guarded(monsterName(m)) : m.armor ? BOARD_TEXT.armored(monsterName(m), m.armor) : m.fuse ? BOARD_TEXT.lit(monsterName(m), m.fuse) : m.stance ? BOARD_TEXT.stance(monsterName(m)) : m.mask ? BOARD_TEXT.mask[m.mask](monsterName(m)) : monsterName(m));
      if (m.vinnagiForm === 2 && (m.vinnagiDefDown ?? 0) > 0) names.push(BOARD_TEXT.exposedStar);
      if (!m.disguised && !m.under) effects(m);
    }
    for (const k of state.marks ?? []) if (at(k)) names.push(BOARD_TEXT[k.kind]);
    if (map.tiles[i] === TILE.icePillar) names.push(BOARD_TEXT.icePillar);
    if (state.vinnagi?.water.some(at)) names.push(BOARD_TEXT.waterPuddle);
    if (state.vinnagi?.fire.some(at)) names.push(BOARD_TEXT.burningTile);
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
  const deco = inBossRoom(state, cell) ? null : decoAt(state.theme, tile, cell.x, cell.y);
  if (deco) names.push(deco.label);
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
