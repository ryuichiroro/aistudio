import { COLOR } from "@kit/styles";
import { ELEMENTS } from "./skill-fx.js";

/** @typedef {import("./skill-fx.js").Look} Look */
export const ELEMENT_NAMES = Object.freeze({
  blade: "刃", fire: "炎", ice: "氷", thunder: "雷", wind: "風", water: "水",
  earth: "大地", leaf: "葉", spore: "胞子", light: "光", dark: "闇", sound: "音",
});

/** 技を伴わない回復や能力変化も同じ描画経路に流す。 @type {Readonly<Record<"heal"|"boost"|"weaken",Look>>} */
export const SUPPORT = Object.freeze({
  heal: { colors: [COLOR.success, COLOR.text], hit: "rise", shot: "orb" },
  boost: { colors: [COLOR.accent, COLOR.hot], hit: "rise", shot: "orb" },
  weaken: { colors: [COLOR.rare, COLOR.muted], hit: "rise", shot: "orb" },
});

export const ELEMENT_FX = Object.freeze({
  lightRatio: 0.4, glow: 0.32, core: COLOR.text, shadow: COLOR.void, ember: COLOR.danger,
  count: { fire: 14, ice: 10, thunder: 8, water: 12, wind: 9, earth: 10, leaf: 9,
    spore: 12, light: 10, dark: 11, heal: 7, boost: 6, weaken: 6, sound: 8, blade: 6 },
  supportMs: 440, grid: 24,
});

/** @type {Map<Look, keyof typeof ELEMENT_FX.count>} */
const styles = new Map();
for (const [name, look] of Object.entries({ ...ELEMENTS, ...SUPPORT })) {
  styles.set(look, /** @type {keyof typeof ELEMENT_FX.count} */ (name));
}

/** 既存の属性表から引く。独自装備などの専用色には元の描画を使う。 @param {Look} look */
export function styleOf(look) {
  return styles.get(look);
}
