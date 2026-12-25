// モンスターのカードの中身（GD 38 章）。入れ替え画面と仲間のステータス画面で同じものを使う。DOM を使わない。
import { EQUIP_SLOTS, STAT_KEYS } from "../data/rules.js";
import { classById } from "../data/classes.js";
import { CARD_TEXT } from "../data/monster-card.js";
import { TEXT } from "../data/view.js";
import { skillDesc } from "../data/skill-desc.js";
import { speciesById } from "../data/monsters.js";
import { TALENTS, TALENT_TEXT } from "../data/talents.js";
import { itemById } from "../data/items.js";
import { bossFormNumber } from "../core/boss-recruit.js";
import { slotSkill } from "../core/skills.js";
import { ivTotal, rankOf } from "../core/stats.js";
import { isFusePeak } from "../core/fuse.js";
import { monsterName } from "../core/monster.js";
import { allyPower, equipBonus } from "../core/effective.js";
import { ivStars } from "./sheet-text.js";

/** @typedef {import("../core/monster.js").Ally} Ally */
/** 比べる相手より高い / 低い / 同じか比べない @typedef {"up" | "down" | null} Diff */
/** @typedef {{ key: import("../data/monsters.js").StatKey, label: string, stars: string, iv: number, ivDiff: Diff, value: string, bonus: string, valueDiff: Diff }} StatRow */
/** スキルか特性: name は札の文字（残りの待ちターンつき）、tip は乗せる・長押しの説明、title・desc・cd はステータス画面の一覧の名前・説明・残りの待ちターン（特性は null） @typedef {{ name: string, tip: string, title: string, desc: string, cd: number | null }} CardSkill */
/**
 * カードの中身。species は名前と違うときだけ（同じなら null）、badges は合成の頂の称号・大ボスの仲間の形態・色違い・ぬしの印、skills は特性（あれば先頭。GD 86 章）とスキルで、tip は乗せる・長押しの説明、equipment は着けているものだけ
 * @typedef {object} CardModel
 * @property {string} name
 * @property {string | null} species
 * @property {("peak" | "shiny" | "nushi" | "elite" | "boss" | "form1" | "form2" | "form3")[]} badges
 * @property {string | null} role クラスの印と名前（まだ選んでいなければ null。GD 157 章）
 * @property {string} rank
 * @property {number} level
 * @property {number} fuse 合成値（GD 176 章）
 * @property {{ value: number, diff: Diff }} total 個体値の合計
 * @property {StatRow[]} stats HP・攻撃・防御・速さ・運
 * @property {CardSkill[]} skills
 * @property {string[]} equipment
 */

/**
 * @param {number} mine
 * @param {number | undefined} other
 * @returns {Diff}
 */
function diff(mine, other) {
  if (other === undefined || mine === other) return null;
  return mine > other ? "up" : "down";
}

/**
 * 入れ替えの比較に使う仲間: スキルの一時的な能力アップ・ダウンを外したもの（新しい仲間と同じ条件で比べる）。元の仲間は変えない。
 * @param {Ally} ally
 * @returns {Ally}
 */
export function withoutBuff(ally) {
  return { ...ally, buff: null };
}

/**
 * 仲間（か、申し出から作った新しい仲間）のカードの中身を作る。能力値は装備と能力アップを含み、HP は最大値で比べる。
 * @param {Ally} ally
 * @param {Ally} [rival] 比べる相手（新しい仲間）。なければ印を付けない
 * @returns {CardModel}
 */
export function cardModel(ally, rival) {
  const power = allyPower(ally);
  const other = rival && allyPower(rival);
  const bonus = /** @type {Partial<Record<string, number>>} */ (equipBonus(ally.equipment));
  const name = monsterName({ ...ally, shiny: false, home: null }); // 色違いは印で見せるので、名前の横の印は付けない
  const { name: species, talent } = speciesById(ally.species);
  return {
    name,
    species: species === name ? null : species,
    role: ((c) => (c ? `${c.mark} ${c.name}` : null))(classById(ally.role)),
    badges: [...(isFusePeak(ally) ? [/** @type {const} */ ("peak")] : []), ...(bossFormNumber(ally.species) ? [/** @type {"form1" | "form2" | "form3"} */ (`form${bossFormNumber(ally.species)}`)] : []), ...(ally.shiny ? [/** @type {const} */ ("shiny")] : []), ...(ally.nushi ? [/** @type {const} */ ("nushi")] : []), ...(ally.elite ? [/** @type {const} */ ("elite")] : []), ...(speciesById(ally.species).unique && !speciesById(ally.species).lord ? [/** @type {const} */ ("boss")] : [])],
    rank: rankOf(ally.ivs),
    level: ally.level,
    fuse: ally.fuse ?? 0,
    total: { value: ivTotal(ally.ivs), diff: diff(ivTotal(ally.ivs), rival && ivTotal(rival.ivs)) },
    stats: STAT_KEYS.map((key) => ({
      key, label: CARD_TEXT.statLabels[key], stars: ivStars(ally.ivs[key]), iv: ally.ivs[key], ivDiff: diff(ally.ivs[key], rival?.ivs[key]),
      value: key === "hp" ? `${ally.hp}/${power.hp}` : String(power[key]), bonus: CARD_TEXT.bonus(bonus[key] ?? 0), valueDiff: diff(power[key], other?.[key]),
    })),
    skills: [...(talent ? [{ name: TALENT_TEXT.chip(TALENTS[talent].name), tip: TALENT_TEXT.tip(TALENTS[talent].name, TALENTS[talent].desc), title: TALENT_TEXT.chip(TALENTS[talent].name), desc: TALENTS[talent].desc, cd: null }] : []), ...ally.skills.map((s) => { const k = slotSkill(s); return { name: CARD_TEXT.skillName(k.name, s.cd), tip: CARD_TEXT.skillTip(k.name, skillDesc(k), s.cd), title: k.name, desc: skillDesc(k), cd: s.cd }; })],
    equipment: EQUIP_SLOTS.flatMap((slot) => {
      const kind = ally.equipment[slot];
      if (!kind) return [];
      const item = itemById(kind);
      return [CARD_TEXT.equip(TEXT.equipSlots[slot], item.name, item.bonus ? TEXT.bonusText(item.bonus) : "")];
    }),
  };
}
