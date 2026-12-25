// 続きものの実績の、あとから足した段（GD 260 章）。並ぶ場所は achievements.js の ACHIEVEMENTS、一覧の組は achievement-chains.js。
import { RETURNED_ALLY_TEXT } from "./strings.ja.js";

/** @typedef {Readonly<import("./achievements.js").Achievement>} Achievement */

/** クリア回数の段（冒険の記録の件数） */
export const CLEAR_GOALS = Object.freeze({ veteran: 5, legend: 15, parade: 30 });
/** 後ろからの援護の累計の段（外れた援護も数える） */
export const SUPPORT_GOALS = Object.freeze({ trust: 100, breath: 500 });
/** 1 発のダメージの段（1 段目は achievements.js の BIG_HIT）。自動プレイ（解放済み）200 回で届いた冒険は、900 が 1.5%、1500 が 0.5% */
export const HIT_GOALS = Object.freeze({ rock: 900, sky: 1500 });
/** 仲間にしたぬしの累計の段（1 段目は achievements.js の NUSHI_GOAL） */
export const NUSHI_GOALS = Object.freeze({ line: 10, loved: 30 });
/** 仲間にした色違いの累計の段（図鑑の数） */
export const SHINY_GOALS = Object.freeze({ trio: 3, parade: 10 });
/** クリアした主人公の人数の段（trio は選べる主人公の全員） */
export const HERO_GOALS = Object.freeze({ duo: 2, trio: 3 });

/** 連れて帰った仲間を残しておける数の段。最大の数（data/expeditions.js の stockMax）を超えない */
export const STOCK_SLOTS = Object.freeze({ veteran: 12, legend: 14 });
/** 実績「阿吽の呼吸」で身につく援護の極意: 後ろからの援護のダメージの倍率 */
export const SUPPORT_MASTERY_RATE = 1.05;

/** ごほうびが称号だけの段 @param {Omit<Achievement, "log" | "heroTitle">} step @param {string} heroTitle @returns {Achievement} */
const titled = (step, heroTitle) => Object.freeze({ ...step, heroTitle, log: `実績『${step.name}』を達成！ 称号『${heroTitle}』を獲得した` });

/** 連れて帰った仲間の枠が増える段 @param {Omit<Achievement, "log">} step @param {number} stockSlots @returns {Achievement} */
const roomier = (step, stockSlots) => Object.freeze({ ...step, stockSlots, feature: true, featureName: `連れて帰る枠 ${stockSlots}体`, reward: RETURNED_ALLY_TEXT.stockSlots(stockSlots), log: RETURNED_ALLY_TEXT.stockSlotsLog(step.name, stockSlots) });

/** クリア回数 @param {number} goal */
const clears = (goal) => ({ condition: `ダンジョンを${goal}回クリアする`, brief: `ダンジョンを${goal}回クリアする`, when: /** @type {const} */ ("clears"), goal });
/** 援護の累計 @param {number} goal */
const supports = (goal) => ({ condition: `仲間が味方越しの援護を累計${goal}回する（外れた援護も数える）`, brief: `援護を累計${goal}回する`, when: /** @type {const} */ ("supports"), goal });
/** 1 発のダメージ @param {number} goal */
const hits = (goal) => ({ condition: `1発で${goal}以上のダメージを与える（仲間の攻撃も数える）`, brief: `1発で${goal}以上のダメージ`, when: /** @type {const} */ ("bigHit"), goal });
/** ぬしの累計 @param {number} goal */
const nushi = (goal) => ({ condition: `ぬしを累計${goal}体仲間にする`, brief: `ぬしを累計${goal}体仲間にする`, when: /** @type {const} */ ("nushi"), goal });
/** 色違いの累計 @param {number} goal */
const shiny = (goal) => ({ condition: `色違いのモンスターを累計${goal}体仲間にする`, brief: `色違いを累計${goal}体仲間にする`, when: /** @type {const} */ ("shinyAllies"), goal });

