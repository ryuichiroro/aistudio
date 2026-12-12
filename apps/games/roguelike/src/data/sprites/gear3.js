// P33b で足したアイテムと装備の絵（GD 40 章。16×16、1 コマ）。形が使えるものは gear.js のパレット違い。
import { BLADE, RING } from "./gear.js";

/** @param {readonly string[]} rows @param {Record<string, string | null>} palette */
const sprite = (rows, palette) => Object.freeze({ palette: Object.freeze({ ".": null, ...palette }), rows: Object.freeze([...rows]) });

/** 縛り縄: 巻いた縄と垂れた端 */
export const SNARE_SPRITE = sprite([
  "................",
  "................",
  "....kkkkkkk.....",
  "...kRrRrRrRk....",
  "..kRrkkkkkrRk...",
  "..krk.....kRk...",
  "..kRk.....krk...",
  "..kRrkkkkkrRk...",
  "...krRrRrRrk....",
  "...kRrRrRrRk....",
  "....kkkkkrRk....",
  ".........kRrk...",
  "..........krRk..",
  "...........kkk..",
  "................",
  "................",
], { k: "#3a2410", R: "#d8b070", r: "#a07838" });

/** なつき団子: 三色の団子を串に刺したもの */
export const CHARMDANGO_SPRITE = sprite([
  "................",
  "...........kkk..",
  "..........kPPPk.",
  "..........kPhPk.",
  ".......kkkkPPPk.",
  "......kWWWkkkk..",
  "......kWhWk.....",
  "...kkkkWWWk.....",
  "..kGGGkkkk......",
  "..kGhGk.........",
  "..kGGGk.........",
  "..skkk..........",
  ".s..............",
  "s...............",
  "................",
  "................",
], { k: "#4a2a2a", P: "#ff8fb0", W: "#fff0d8", G: "#8fd070", h: "#ffffff", s: "#c09058" });

/** 帰り鈴: 青い飾り紐の付いた銀の鈴 */
export const HOMEBELL_SPRITE = sprite([
  "................",
  "......bb.bb.....",
  ".....b..b..b....",
  "......bbbbb.....",
  ".......kkk......",
  ".....kkSSSkk....",
  "....kSShSSSSk...",
  "....kShSSSSSk...",
  "....kSSSSSSSk...",
  "...ksssssssssk..",
  "....kSSkkkSSk...",
  ".....kSSkSSk....",
  "......kkkkk.....",
  "......b...b.....",
  ".....b.....b....",
  "................",
], { b: "#4f9aff", k: "#2a3a4a", S: "#b8d8e8", s: "#6f9ab0", h: "#ffffff" });

/** 命つなぎの灯: 炎の入った手提げ灯 */
export const LIFELAMP_SPRITE = sprite([
  "................",
  "......gggg......",
  ".....g....g.....",
  "....gggggggg....",
  "....gGGGGGGg....",
  "....k..r...k....",
  "....k.rR...k....",
  "....k.rYR..k....",
  "....krRYYr.k....",
  "....krYhYRrk....",
  "....k.RYYr.k....",
  "....gGGGGGGg....",
  "...gggggggggg...",
  "................",
  "................",
  "................",
], { g: "#8a5a20", G: "#e0b04a", k: "#6a7a8a", r: "#d1462f", R: "#ff8a2a", Y: "#ffe070", h: "#ffffff" });

/** 狩人の鉈: 幅の広い刃と短い柄 */
export const HATCHET_SPRITE = sprite([
  "................",
  "................",
  "..........kkk...",
  ".........kMMMk..",
  "........kMMMMk..",
  ".......kMMMMhk..",
  "......kMMMMhk...",
  ".....kMMMMhk....",
  ".....kMMMhk.....",
  "....wwkMhk......",
  "...wWwwkk.......",
  "..wWww..........",
  ".wWww...........",
  ".www............",
  "................",
  "................",
], { k: "#2c3a2c", M: "#8fa08a", h: "#e0ead8", w: "#5a3a1e", W: "#a4703c" });

/** 王討ちの剣 */
export const KINGBLADE_SPRITE = sprite(BLADE, { b: "#8a6a1a", B: "#fff0b0", g: "#b02a3a", h: "#3a1e4a" });

/** 疾風の足袋: 風の線が付いた足袋 */
export const SWIFTSOCKS_SPRITE = sprite([
  "................",
  "......kkkkk.....",
  "......kWWWk.....",
  "......kTTTk.....",
  "......kWWWk.....",
  "..aa..kWWWk.....",
  "......kWWWk.....",
  ".aaa..kWWWWk....",
  "......kWWWWWkk..",
  "..aa..kWWWWWWWk.",
  "......kTTTTkTTk.",
  "......kkkkkkkk..",
  "................",
  "................",
  "................",
  "................",
], { k: "#2a3a5a", W: "#e8f0ff", T: "#4fb3d0", a: "#8fe0f0" });

/** 時縮めの指輪 */
export const HOURRING_SPRITE = sprite(RING.map((row, y) => (y === 3 ? "......EeeE......" : y === 4 ? "......EhhE......" : row)), { j: "#7a7a90", J: "#d8d8f0", E: "#5a3ab0", e: "#a07aff", h: "#e8dcff" });

/** 四つ葉の留め具: 金の輪に四つ葉 */
export const CLOVERCLASP_SPRITE = sprite([
  "................",
  ".....kk..kk.....",
  "....kGGkkGGk....",
  "...kGhGGGGhGk...",
  "...kGGGggGGGk...",
  "....kGGggGGk....",
  "...kkGgyygGkk...",
  "..kGGggyyggGGk..",
  "..kGhGGggGGhGk..",
  "..kGGGkGGkGGGk..",
  "...kkk.kgkkkk...",
  ".......kgk......",
  "...yyyyygyyyy...",
  "..yYYYYYYYYYYy..",
  "...yyyyyyyyyy...",
  "................",
], { k: "#1e3a1e", G: "#4fbf5a", g: "#2f7a3a", h: "#b0f0a0", y: "#b08a3a", Y: "#ffe070" });

/** 流れ星のかけら: 尾を引く星 */
export const STARSHARD_SPRITE = sprite([
  "................",
  ".........k......",
  "........kYk.....",
  "........kYk.....",
  ".......kYhYk....",
  "...kkkkkYhYkkkk.",
  "...kYYYYhhYYYYk.",
  "....kYYhhhhYYk..",
  ".....kYhhhhYk...",
  "...a.kYhYYhYk...",
  "..a.kYYYkkYYYk..",
  ".a..kYkk..kkYk..",
  "a..a.k......k...",
  "..a.............",
  ".a..............",
  "................",
], { k: "#6a5320", Y: "#ffd75e", h: "#fffbe0", a: "#7ad0ff" });
