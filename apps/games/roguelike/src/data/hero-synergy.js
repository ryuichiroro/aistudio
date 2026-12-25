// 主人公の技とパッシブの相性（GD 165 章）。主人公が使うときだけ働く。仲間や敵が同じ技を使っても変わらない。
// 相性は印（Tag）で決まる: gives 作る状況 / wants 活かす状況。同じ印の gives と wants を持つ技・パッシブどうしが「好相性」。動きは core/hero-synergy.js。
import { skillDesc } from "./skill-desc.js";

/**
 * @typedef {"poison" | "bind" | "sleep" | "haze" | "burn" | "guard" | "far" | "push" | "heal" | "strike"} Tag 毒・足止め・眠り（ひるみ）・かすみ・炎上・防御アップ・離れた敵・押し出し・回復・大技
 * @typedef {object} Synergy
 * @property {readonly Tag[]} [gives]
 * @property {readonly Tag[]} [wants]
 * @property {"poison" | "haze" | "guard" | "ails" | "far"} [when] ダメージが上がる条件: 敵が毒・かすみ / 自分の防御が上がっている / 敵の状態異常の種類の数だけ / 敵が離れているほど
 * @property {number} [rate] 条件を満たすと足す割合（ails・far は 1 つごと）
 * @property {number} [most] ails・far で数える上限
 * @property {number} [drainUp] 状態異常の敵からの吸収に掛ける倍率
 * @property {number} [spread] 当てた敵のだれかが毒なら、まだ毒でない敵も毒にするターン数
 * @property {number} [bump] 押した敵が壁や駒にぶつかったときの足止めのターン数
 * @property {number} [rush] 使うと、ほかの攻撃の技の待ちをこのターンだけ縮める
 * @property {string} [note] 説明に足す文
 */

const AILS = /** @type {const} */ (["poison", "bind", "sleep", "haze", "burn"]);

/** 技の id → 相性 @type {Readonly<Record<string, Readonly<Synergy>>>} */
export const HERO_SYNERGY = Object.freeze({
  // 状況を作る技
  venomstab: { gives: ["poison"] },
  flamethrust: { gives: ["burn"] },
  legsweep: { gives: ["bind"] },
  mistcut: { gives: ["haze"] },
  lullblow: { gives: ["sleep"] },
  glare: { gives: ["sleep"] },
  shove: { gives: ["push", "bind", "far"], bump: 3, note: "壁やほかの敵にぶつけると、3 ターン足を止める" },
  shell: { gives: ["guard"] },
  bulwark: { gives: ["guard"] },
  soothe: { gives: ["heal"] },
  kinship: { gives: ["heal"] },
  purebreeze: { gives: ["heal"] },
  rally: { gives: ["strike"], rush: 2, note: "ほかの攻撃の技の待ちを 2 ターン縮める（縮まない技を除く）" },
  // 状況を活かす技
  crimsoncut: { wants: ["poison", "burn", "strike"] },
  detonate: { wants: ["burn"] },
  frostlance: { wants: ["bind"] },
  allout: { wants: ["bind", "sleep", "strike"] },
  rockbreak: { wants: ["guard", "strike"], when: "guard", rate: 0.5, note: "自分の防御が上がっている間は、ダメージ 1.5 倍" },
  whirl: { gives: ["poison"], wants: ["poison"], spread: 3, note: "当てた敵のだれかが毒なら、まだ毒でない敵も 3 ターン毒にする" },
  firering: { gives: ["burn"], wants: ["poison"], when: "poison", rate: 0.5, note: "毒の敵にはダメージ 1.5 倍" },
  windblade: { wants: ["far"], when: "far", rate: 0.12, most: 4, note: "1 マス離れるごとにダメージ +12%" },
  boltthrust: { wants: ["haze"], when: "haze", rate: 0.5, note: "かすみの敵にはダメージ 1.5 倍" },
  leechfang: { wants: AILS, drainUp: 2, note: "状態異常の敵からは、与えたダメージをすべて吸い取る" },
  lancelight: { wants: AILS, when: "ails", rate: 0.25, most: 3, note: "敵の状態異常 1 種類ごとにダメージ +25%（3 種類まで）" },
});

/** パッシブの id → 相性。core なら、噛み合う技を持つまで候補に出ない @type {Readonly<Record<string, Readonly<{ wants: readonly Tag[], core?: boolean }>>>} */
export const PASSIVE_SYNERGY = Object.freeze({
  ailHunt: { wants: AILS },
  ailGuard: { wants: AILS },
  plague: { wants: ["poison"], core: true },
  wildfire: { wants: ["burn"], core: true },
  slam: { wants: ["push"], core: true },
  bastion: { wants: ["guard"], core: true },
  shieldcraft: { wants: ["guard"] },
  fervor: { wants: ["heal"], core: true },
  rhythm: { wants: AILS, core: true },
});

/** 1 つ取ると、次も候補に出やすくなるパッシブ → そのときの重み（ほかは 1。GD 170 章） @type {Readonly<Record<string, number>>} */
export const STACKING_PASSIVES = Object.freeze({ fortune: 2 });

/**
 * 決まり。weight 好相性のものが候補に出る重み（ほかは 1）、chainTurns 技つなぎが続くターン、brinkHp 背水の HP の割合、plagueTurns 毒の連鎖の毒のターン、wildfireUp 燃え広がりで上がる炎上の段階、strongTurns 広がる毒の中ボス・ボスへの上限、rhythmCut 決め技で縮む待ち
 */
export const SYNERGY_RULES = Object.freeze({ weight: 3, chainTurns: 3, brinkHp: 0.5, plagueTurns: 5, wildfireUp: 1, strongTurns: 3, rhythmCut: 1 });

/** ログと画面の文 */
export const SYNERGY_TEXT = Object.freeze({
  /** @param {string} enemy @param {string} skill */
  ail: (enemy, skill) => `弱った${enemy}に${skill}がよく効いた！`,
  /** @param {string} skill */
  guard: (skill) => `守りの力を${skill}に乗せた！`,
  /** @param {string} enemy */
  bump: (enemy) => `${enemy}はぶつかって、足が止まった！`,
  /** @param {string} enemy @param {number} damage */
  slam: (enemy, damage) => `叩きつけられた${enemy}に ${damage} のダメージ！`,
  spread: "毒がまわりの敵へ広がった！",
  kindled: "炎がまわりの敵へ燃え移った！",
  /** @param {string} note */
  note: (note) => `相性: ${note}`,
  /** @param {readonly string[]} names 今持っている、好相性の技とパッシブ */
  pairs: (names) => `◎ 好相性: ${names.join("・")}`,
});

/**
 * 主人公が使うときの技の説明（相性の文を足したもの）。
 * @param {Readonly<import("./skills.js").Skill>} skill
 * @returns {string}
 */
export function heroDesc(skill) {
  const note = HERO_SYNERGY[skill.id]?.note;
  const desc = skillDesc(skill);
  return note ? `${desc}。${note}` : desc;
}
