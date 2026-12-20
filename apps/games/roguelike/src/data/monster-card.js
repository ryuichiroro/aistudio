// モンスターのカード（GD 38 章）の色・大きさ・文言。入れ替え画面と仲間のステータス画面で使う。
import { COLOR } from "@kit/styles";

/** ランクの印の色（SS〜D） @type {Readonly<Record<string, string>>} */
export const RANK_COLORS = Object.freeze({ SS: COLOR.hot, S: COLOR.accent, A: COLOR.rare, B: COLOR.success, C: COLOR.text, D: COLOR.muted });

/** 個体の印（合成の頂・色違い・ぬし・中ボス）の色 */
export const BADGE_COLORS = Object.freeze({ peak: COLOR.accent, shiny: COLOR.accent, nushi: COLOR.rare, boss: COLOR.danger, form1: COLOR.danger, form2: COLOR.danger, form3: COLOR.danger }); // form1〜3 は大ボスの仲間の形態（GD 184 章）

/** 新しい仲間と比べた印（高い / 低い）の形と色 */
export const DIFF_MARKS = Object.freeze({
  up: Object.freeze({ text: "▲", color: COLOR.success }),
  down: Object.freeze({ text: "▼", color: COLOR.danger }),
});

/**
 * 大きさ: spriteScale は今の仲間の絵の倍率、bigScale は新しい仲間とステータス画面の絵の倍率。
 * 入れ替え画面の幅は compareWidth（px）まで。freshMin と listMin は新しい仲間と今の仲間の列の最小の幅で、並べて入らなければ上下に並ぶ。
 * statsMin と infoMin はカードの中の能力の表とスキル・装備の最小の幅（入らなければ上下に並ぶ）。titleMin は名前の行の最小の幅（入らなければボタンが次の行へ）
 * compact は入れ替え画面の詰めた大きさ（PC でもスマホでも 1 画面に収める。GD 156 章）: font は文字の大きさ（画面の高さと幅に合わせる）、絵の倍率、最小の幅
 */
export const MONSTER_CARD = Object.freeze({
  spriteScale: 3, bigScale: 6, compareWidth: 980, sheetWidth: 460, freshMin: 270, listMin: 440, statsMin: 215, infoMin: 180, titleMin: 190,
  compact: Object.freeze({ font: "clamp(10px, min(1.75dvh, 2.9vw), 14px)", spriteScale: 2, bigScale: 4, freshMin: 230, listMin: 380, statsMin: 160, infoMin: 120, titleMin: 140 }),
});

export const CARD_TEXT = Object.freeze({
  /** 種族名（二つ名などで名前と違うときだけ） @param {string} species */
  species: (species) => `（${species}）`,
  badges: Object.freeze({ peak: "頂", shiny: "色違い", nushi: "ぬし", boss: "中ボス", form1: "大ボス", form2: "大ボス・第2形態", form3: "大ボス・第3形態" }),
  /** @param {number} level */
  level: (level) => `Lv ${level}`,
  /** @param {number} total */
  ivTotal: (total) => `個体値の合計 ${total}`,
  statLabels: Object.freeze({ hp: "HP", atk: "攻撃", def: "防御", spd: "速さ", luk: "運" }),
  /** @param {number} bonus 装備の補正（0 なら空） */
  bonus: (bonus) => (bonus > 0 ? `(+${bonus})` : bonus < 0 ? `(−${-bonus})` : ""),
  columnIv: "個体値",
  columnStat: "能力値",
  skills: "スキル",
  equipment: "装備",
  none: "なし",
  /** @param {string} name @param {number} cd */
  skillName: (name, cd) => (cd > 0 ? `${name}（あと ${cd}）` : name),
  /** @param {string} name @param {string} desc @param {number} cd */
  skillTip: (name, desc, cd) => `${name}${cd > 0 ? `（あと ${cd} ターン）` : ""}\n${desc}`,
  /** @param {string} slot @param {string} name @param {string} detail 補正など（なければ空） */
  equip: (slot, name, detail) => `${slot} ${name}${detail ? `（${detail}）` : ""}`,
  /** @param {number} exp @param {number | null} toNext 最大 Lv なら null */
  exp: (exp, toNext) => `EXP ${exp}（${toNext === null ? "最大レベル" : `次まで ${toNext}`}）`,
  fresh: "新しい仲間",
  compareNote: "▲▼ は新しい仲間と比べた印（能力値は装備込み）",
  pick: "この仲間と別れる",
  giveUp: "この子をあきらめる",
});