/** 組ごとの、1 段目のあとに続く段。ACHIEVEMENTS では前の段のすぐ後ろに並べる */
export const MORE_STEPS = Object.freeze({
  clear: Object.freeze([
    roomier({ id: "clearVeteran", name: "くり返す凱旋", note: "何度でも王の間へ向かい、何度でも帰ってきた証。", ...clears(CLEAR_GOALS.veteran) }, STOCK_SLOTS.veteran),
    roomier({ id: "clearLegend", name: "語り継がれる行進", note: "あなたの隊列が、酒場の語り草になった証。", ...clears(CLEAR_GOALS.legend) }, STOCK_SLOTS.legend),
    titled({ id: "clearParade", name: "終わらないパレード", note: "踏破のあとも、行進の足音が鳴りやまない証。", ...clears(CLEAR_GOALS.parade) }, "生ける伝説"),
  ]),
  support: Object.freeze([
    titled({ id: "supportTrust", name: "背中を預けて", note: "後ろからの一手を、信じて待てるようになった証。", ...supports(SUPPORT_GOALS.trust) }, "名コンビ"),
    Object.freeze({
      id: "supportBreath", name: "阿吽の呼吸", note: "合図がなくても、前と後ろの息がそろう証。", ...supports(SUPPORT_GOALS.breath),
      supportRate: SUPPORT_MASTERY_RATE, passive: Object.freeze({ name: "援護の極意", brief: "仲間の援護のダメージ" }),
      reward: `援護の極意（仲間の援護のダメージが ${SUPPORT_MASTERY_RATE} 倍）`, log: "実績『阿吽の呼吸』を達成！ 援護の極意を身につけた",
    }),
  ]),
  hit: Object.freeze([
    titled({ id: "hitRock", name: "岩をも砕く一撃", note: "その一発の響きが、階の端まで届いた証。", ...hits(HIT_GOALS.rock) }, "岩砕き"),
    titled({ id: "hitSky", name: "天を割る一撃", note: "振り下ろした先の、天井まで震えた証。", ...hits(HIT_GOALS.sky) }, "天割り"),
  ]),
  nushi: Object.freeze([
    titled({ id: "nushiLine", name: "ぬしたちの行列", note: "大きな影が、列をなしてついてくる証。", ...nushi(NUSHI_GOALS.line) }, "ぬし束ね"),
    titled({ id: "nushiLoved", name: "ぬしに愛されし者", note: "どの群れの長も、あなたの足音を覚えた証。", ...nushi(NUSHI_GOALS.loved) }, "ぬしの王"),
  ]),
  shiny: Object.freeze([
    titled({ id: "shinyTrio", name: "彩りの隊列", note: "めずらしい色が、隊列をにぎやかにした証。", ...shiny(SHINY_GOALS.trio) }, "虹色テイマー"),
    titled({ id: "shinyParade", name: "虹のパレード", note: "通ったあとに、七色の足跡が残る証。", ...shiny(SHINY_GOALS.parade) }, "虹を連れる者"),
  ]),
  hero: Object.freeze([
    titled({ id: "heroDuo", name: "ふたりの主役", note: "ふたりの主人公が、それぞれの道で王を越えた証。", condition: `違う主人公${HERO_GOALS.duo}人で、それぞれダンジョンをクリアする`, brief: `違う主人公${HERO_GOALS.duo}人でクリアする`, when: "clearHeroes", goal: HERO_GOALS.duo }, "二枚看板"),
    titled({ id: "heroTrio", name: "三人の凱旋", note: "だれの旅も、王の間の先まで続いた証。", condition: `主人公${HERO_GOALS.trio}人全員で、それぞれダンジョンをクリアする`, brief: `主人公${HERO_GOALS.trio}人全員でクリアする`, when: "clearHeroes", goal: HERO_GOALS.trio }, "三英傑"),
  ]),
});
