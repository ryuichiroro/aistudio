// 仲間が危ないときの知らせと、倒れた原因（GD 216 章）。
import { ALLY_DANGER, ALLY_DANGER_TEXT, DOWN_CAUSE } from "../data/ally-danger.js";
import { skillById } from "../data/skills.js";
import { allyPower } from "./effective.js";
import { pushEvent, pushLog } from "./log.js";
import { monsterName } from "./monster.js";
import { unitName } from "./unit-name.js";

/** @typedef {import("./reduce.js").GameState} GameState */
/** 倒れた原因。by は打った者の id、name はその名前（毒と炎上にはない）、skill は技の id @typedef {{ how: "attack" | "skill" | "omen" | "counter" | "poison" | "burn", by?: number, name?: string, skill?: string }} DownCause */

/**
 * m が打った、という原因を作る（hurtParty に渡す）。
 * @param {import("./monster.js").Monster} m
 * @param {"attack" | "omen" | "counter"} how
 * @returns {DownCause}
 */
export function blame(m, how) {
  return { how, by: m.id, name: monsterName(m) };
}

/**
 * m が技 skill で打った、という原因を作る。
 * @param {import("./monster.js").Monster} m
 * @param {string} skill 技の id
 * @returns {DownCause}
 */
export function blameSkill(m, skill) {
  return { how: "skill", by: m.id, name: monsterName(m), skill };
}

/**
 * 原因の文（例: ハラツヅミ◆の「腹打ち」）。
 * @param {DownCause} cause
 * @returns {string}
 */
export function causeText(cause) {
  const name = cause.name ?? "";
  if (cause.how === "poison" || cause.how === "burn") return DOWN_CAUSE[cause.how];
  return cause.how === "skill" ? DOWN_CAUSE.skill(name, skillById(cause.skill ?? "").name) : DOWN_CAUSE[cause.how](name);
}

/**
 * ターンの終わりに、HP が ALLY_DANGER.ratio 以下になった仲間を 1 回だけ知らせる（ログと allyDanger の事実）。知らせたことは warned に残し、clear を超えて戻ったら消す。
 * @param {GameState} draft
 */
export function watchAllies(draft) {
  for (const a of draft.allies) {
    const max = allyPower(a).hp;
    if (a.warned && a.hp > max * ALLY_DANGER.clear) delete a.warned;
    if (a.warned || a.hp > max * ALLY_DANGER.ratio) continue;
    a.warned = true;
    pushLog(draft, ALLY_DANGER_TEXT.log(unitName(draft, a), a.hp, max));
    pushEvent(draft, { kind: "allyDanger", id: a.id });
  }
}
