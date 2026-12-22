import { SAVE_KEYS } from "./save-keys.js";
import { AMBER, SILVER } from "./sprites/designs.js";

export const HERO_CHOICES = /** @type {const} */ ([
  {
    id: "A", name: "銀髪の剣士", detail: "紺のマントと深紅の襟巻き", sprite: SILVER,
    weapon: { hand: { x: 20, y: 22 }, firstRow: 19, cutFrom: [24, 23, 22, 21, 20, 18, 19] },
  },
  {
    id: "B", name: "若葉の旅人", detail: "栗色の髪と翡翠の旅装", sprite: AMBER,
    weapon: { hand: { x: 19, y: 22, pose: "down" }, firstRow: 20, cutFrom: [21, 20, 20, 19, 20, 20] },
  },
]);

/** @typedef {typeof HERO_CHOICES[number]["id"]} HeroLook */
export const HERO_LOOK = Object.freeze({
  key: SAVE_KEYS.heroLook, version: 1, scale: 3, label: "見た目", default: HERO_CHOICES[0].id,
  boardOutline: "#0c1230",
  note: "見た目による能力の違いはありません",
});
