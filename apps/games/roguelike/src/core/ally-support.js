// 味方越しの援護の相手（GD 160・224 章）: 一直線の列と、部屋の外の曲がった列。乱数は使わない。
import { ALLY_MOVE } from "../data/rules.js";
import { canReach, cellsOf, covers } from "./body.js";
import { allyMayHit } from "./combo.js";
import { quarryOf } from "./quarry.js";
import { canStep } from "./map.js";
import { roomAt } from "./vision.js";

/** @typedef {import("./reduce.js").GameState} GameState */
/** @typedef {import("./monster.js").Monster} Monster */
/** @typedef {import("./monster.js").Ally} Ally */
/** @typedef {import("@kit/grid").Point} Point */

/**
 * a が今いるマスから foe に攻撃が届くか: 隣で攻撃できるか、味方越しに援護できる（一直線と、部屋の外の曲がった列）。位置だけで決め、眠っている敵にも届く（GD 249 章）。
 * @param {GameState} state
 * @param {Ally} a
 * @param {Monster} foe
 * @returns {boolean}
 */
export function allyReaches(state, a, foe) {
  return canReach(state.map, a, foe) || lineTarget(state, a, [foe]) !== null || chainTarget(state, a, [foe]) !== null;
}

/**
 * 直線上で途中がすべて味方なら最も近い援護対象を返す。けしかけた敵に届くなら、それを先に。
 * @param {GameState} state
 * @param {Point} a
 * @param {Ally} [except] 間の味方に数えない仲間（これから動く本人）
 * @returns {Monster | null}
 */
export function supportTarget(state, a, except) {
  const quarry = quarryOf(state);
  return (quarry && lineTarget(state, a, [quarry], except)) ?? lineTarget(state, a, state.monsters.filter(allyMayHit), except);
}

/** 一直線の列で届く、foes のうち最も近い敵 @param {GameState} state @param {Point} a @param {readonly Monster[]} foes @param {Ally} [except] @returns {Monster | null} */
function lineTarget(state, a, foes, except) {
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
  const quarry = quarryOf(state);
  return (quarry && chainTarget(state, a, [quarry])) ?? chainTarget(state, a, state.monsters.filter(allyMayHit));
}

/** 曲がった列で届く、foes のうち越える味方の少ない敵 @param {GameState} state @param {Ally} a @param {readonly Monster[]} foes @returns {{ foe: Monster, over: number } | null} */
function chainTarget(state, a, foes) {
  if (roomAt(state.map, a)) return null;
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
