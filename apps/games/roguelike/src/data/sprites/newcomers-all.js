// あとから足した雑魚の絵をまとめる（種族は data/newcomers*.js・boss-unlock.js）。data/waves/ の弾の絵は、弾のファイルから入る。
import { NEWCOMER_SPRITES } from "./newcomers.js";
import { NEWCOMER2_SPRITES } from "./newcomers2.js";
import { NEWCOMER3_SPRITES } from "./newcomers3.js";
import { NEWCOMER4_SPRITES } from "./newcomers4.js";
import { NEWCOMER5_SPRITES } from "./newcomers5.js";
import { NEWCOMER6_SPRITES } from "./newcomers6.js";
import { BOSS_UNLOCK_SPRITES } from "./boss-unlock.js";
import { HORROR_SPRITES } from "./boss-unlock-horror.js";
import { CUTE_SPRITES } from "./boss-unlock-cute.js";
import { MYSTERIOUS_SPRITES } from "./boss-unlock-mysterious.js";
import { WAVE_SPRITES } from "../waves.js";

/** 種族 id → 絵 @type {Readonly<Record<string, import("./index.js").MonsterSprite>>} */
export const ALL_NEWCOMER_SPRITES = Object.freeze({
  ...NEWCOMER_SPRITES,
  ...NEWCOMER2_SPRITES,
  ...NEWCOMER3_SPRITES,
  ...NEWCOMER4_SPRITES,
  ...NEWCOMER5_SPRITES,
  ...NEWCOMER6_SPRITES,
  ...BOSS_UNLOCK_SPRITES,
  ...HORROR_SPRITES,
  ...CUTE_SPRITES,
  ...MYSTERIOUS_SPRITES,
  ...WAVE_SPRITES,
});
