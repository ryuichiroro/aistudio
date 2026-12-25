// 技の説明に、表示するときに足す文（GD 262 章）と、中ボス・大ボスにかかる状態異常のターン数。

/** @typedef {Readonly<import("./skills.js").Skill>} Skill */

/**
 * 中ボス・大ボスにかかる状態異常のターン数: strongTurns があればその値、なければ半分（切り上げ、最低 1）。炎上はこれを使わず、いつも BURN.turns。
 * @param {Skill} skill
 * @returns {number}
 */
export function strongAilTurns(skill) {
  return skill.strongTurns ?? Math.max(1, Math.ceil((skill.turns ?? 1) / 2));
}

/**
 * 画面に出す技の説明。strongTurns のない状態異常の技には、中ボス・大ボスへのターン数を足す（炎上と、中ボス・ボスに効かない魅了は除く。strongTurns のある技は desc に書いてある）。
 * @param {Pick<Skill, "desc" | "ail" | "turns" | "strongTurns">} skill
 * @returns {string}
 */
export function skillDesc(skill) {
  if (!skill.ail || skill.ail === "burn" || skill.ail === "enchant" || skill.strongTurns !== undefined) return skill.desc;
  return `${skill.desc}。中ボス・ボスは ${strongAilTurns(/** @type {Skill} */ (skill))} ターン`;
}
