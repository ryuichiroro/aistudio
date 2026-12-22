// 味方越しの援護の相手（GD 160・224 章）: 一直線の列と、部屋の外の曲がった列。乱数は使わない。
import { ALLY_MOVE } from "../data/rules.js";
import { canReach, cellsOf, covers } from "./body.js";
import { allyMayHit } from "./combo.js";
import { canStep } from "./map.js";
import { roomAt } from "./vision.js";

/** @typedef {import("./reduce.js").GameState} GameState */
/** @typedef {import("./monster.js").Monster} Monster */
/** @typedef {import("./monster.js").Ally} Ally */
/** @typedef {import("@kit/grid").Point} Point */

/**
 * 直線上で途中がすべて味方なら最も近い援護対象を返す。
 * @param {GameState} state
 * @param {Point} a
 * @param {Ally} [except] 間の味方に数えない仲間（これから動く本人）
 * @returns {Monster | null}
 */
export function supportTarget(state, a, except) {
  const foes = state.monsters.filter(allyMayHit);
  for (let range = 2; range <= ALLY_MOVE.supportRows.length + 1; range++) {
    for (const m of foes) for (const c of cellsOf(m)) {
      const dx = (c.x - a.x) / range;
      const dy = (c.y - a.y) / range;
      if (!Number.isInteger(dx) || !Number.isInteger(dy) || Math.max(Math.abs(dx), Math.abs(dy)) !== 1) continue;
      let from = a;
      for (let step = 1; step <= range; step++) {
        const p = { x: from.x + dx, y: from.y + dy };
        if (!canStep(state.map, from, p)) break;
        if (step === range) return m;
        if (!covers(state.player, p) && !state.allies.some((o) => o !== except && covers(o, p))) break;
        from = p;
      }
    }
  }
  return null;
}

/**
 * 曲がった列の援護: 部屋の外の a から、隣り合う味方（主人公か仲間）を supportRows の数までたどり、その味方が攻撃できる敵を返す。少ない数でたどれる相手が先。壁の角を挟む斜めは通さない。
 * @param {GameState} state
 * @param {Ally} a
 * @returns {{ foe: Monster, over: number } | null} over は越える味方の数
 */
export function chainSupport(state, a) {
  if (roomAt(state.map, a)) return null;
  const foes = state.monsters.filter(allyMayHit);
  /** @type {Point[]} */
  let rest = [state.player, ...state.allies.filter((o) => o !== a)];
  /** @type {Point[]} */
  let ends = [a];
  for (let over = 1; over <= ALLY_MOVE.supportRows.length; over++) {
    const next = rest.filter((o) => ends.some((e) => canReach(state.map, e, o)));
    const foe = foes.find((m) => next.some((o) => canReach(state.map, o, m)));
    if (foe) return { foe, over };
    rest = rest.filter((o) => !next.includes(o));
    ends = next;
  }
  return null;
}
