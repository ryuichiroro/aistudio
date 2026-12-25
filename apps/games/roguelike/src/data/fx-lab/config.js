// G00 の調整範囲・キャラクターと技のカタログ。ゲームから参照しない。
import { SPECIES } from "../monsters.js";
import { SKILLS } from "../skills.js";
import { DIRECTIONS } from "@kit/grid";

export const STAGE = Object.freeze({ cell: 64, width: 960, height: 640, compareMargin: 2 });
/** オーラ比較に並べる姿。iv は個体値（5 つとも同じ。省くと最小） @type {readonly Readonly<{ name: string, species: string, iv?: number, shiny?: boolean, nushi?: boolean, epic?: boolean }>[]} */
export const AURA_SAMPLES = Object.freeze([
  { name: "SS", species: "mokori", iv: 15 },
  { name: "色違い", species: "mokori", shiny: true },
  { name: "ぬし", species: "mokori", nushi: true },
  { name: "エピック装備", species: "mokori", epic: true },
  { name: "S", species: "mokori", iv: 13 },
  { name: "SS＋色違い", species: "mokori", iv: 15, shiny: true },
  { name: "SS＋ぬし", species: "mokori", iv: 15, nushi: true },
  { name: "SS＋エピック", species: "mokori", iv: 15, epic: true },
]);
/** 炎上比較に並べる姿（species がなければ主人公） @type {readonly Readonly<{ id: string, name: string, species?: string, size?: number, iv?: number, ally?: boolean }>[]} */
export const BURN_SAMPLES = Object.freeze([
  { id: "foe", name: "ふつうの敵", species: "mokori" },
  { id: "big", name: "大きい敵", species: "ooguro", size: 2 },
  { id: "hero", name: "主人公" },
  { id: "ss", name: "SS の仲間", species: "mokori", iv: 15, ally: true },
]);
export const FRAME_MS = 1000 / 60;
export const SAMPLE_RATIO = 0.47;
export const NOTIFY_MS = 2400;
export const METRIC_MS = 400;
export const STORE_KEY = "roguelike.dev.fx-lab.presets";
export const SPEEDS = [0.1, 0.25, 0.5, 1, 1.5, 2, 3];
export const RESULTS = { auto: "技に合わせる", hit: "通常ヒット", critical: "クリティカル", venom: "毒ダメージ", miss: "ミス", blocked: "無効", defeat: "撃破", heal: "回復", boost: "強化", weaken: "弱体", blast: "大ボスの範囲攻撃" };
export const FORMS = { row: "横並び", line: "縦列", fan: "扇形" };
export const DIRS = Object.fromEntries(DIRECTIONS.map((d, i) => [d, ["↑ 上", "↗ 右上", "→ 右", "↘ 右下", "↓ 下", "↙ 左下", "← 左", "↖ 左上"][i]]));
/** @type {Record<string,string>} */
export const KINDS = { normal: "通常攻撃", strike: "近接", ranged: "遠距離", area: "範囲", heal: "回復", buff: "強化", status: "状態異常", cure: "治療", hex: "弱体", partyHeal: "全体回復", summon: "招集", daunt: "威圧", dash: "移動" };
export const CATALOG = [{ id: "", name: KINDS.normal, kind: "normal", desc: "武器や技を指定しない通常の一撃。", cooldown: 0 }, ...SKILLS];
const normal = SPECIES.filter(s => !s.unique && !s.boss);
/** @param {typeof normal} list @param {string} [side] */
const actors = (list, side = "enemy") => list.map(s => ({ id: side + ":" + s.id, name: s.name }));
export const GROUPS = {
  主人公: [{ id: "player", name: "主人公" }],
  仲間: actors(SPECIES.filter(s => !s.boss), "ally"),
  通常モンスター: actors(normal),
  中ボス: actors(SPECIES.filter(s => s.unique && !s.lord)),
  大ボス: actors(SPECIES.filter(s => s.boss)),
  ぬし専用: actors(SPECIES.filter(s => s.lord)),
  ぬし: actors(normal, "nushi"),
};
const ids = new Set(Object.values(GROUPS).flat().map(a => a.id));
/** @typedef {{attacker:string,target:string,skill:string,result:keyof typeof RESULTS,amount:number,targets:number,distance:number,direction:import("@kit/grid").Dir,formation:keyof typeof FORMS,size:number,glow:number,opacity:number,duration:number,count:number,velocity:number,shake:number,color:string,sound:boolean,speed:number}} Config */
/** @type {Readonly<Config>} */
export const DEFAULTS = Object.freeze({
  attacker: "player", target: "enemy:ooguro", skill: "frostlance", result: "auto",
  amount: 128, targets: 1, distance: 4, direction: "e", formation: "row",
  size: 1, glow: 1, opacity: 1, duration: 1, count: 1, velocity: 3, shake: 1, color: "", sound: false, speed: 1,
});
/** [下限, 上限, 刻み, 表示名] @satisfies {Record<string,[number,number,number,string]>} */
export const RANGES = {
  size: [0.25, 3, 0.05, "サイズ"], glow: [0, 3, 0.05, "発光強度"], opacity: [0, 1, 0.01, "透明度（不透明度）"],
  duration: [0.25, 4, 0.05, "演出時間"], count: [0, 4, 0.1, "パーティクル数"], velocity: [0, 3, 0.05, "粒子速度"],
  shake: [0, 4, 0.1, "画面振動"],
};
export const LIMITS = { amount: [0, 999999], targets: [1, 5], distance: [1, 6] };
/** 全項目を検査し、不明な技、値域外の数値や余分なキーは読み込まない。 @param {unknown} value @returns {value is Config} */
export function validConfig(value) {
  if (!value || typeof value !== "object") return false;
  const v = /** @type {Record<string,unknown>} */ (value);
  if (Object.keys(v).length !== Object.keys(DEFAULTS).length ||
    !Object.entries(DEFAULTS).every(([k,x]) => Object.hasOwn(v,k) && typeof v[k] === typeof x)) return false;
  const c = /** @type {Config} */ (value);
  return ids.has(c.attacker) && ids.has(c.target) && CATALOG.some(s => s.id === c.skill)
    && Object.hasOwn(RESULTS,c.result) && Object.hasOwn(FORMS,c.formation) && DIRECTIONS.includes(c.direction)
    && SPEEDS.includes(c.speed) && (c.color === "" || /^#[0-9a-f]{6}$/i.test(c.color))
    && Object.entries({ ...RANGES,...LIMITS }).every(([k,[min,max]]) => {
      const n = v[k];
      return typeof n === "number" && n >= min && n <= max && (!Object.hasOwn(LIMITS,k) || Number.isInteger(n));
    });
}
