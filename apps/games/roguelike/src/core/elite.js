// 特殊個体のぬし（GD 277 章）: 巣窟の中ボスを特殊個体にする処理と、仲間・ストックに残す強化技。数値は data/elites.js。本気の予告は elite-fury.js。
import { ELITE, ELITES } from "../data/elites.js";

/** @typedef {import("./monster.js").Monster} Monster */
/** @typedef {import("./skills.js").SkillSlot} SkillSlot */

/**
 * 中ボス m を特殊個体にする（印と能力の倍率。ぬしの倍率は掛けない）。HP は呼んだ側で最大にする。種族が表になければ何もしない。
 * @param {Monster} m 書き換える
 */
export function makeElite(m) {
  if (!ELITES[m.species]) return;
  m.elite = true;
  m.power = (m.power ?? 1) * ELITE.power;
  m.hpRate = (m.hpRate ?? 1) * (ELITE.hpRate / ELITE.power); // power は HP にも掛かる
}

/**
 * 仲間としての技: 特殊個体なら、もとの技を強化技に替える。ほかはそのまま。
 * @template {SkillSlot} T
 * @param {{ species: string, elite?: boolean }} m
 * @param {T[]} skills
 * @returns {T[]}
 */
export function eliteSlots(m, skills) {
  const own = m.elite ? ELITES[m.species] : undefined;
  return own ? skills.map((s) => (s.id === own.from ? { ...s, id: own.id } : s)) : skills;
}

/** ぬしとして数える個体か（ぬし・ぬし専用モンスター・特殊個体） @param {{ nushi?: boolean, elite?: boolean }} m @returns {boolean} */
export const countsAsNushi = (m) => m.nushi === true || m.elite === true;
