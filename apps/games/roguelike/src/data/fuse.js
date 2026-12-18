// 強化合成（GD 176 章）の数値と文言。
import { COLOR } from "@kit/styles";

/**
 * max 合成値の上限、rate 合成値 1 つごとの全能力の上がり方、gain 合成 1 回で上がる量。同じ系統なら sameLineage、珍しい素材（ボス・ぬし・S ランク・色違い）なら rare を足す。素材の合成値も加わる。
 * skillMax 同じ技を重ねて強める段階の上限、skillRate 1 段階ごとの威力の上がり方。
 */
export const FUSE = Object.freeze({ max: 99, rate: 0.03, gain: 1, sameLineage: 1, rare: 1, skillMax: 2, skillRate: 0.15 });

/** 選んでいるものの枠の色 */
export const FUSE_COLORS = Object.freeze({ picked: COLOR.accent });

const percent = (/** @type {number} */ n) => Math.round(n * 100);

export const FUSE_TEXT = Object.freeze({
  open: "合成する",
  sheetOpen: "合成",
  pick: "この仲間を素材にする",
  /** @param {string} name */
  pickBase: (name) => `${name}を、どの仲間に合成する？`,
  /** @param {string} name */
  pickMaterial: (name) => `${name}に、どの仲間を合成する？`,
  pickNote: "素材になった子はいなくなる。装備は持ち物に戻る",
  /** @param {string} name @param {number} level @param {string} rank @param {number} gain 上がる合成値（0 なら上限） @param {number} fuse */
  option: (name, level, rank, gain, fuse) => `${name}　Lv ${level}　ランク ${rank}　${gain > 0 ? `合成 +${fuse} → +${fuse + gain}` : "合成は上限"}`,
  /** @param {string} base @param {string} material */
  title: (base, material) => `${base} ← ${material}`,
  /** @param {number} before @param {number} after @param {boolean} same 同じ系統か @param {boolean} rare 珍しい素材か */
  value: (before, after, same, rare) => `合成 +${before} → +${after}（上限 +${FUSE.max}）${same || rare ? `　${[...(same ? ["同じ系統"] : []), ...(rare ? ["珍しい素材"] : [])].join("・")}なので多く上がる` : ""}`,
  ivHead: "受け継ぐ個体値（1 つ）",
  ivNone: "素材のほうが高い個体値はない",
  /** @param {string} label @param {number} before @param {number} after */
  iv: (label, before, after) => `${label} ${before} → ${after}`,
  skillHead: "受け継ぐスキル（1 つ）",
  skillNone: "受け継げるスキルはない",
  /** @param {string} name */
  skillUp: (name) => `${name}（威力 +${percent(FUSE.skillRate)}%）`,
  forgetHead: "スキルがいっぱい。忘れるものを選ぶ",
  /** @param {string} name */
  confirm: (name) => `${name}を素材にして合成する{（Enter）}`,
  /** 入れ替え（GD 177 章） @param {string} base @param {string} material */
  welcome: (base, material) => `${material}を素材にして${base}を迎える{（Enter）}`,
  welcomeNote: "もう一度押すと選ぶのをやめる。装備は新しい仲間が引き継ぐ。ターンは使わず、素材の子は戻らない",
  turnNote: "もう一度押すと選ぶのをやめる。合成は 1 ターン使い、素材の子は戻らない",
  /** @param {number} fuse */
  badge: (fuse) => `合成 +${fuse}`,
  /** 重ねて強めた技の名前 @param {string} name @param {number} plus */
  skillName: (name, plus) => `${name}+${plus}`,
  /** @param {string} desc @param {number} plus */
  skillDesc: (desc, plus) => `${desc}（合成で威力 +${percent(FUSE.skillRate * plus)}%）`,
  /** @param {string} base @param {string} material @param {number} fuse */
  done: (base, material, fuse) => `${material}の力が${base}に宿った！（合成 +${fuse}）`,
  /** @param {string} base @param {string} skill */
  skillDone: (base, skill) => `${base}は「${skill}」を受け継いだ！`,
});
