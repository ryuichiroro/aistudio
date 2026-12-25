// 中ボスの技などの役割（GD 275・276 章）: 技ごとに持たせる項目の説明と、使う側で変わる形、ログの文。数値は各技（data/skills.js）に書き、効き方は core/skill-extras.js。

/**
 * 役割の項目。どれも技ごとに 1 つずつ、data/skills.js の技に書く。
 * @typedef {object} RoleFields
 * @property {number} [bump] 押した相手が壁か駒にぶつかったときに、足を止めるターン数（仲間と敵が使う push の攻撃）
 * @property {number} [pincer] 相手をはさんで反対側のマスに味方がいるときの威力（power の代わり）
 * @property {{ buff: { atk: number, def: number }, range: number, turns: number }} [brace] 使ったあと、自分と range マス以内の味方の能力を上げる（攻撃）
 * @property {{ ail: import("./skills.js").Ailment, power: number }} [versus] 相手が ail にかかっているときの威力（power の代わり。敵が使っても働く）
 * @property {{ threat: number, range: number }} [trade] 当てたあと、threat マス以内に相手がいれば、range マス以内の、自分より HP の割合が高い味方と場所を入れ替える（主人公は除く）
 * @property {number} [foeTurns] 敵が使ったときの状態異常のターン数（無ければ turns）。敵がかけたものはそのターンの終わりにも 1 減るので、1 では何も起きない
 * @property {{ range?: number, turns?: number, all?: boolean }} [forAlly] 仲間が使うときだけ替わる項目
 */

/**
 * 仲間が使うときの形（forAlly を重ねる。無ければそのまま）。
 * @param {Readonly<import("./skills.js").Skill>} skill
 * @returns {Readonly<import("./skills.js").Skill>}
 */
export function allyForm(skill) {
  return skill.forAlly ? { ...skill, ...skill.forAlly } : skill;
}

/** ログの文 */
export const ROLE_TEXT = Object.freeze({
  /** @param {string} user @param {string} friend */
  traded: (user, friend) => `${user}は${friend}と入れ替わった！`,
});
