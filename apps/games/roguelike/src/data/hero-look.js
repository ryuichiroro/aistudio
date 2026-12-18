import { AMBER, SILVER } from "./sprites/designs.js";

export const HERO_CHOICES = /** @type {const} */ ([
  { id: "A", name: "銀髪の剣士", detail: "紺のマントと深紅の襟巻き", sprite: SILVER },
  { id: "B", name: "若葉の旅人", detail: "栗色の髪と翡翠の旅装", sprite: AMBER },
]);

/** @typedef {typeof HERO_CHOICES[number]["id"]} HeroLook */
export const HERO_LOOK = Object.freeze({
  key: "aistudio.roguelike.hero-look", version: 1, scale: 3, label: "見た目", default: HERO_CHOICES[0].id,
  note: "見た目による能力の違いはありません",
});
