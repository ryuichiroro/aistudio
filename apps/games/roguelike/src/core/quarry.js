// けしかけた敵（GD 249.4）: 仲間が優先して狙い、与えるダメージが増える相手。state.quarry に 1 体だけ持つ。値は data/heroes.js の専用技（kind が incite）。
import { HERO_KIT_TEXT } from "../data/heroes.js";
import { distance } from "./body.js";
import { allyMayHit } from "./combo.js";
import { pushLog } from "./log.js";
import { unitName } from "./unit-name.js";
import { heroSight } from "./vision.js";

/** @typedef {import("./reduce.js").GameState} GameState */
/** @typedef {import("./monster.js").Monster} Monster */
/** けしかけた敵の id、残りのターン数、仲間のダメージに足す割合 @typedef {Readonly<{ id: number, turns: number, rate: number }>} Quarry */

/**
 * 仲間が今狙うべき、けしかけた敵。いないか、仲間が攻撃してはいけない間（眠り・反撃の構えなど）は null。
 * @param {Pick<GameState, "quarry" | "monsters">} state
 * @returns {Monster | null}
 */
export function quarryOf({ quarry, monsters }) {
  return (quarry && monsters.find((m) => m.id === quarry.id && allyMayHit(m))) || null;
}

/**
 * けしかけた敵がいれば先頭にした並び。ほかの順は変えない。
 * @template {object} T
 * @param {GameState} state
 * @param {T[]} foes
 * @returns {T[]}
 */
export function quarryFirst(state, foes) {
  const first = foes.find((m) => /** @type {object} */ (m) === quarryOf(state));
  return first ? [first, ...foes.filter((m) => m !== first)] : foes;
}

/**
 * けしかけられる敵: range 以内の見えている敵のうち、仲間が攻撃してよいもの（主人公に近い順）。仲間が 1 体もいなければ空。
 * @param {GameState} state
 * @param {number} range
 * @returns {Monster[]}
 */
export function inciteFoes(state, range) {
  if (state.allies.length === 0) return [];
  const away = (/** @type {Monster} */ m) => distance(state.player, m);
  return state.monsters.filter(heroSight(state)).filter((m) => allyMayHit(m) && away(m) <= range).sort((a, b) => away(a) - away(b));
}

/**
 * 敵 foe にけしかける。前の相手とは入れ替わり、撤退中なら撤退を終える。
 * @param {GameState} draft
 * @param {Monster} foe
 * @param {Readonly<import("../data/skills.js").Skill>} skill
 */
export function incite(draft, foe, skill) {
  draft.quarry = { id: foe.id, turns: skill.turns ?? 1, rate: skill.incite ?? 0 };
  draft.retreat = { streak: 0, turns: 0 };
  pushLog(draft, HERO_KIT_TEXT.incited(unitName(draft, foe), skill.turns ?? 1));
}

/** ターンの終わりに残りを 1 減らす。切れたか、相手がもういなければ消す @param {GameState} draft */
export function tickQuarry(draft) {
  const { quarry } = draft;
  if (!quarry) return;
  if (quarry.turns > 1 && draft.monsters.some((m) => m.id === quarry.id)) draft.quarry = { ...quarry, turns: quarry.turns - 1 };
  else delete draft.quarry;
}
