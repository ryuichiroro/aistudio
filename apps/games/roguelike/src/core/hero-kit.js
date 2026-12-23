// 主人公ごとの戦い方（GD 249 章）のうち、特性と弱点のダメージの倍率、専用技の枠。値は data/heroes.js。state.hero がない前の途中セーブでは何も起きない。
import { heroKit } from "../data/heroes.js";
import { skillById } from "../data/skills.js";
import { allyReaches } from "./ally-support.js";
import { distance } from "./body.js";

/** @typedef {import("./reduce.js").GameState} GameState */
/** @typedef {import("./monster.js").Monster} Monster */

/**
 * 今いる場所から foe に攻撃が届く仲間の数（隣か、味方越しの援護）。眠っている仲間と、作戦が「ついてきて」の仲間は数えない。離れて撃つ技も数えない。
 * @param {GameState} state
 * @param {Monster} foe
 * @returns {number}
 */
export function backersOf(state, foe) {
  return state.allies.filter((a) => a.hp > 0 && a.ail.sleep <= 0 && a.tactic !== "follow" && allyReaches(state, a, foe)).length;
}

/**
 * 主人公が敵に当てたときの、特性と弱点によるダメージの倍率。主人公以外と、戦い方のない主人公は 1。partyDamage だけが呼ぶ（追い打ちと巻き込みは、掛けたあとのダメージから計算される）。
 * @param {GameState} state
 * @param {object} unit 攻撃した者
 * @param {Monster} foe
 * @param {Readonly<import("../data/skills.js").Skill>} [skill] 通常の攻撃なら省く
 * @param {{ backers?: number }} [result] 届く仲間の数（1 以上のとき）を攻撃の事実に渡すための出力先
 * @returns {number}
 */
export function heroKitRate(state, unit, foe, skill, result) {
  const kit = unit === state.player ? heroKit(state.hero) : null;
  if (!kit) return 1;
  const { assist } = kit.trait;
  const { farSkill, attack } = kit.weak;
  const company = state.allies.some((a) => a.hp > 0); // 弱点は、仲間がいる間だけ
  const backers = assist ? Math.min(assist.max, backersOf(state, foe)) : 0;
  if (result && backers > 0) result.backers = backers;
  const far = farSkill && skill && !skill.stepIn && company && distance(state.player, foe) >= farSkill.from;
  return (1 + (assist?.rate ?? 0) * backers) * (far ? farSkill.rate : 1) * (attack && company ? attack.rate : 1);
}

/**
 * 入れ替えで忘れられる枠の番号（専用技を除く）。選ぶ画面の並びも、この順。
 * @param {readonly { id: string }[]} skills
 * @returns {number[]}
 */
export function forgetSlots(skills) {
  return skills.flatMap((s, i) => (skillById(s.id).heroOnly ? [] : [i]));
}
