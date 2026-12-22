// 計測の条件（balance.js の 4 つ目）。仲間のクラスのロック（GD 220 章）の影響を、部分ごとに切り分けるために使う。
import { lockClasses } from "../src/core/class-lock.js";
import { RECRUIT } from "../src/data/rules.js";

/** @typedef {import("../src/core/reduce.js").GameState} GameState */
/** @typedef {import("../src/core/reduce.js").Action} Action */
/**
 * locked はまっさらな保存データと同じ。noClass・sure・noClassSure は解放済みに、3 体そろうまでの「クラスなし」「ふつうの敵は必ず申し出る」だけを足したもの。
 * locked と noClassSure の差が、スキルの選択を後に回す分になる
 * @typedef {"open" | "locked" | "noClass" | "sure" | "noClassSure"} Condition
 */

/** @type {readonly Condition[]} */
export const CONDITIONS = Object.freeze(/** @type {const} */ (["open", "locked", "noClass", "sure", "noClassSure"]));

/** ターンを進める行動。この間は classLocked を立てない（申し出の確率とスキルの候補も変わるため） */
const TURNS = ["move", "attack", "wait", "skill", "use", "descend", "equip"];

/** 始める前の冒険に条件を付ける @param {GameState} state @param {Condition} condition @returns {GameState} */
export const startWith = (state, condition) => (condition === "locked" ? lockClasses(state) : state);

/**
 * 1 手の間だけ効く条件を付ける。full は枠いっぱいそろったことがあるか（そろったら解放済みと同じ）。
 * 「必ず申し出る」は、なつき団子の印（charm）を毎ターン立てて代える。
 * @param {GameState} state
 * @param {Action} action
 * @param {Condition} condition
 * @param {boolean} full
 * @returns {GameState}
 */
export function during(state, action, condition, full) {
  if (full || condition === "open" || condition === "locked") return state;
  if (TURNS.includes(action.type)) return condition === "noClass" ? state : { ...state, charm: true };
  return condition === "sure" ? state : { ...state, classLocked: true };
}

/**
 * during で付けた印を外す。
 * @param {GameState} state
 * @param {Condition} condition
 * @returns {GameState}
 */
export function settle(state, condition) {
  if (condition === "open" || condition === "locked" || (!state.classLocked && !state.charm)) return state;
  const { classLocked: _, charm: __, ...rest } = state;
  return rest;
}

/** 枠いっぱいそろったか @param {GameState} state */
export const isFull = (state) => state.allies.length >= RECRUIT.maxAllies;
