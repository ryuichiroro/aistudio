// 大ボスの絵の一覧（32×32）。index.js の MONSTER_SPRITES に入る。
import { bossAllyId } from "../boss-allies.js";
import { MERGOA_SPRITES } from "./mergoa.js";
import { OOGURO_SPRITE } from "./ooguro.js";
import { OOGURO2_SPRITE } from "./ooguro2.js";
import { NAGIHARA_SPRITE } from "./nagihara.js";
import { NAGIHARA2_SPRITE } from "./nagihara2.js";
import { MAYUNONUSHI_SPRITE } from "./mayunonushi.js";
import { MAYUNONUSHI2_SPRITE } from "./mayunonushi2.js";
import { MAYUQUEEN_SPRITE } from "./mayuqueen.js";
import { SUMIKUI_SPRITE } from "./sumikui.js";
import { SUMIKUI2_SPRITE } from "./sumikui2.js";

/** @type {Readonly<Record<string, import("./index.js").MonsterSprite>>} */
const FORMS = Object.freeze({
  ooguro: OOGURO_SPRITE,
  ooguro2: OOGURO2_SPRITE,
  nagihara: NAGIHARA_SPRITE,
  nagihara2: NAGIHARA2_SPRITE,
  mayunonushi: MAYUNONUSHI_SPRITE,
  mayunonushi2: MAYUNONUSHI2_SPRITE,
  mayuqueen: MAYUQUEEN_SPRITE,
  sumikui: SUMIKUI_SPRITE,
  sumikui2: SUMIKUI2_SPRITE,
  ...MERGOA_SPRITES,
});

/** 種族 id → 絵。仲間になった大ボス（GD 182 章）も同じ絵を使う @type {Readonly<Record<string, import("./index.js").MonsterSprite>>} */
export const BIG_BOSS_SPRITES = Object.freeze({ ...FORMS, ...Object.fromEntries(Object.entries(FORMS).map(([id, sprite]) => [bossAllyId(id), sprite])) });
