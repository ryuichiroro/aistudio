// スキルとアイテムの演出の見た目（GD 46 章）: 属性ごとの色と形、スキル → 属性、系統ごとの血しぶきの色。スキルを足したら SKILL_ELEMENTS に 1 行足す。
import { COLOR } from "@kit/styles";
import { BOSS_ALLY_ELEMENTS } from "./boss-allies.js";
import { ELITES } from "./elites.js";
import { HERO_ONLY_ELEMENTS } from "./heroes.js";
import { NEW_ELEMENTS } from "./skills2.js";
import { TRICK_ELEMENTS } from "./skills3.js";

/**
 * 属性の見た目。colors は主な色と差し色、hit は当たったときの形（slash 色つきの斬撃 / smash 割れ目と破片 / rise 立ちのぼる粒 / shards 飛び散る欠片）、
 * shot は飛ぶものの形（needle 細い針 / orb 尾を引く玉）
 * @typedef {{ colors: readonly [string, string], hit: "slash" | "smash" | "rise" | "shards", shot: "needle" | "orb" }} Look
 * @typedef {"blade" | "fire" | "ice" | "water" | "wind" | "earth" | "leaf" | "spore" | "light" | "dark" | "sound" | "thunder"} Element
 */

/** @type {Readonly<Record<Element, Look>>} */
export const ELEMENTS = Object.freeze({
  blade: { colors: [COLOR.text, COLOR.decor], hit: "slash", shot: "needle" },
  fire: { colors: [COLOR.hot, COLOR.accent], hit: "rise", shot: "orb" },
  ice: { colors: [COLOR.cold, COLOR.text], hit: "shards", shot: "needle" },
  water: { colors: [COLOR.cold, COLOR.text], hit: "rise", shot: "orb" },
  wind: { colors: [COLOR.success, COLOR.text], hit: "slash", shot: "needle" },
  earth: { colors: [COLOR.earth, COLOR.decor], hit: "smash", shot: "orb" },
  leaf: { colors: [COLOR.success, COLOR.earth], hit: "shards", shot: "needle" },
  spore: { colors: [COLOR.success, COLOR.rare], hit: "rise", shot: "orb" },
  light: { colors: [COLOR.accent, COLOR.text], hit: "shards", shot: "orb" },
  dark: { colors: [COLOR.rare, COLOR.decor], hit: "slash", shot: "orb" },
  sound: { colors: [COLOR.accent, COLOR.decor], hit: "smash", shot: "orb" },
  thunder: { colors: [COLOR.accent, COLOR.cold], hit: "shards", shot: "needle" },
});

/** @type {Record<string, Element>} */
const PLAIN_ELEMENTS = {
  claymantle: "earth", hushbell: "sound", rootcircle: "leaf", twinspur: "blade", emberarc: "fire", shellsplit: "earth",
  reedshaft: "leaf", duskseed: "dark", starfall: "light", buddew: "leaf", brookchime: "water", dawnsong: "sound",
  rockbreak: "earth", mochislam: "earth", toll: "sound", shadebolt: "dark", silkbind: "blade", lidbite: "dark", mirrorbeam: "light",
  shellpress: "earth", pollen: "spore", dustup: "earth", shadowpin: "dark", hammer: "earth", stringpull: "blade", bellybump: "sound", strawsweep: "leaf", maskcurse: "dark", cardthrow: "blade",
  needle: "blade", sparks: "fire", whirl: "wind", soothe: "light", rally: "sound", shell: "earth", drowse: "spore", venom: "spore", vines: "leaf",
  glintshot: "light", icicle: "ice", frostfang: "ice", thornshot: "leaf", dewshot: "water",
  nMokori: "wind", nTsunousa: "blade", nKaratoge: "earth", nHibachi: "fire", nTsuchikure: "earth", nKazekiri: "wind", nNemuritake: "spore",
  nTsutamaki: "leaf", nPotari: "water", nKaimoguri: "water", nTogemi: "leaf", nKirabane: "light", nKageboushi: "dark", nYakeiwa: "fire",
  nHitodamari: "fire", nHyougaeru: "ice", nYukifukuro: "ice", nShimonoke: "ice", nKarayoroi: "blade", nYorubasa: "dark", nNehori: "earth",
  nNeishi: "light", nShidagakure: "spore", nTsuyukurage: "water", nSunamori: "earth", nKarehane: "leaf",
  bonethrow: "earth", torrent: "water", drill: "blade", heatray: "fire", repair: "light", steam: "fire", zap: "thunder",
  nKokehiyo: "sound", nTomoshimushi: "light", nDorome: "earth", nHarisui: "light", nSunabasami: "dark",
  nHomurao: "fire", nUzuhebi: "water", nHonekatari: "earth", nKuchibana: "leaf", nRouzuka: "fire",
  nNejimaru: "sound", nHorikarakuri: "blade", nNaoshigani: "light", nMiharime: "fire", nTetsumori: "fire",
  ...NEW_ELEMENTS,
  ...TRICK_ELEMENTS,
  ...BOSS_ALLY_ELEMENTS,
  .../** @type {Record<string, Element>} */ (HERO_ONLY_ELEMENTS),
  shadowstep: "dark", shove: "wind", venomdrop: "spore", leechfang: "dark", windblade: "wind", firering: "fire", bulwark: "earth", allout: "blade", purebreeze: "water", lancelight: "light",
  crimsoncut: "fire", frostlance: "ice", boltthrust: "thunder", venomstab: "spore", legsweep: "earth", mistcut: "water", lullblow: "dark",
  flamethrust: "fire", detonate: "fire", fanflame: "fire",
  kinship: "light", beckon: "sound", glare: "sound",
};

/** スキルの id → 属性。特殊個体の強化技は、もとの技と同じ @type {Readonly<Record<string, Element>>} */
export const SKILL_ELEMENTS = Object.freeze({ ...PLAIN_ELEMENTS, ...Object.fromEntries(Object.values(ELITES).map((e) => [e.id, PLAIN_ELEMENTS[e.from]])) });

/** 攻撃が当たったときに飛ぶしぶきの色（系統ごと。生き物は血、石は破片、霊は靄、機械と悪魔は火花） @type {Readonly<Record<string, string>>} */
export const BLOOD_COLORS = Object.freeze({
  player: COLOR.blood, beast: COLOR.blood, bird: COLOR.blood, insect: COLOR.success, plant: COLOR.success, water: COLOR.cold, stone: COLOR.earth, spirit: COLOR.rare, machine: COLOR.accent, demon: COLOR.hot,
});

/**
 * 時間（ミリ秒）と大きさ（マス）。shot.perCell は 1 マス飛ぶ時間、wave は周りに広がる波（radius は範囲攻撃の届く半径、blast は轟きの札）、
 * hit は属性の当たり、blood は血しぶき（粒の数は base + ダメージ × perDamage、max まで。reduced は「動きを減らす」での数の倍率）
 */
export const SKILL_FX = Object.freeze({
  shot: Object.freeze({ perCell: 38, trail: 5, size: 0.16 }),
  wave: Object.freeze({ duration: 320, radius: 1.5, margin: 0.5, blast: 5, specks: 14 }),
  hit: Object.freeze({ duration: 300, count: 9, distance: 0.6, size: 0.13 }),
  blood: Object.freeze({ duration: 560, base: 4, perDamage: 0.35, max: 16, distance: 0.85, size: 0.11, reduced: 0.4 }),
});

/**
 * スキルの見た目。
 * @param {string} id
 * @returns {Look}
 */
export function lookOf(id) {
  return ELEMENTS[SKILL_ELEMENTS[id] ?? "blade"];
}
