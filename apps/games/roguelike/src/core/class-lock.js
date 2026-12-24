// クラスのロックと解放（GD 220 章）。state.classLocked があればロック中（なければ解放済み）。draft を書き換える。
import { CLASS_TEXT } from "../data/classes.js";
import { RECRUIT } from "../data/rules.js";
import { queueClass } from "./choices.js";
import { allyPower } from "./effective.js";
import { pushLog } from "./log.js";

/** @typedef {import("./reduce.js").GameState} GameState */
/** @typedef {import("./monster.js").Ally} Ally */

/**
 * クラスがロックされた冒険にした state（始める前に使う）。最初からいる仲間のクラス選びも取り消す。
 * @param {GameState} state
 * @returns {GameState}
 */
export function lockClasses(state) {
  return { ...state, classLocked: true, ...(state.allyPick?.kind === "class" ? { allyPick: null } : {}) };
}

/**
 * クラスを解放し、クラスのない仲間を並び順に選択待ちへ入れる（中ボスに飲まれている仲間は、戻ってから選ぶ）。HP は今の割合のまま、選んだクラスの最大に合わせる。
 * @param {GameState} draft
 */
export function unlockClasses(draft) {
  delete draft.classLocked;
  for (const ally of draft.allies) {
    if (!ally.role) queueClass(draft, { who: ally.id, kind: "class", unlock: true, rate: ally.hp / allyPower(ally).hp, initialHp: ally.hp });
  }
  for (const m of draft.monsters) {
    if (m.swallowed && !m.swallowed.ally.role) m.swallowed = { ...m.swallowed, ally: { ...m.swallowed.ally, lateClass: true } };
  }
}

/**
 * 飲まれていた仲間が隊に戻ったあと: 戻って枠いっぱいになったら解放し、飲まれている間に解放されていたならクラスを尋ねる。
 * @param {GameState} draft
 * @param {Ally} ally 戻った仲間（draft.allies にいる）
 */
export function rejoinClass(draft, ally) {
  const late = ally.lateClass;
  delete ally.lateClass;
  if (late || partyReady(draft)) unlockClasses(draft);
}

/** ロック中に枠いっぱいそろったか @param {GameState} draft */
const partyReady = (draft) => draft.classLocked === true && draft.allies.length >= RECRUIT.maxAllies;

/**
 * 加入・復活した仲間（もう draft.allies にいる）のクラスを尋ねる。ロック中は尋ねず、加入なら残りの数をログに出し、枠いっぱいになったら解放する。
 * @param {GameState} draft
 * @param {import("./choices.js").ClassPick} pick
 */
export function askClass(draft, pick) {
  if (!draft.classLocked) { queueClass(draft, pick); return; }
  const left = RECRUIT.maxAllies - draft.allies.length;
  if (left > 0 && pick.rate === undefined) pushLog(draft, CLASS_TEXT.locked(RECRUIT.maxAllies, left));
  if (partyReady(draft)) unlockClasses(draft);
}

/**
 * 解放した直後の選択なら、何体目か（step）と全部の数（all）。違えば null。
 * @param {Pick<GameState, "allies" | "allyPick" | "classQueue">} state
 * @returns {{ step: number, all: number } | null}
 */
export function unlockStep({ allies, allyPick, classQueue }) {
  if (allyPick?.kind !== "class" || !allyPick.unlock) return null;
  const left = 1 + (classQueue ?? []).filter((p) => p.unlock && allies.some((a) => a.id === p.who)).length;
  return { step: allies.length - left + 1, all: allies.length };
}
