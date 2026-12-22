// モンスターの弾の一覧。新しい弾は data/waves/<名前>.js に 1 ファイルで書き、WAVES に 1 行足すと、種族・技・習得・属性・ぬしの技・説明・クラス・絵の全部の表に入る（足し方は docs/ARCHITECTURE.md「モンスターの足し方」）。
// 循環 import を避けるため、ここと弾のファイルから monsters.js・skills.js など「まとめた表」は読まない（型だけは可）。
import { BOSS_UNLOCK_DESC, BOSS_UNLOCK_ELEMENTS, BOSS_UNLOCK_LEARNSETS, BOSS_UNLOCK_NUSHI, BOSS_UNLOCK_SKILLS, BOSS_UNLOCK_SPECIES } from "./boss-unlock.js";
import { NEWCOMER_ELEMENTS, NEWCOMER_LEARNSETS, NEWCOMER_NUSHI_SKILLS, NEWCOMER_SKILLS, NEWCOMER_SPECIES } from "./newcomers.js";
import { NEWCOMER2_DESC, NEWCOMER2_ELEMENTS, NEWCOMER2_LEARNSETS, NEWCOMER2_NUSHI_SKILLS, NEWCOMER2_SKILLS, NEWCOMER2_SPECIES } from "./newcomers2.js";
import { NEWCOMER3_DESC, NEWCOMER3_ELEMENTS, NEWCOMER3_LEARNSETS, NEWCOMER3_NUSHI_SKILLS, NEWCOMER3_SKILLS, NEWCOMER3_SPECIES } from "./newcomers3.js";
import { NEWCOMER4_DESC, NEWCOMER4_ELEMENTS, NEWCOMER4_LEARNSETS, NEWCOMER4_NUSHI_SKILLS, NEWCOMER4_SKILLS, NEWCOMER4_SPECIES } from "./newcomers4.js";
import { SUPPORT_ELEMENTS, SUPPORT_LEARNSETS, SUPPORT_NUSHI_SKILLS, SUPPORT_SKILLS, SUPPORT_SPECIES } from "./supporters.js";
import { LEGEND_WAVE } from "./waves/legend.js";

/** @typedef {import("./monsters.js").Species} Species */
/** @typedef {import("./skill-fx.js").Element} Element */
/** @typedef {{ id: string, level: number }} Learn 覚えるスキルと、覚えられる Lv */
/** @typedef {{ element: Element, skill: import("./skills.js").Skill }} WaveSkill 技と、その属性 */

/**
 * @typedef {object} WaveMonster 1 体分。どれも省けない（欠けると test/waves.test.js が落ちる）
 * @property {Omit<Species, "floors"> & Partial<Species>} species 種族（弾で同じ項目は Wave.common に書く）
 * @property {import("./classes.js").ClassId} role おすすめのクラス
 * @property {readonly Learn[]} learn 習得候補
 * @property {Learn | null} trick 攻撃の個性のスキル（data/skills3.js）を 1 つ。補助のスキルだけを覚えるサポート向けの種族（GD 157 章）は null
 * @property {WaveSkill} nushi ぬしの特技（id は n + 種族 id の先頭を大文字にしたもの）
 * @property {string} desc 図鑑の説明
 */

/**
 * @typedef {object} Wave 弾の 1 ファイルの形
 * @property {Partial<Species>} [common] 弾の全員に付く項目（出現階・解放条件など）
 * @property {readonly WaveSkill[]} [skills] この弾で新しく足す、ぬし専用でない技
 * @property {readonly WaveMonster[]} monsters
 * @property {Readonly<Record<string, import("./sprites/index.js").MonsterSprite>>} sprites 種族 id → 絵（データは data/sprites/ に置く）
 */

/**
 * @typedef {object} WaveTables 1 弾分を表の形にしたもの
 * @property {readonly Readonly<Species>[]} species
 * @property {readonly import("./skills.js").Skill[]} skills
 * @property {Readonly<Record<string, { learn: readonly Learn[] }>>} learnsets
 * @property {Readonly<Record<string, Element>>} elements スキル id → 属性
 * @property {Readonly<Record<string, string>>} nushi 種族 id → ぬしの特技の id
 * @property {Readonly<Record<string, string>>} [desc] 種族 id → 図鑑の説明
 * @property {Wave} [wave] 元の弾（前の形のファイルにはない）
 */

/**
 * 弾の 1 ファイルを表の形に直す。
 * @param {Wave} wave
 * @returns {WaveTables}
 */
export function tablesOf(wave) {
  const { common = {}, skills = [], monsters } = wave;
  const own = [...skills, ...monsters.flatMap((m) => m.nushi ?? [])];
  return {
    wave,
    species: monsters.map(({ species: s }) => Object.freeze(/** @type {Species} */ ({ ...s, base: Object.freeze(s.base), growth: Object.freeze(s.growth), ...common }))),
    skills: own.map((k) => k.skill),
    learnsets: byId(monsters, (m) => ({ learn: m.learn ?? [] })),
    elements: Object.fromEntries(own.map((k) => [k.skill.id, k.element])),
    nushi: byId(monsters.filter((m) => m.nushi), (m) => m.nushi.skill.id),
    desc: byId(monsters, (m) => m.desc),
  };
}

const legend = tablesOf(LEGEND_WAVE);

/** 弾の一覧（この順に表へ並ぶ。抽選と図鑑の順に効くので、前からあるものの順は変えない） @type {readonly WaveTables[]} */
export const WAVES = Object.freeze([
  // 前の形のファイル。中身に手を入れるときに data/waves/ へ移す（絵・攻撃の個性・クラスは sprites/newcomers-all.js・skills3.js・classes.js にある）
  { species: NEWCOMER_SPECIES, skills: NEWCOMER_SKILLS, learnsets: NEWCOMER_LEARNSETS, elements: NEWCOMER_ELEMENTS, nushi: NEWCOMER_NUSHI_SKILLS },
  { species: NEWCOMER2_SPECIES, skills: NEWCOMER2_SKILLS, learnsets: NEWCOMER2_LEARNSETS, elements: NEWCOMER2_ELEMENTS, nushi: NEWCOMER2_NUSHI_SKILLS, desc: NEWCOMER2_DESC },
  { species: NEWCOMER3_SPECIES, skills: NEWCOMER3_SKILLS, learnsets: NEWCOMER3_LEARNSETS, elements: NEWCOMER3_ELEMENTS, nushi: NEWCOMER3_NUSHI_SKILLS, desc: NEWCOMER3_DESC },
  { species: NEWCOMER4_SPECIES, skills: NEWCOMER4_SKILLS, learnsets: NEWCOMER4_LEARNSETS, elements: NEWCOMER4_ELEMENTS, nushi: NEWCOMER4_NUSHI_SKILLS, desc: NEWCOMER4_DESC },
  // 習得候補の表だけは第5弾が前に並んでいたので、その順を保つ
  { species: BOSS_UNLOCK_SPECIES, skills: BOSS_UNLOCK_SKILLS, learnsets: { ...legend.learnsets, ...BOSS_UNLOCK_LEARNSETS }, elements: BOSS_UNLOCK_ELEMENTS, nushi: BOSS_UNLOCK_NUSHI, desc: BOSS_UNLOCK_DESC },
  legend,
  { species: SUPPORT_SPECIES, skills: SUPPORT_SKILLS, learnsets: SUPPORT_LEARNSETS, elements: SUPPORT_ELEMENTS, nushi: SUPPORT_NUSHI_SKILLS },
  // 新しい弾はここへ: tablesOf(〇〇_WAVE),
]);

/** 弾の種族を並べたもの @type {readonly Readonly<Species>[]} */
export const WAVE_SPECIES = Object.freeze(WAVES.flatMap((t) => t.species));
/** 弾で足したスキル（ぬしの特技も） */
export const WAVE_SKILLS = Object.freeze(WAVES.flatMap((t) => t.skills));
/** 種族 id → 習得候補 */
export const WAVE_LEARNSETS = merged(WAVES.map((t) => t.learnsets));
/** スキル id → 属性 */
export const WAVE_ELEMENTS = merged(WAVES.map((t) => t.elements));
/** 種族 id → ぬしの特技の id */
export const WAVE_NUSHI = merged(WAVES.map((t) => t.nushi));
/** 種族 id → 図鑑の説明 */
export const WAVE_DESC = merged(WAVES.map((t) => t.desc ?? {}));

const files = WAVES.flatMap((t) => t.wave ?? []);
const monsters = files.flatMap((w) => w.monsters);

/** 種族 id → 絵（新しい形の弾だけ） */
export const WAVE_SPRITES = merged(files.map((w) => w.sprites));
/** 種族 id → おすすめのクラス（新しい形の弾だけ） */
export const WAVE_ROLES = byId(monsters, (m) => m.role);

/**
 * 攻撃の個性のスキルを覚える種族と Lv（新しい形の弾だけ）。
 * @param {string} skill スキル id
 * @returns {Record<string, number>}
 */
export function waveLearners(skill) {
  return Object.fromEntries(monsters.flatMap((m) => (m.trick?.id === skill ? [[m.species.id, m.trick.level]] : [])));
}

const supportOnly = new Set([...Object.keys(SUPPORT_LEARNSETS), ...monsters.filter((m) => m.trick === null).map((m) => m.species.id)]);

/**
 * 補助のスキルだけを覚えるサポート向けの種族か（GD 157 章）。
 * @param {string} species 種族 id
 * @returns {boolean}
 */
export function isSupportOnly(species) {
  return supportOnly.has(species);
}

/** @template T @param {readonly WaveMonster[]} list @param {(m: WaveMonster) => T} pick @returns {Readonly<Record<string, T>>} */
function byId(list, pick) {
  return Object.freeze(Object.fromEntries(list.map((m) => [m.species.id, pick(m)])));
}

/** @template T @param {readonly Readonly<Record<string, T>>[]} tables @returns {Readonly<Record<string, T>>} */
function merged(tables) {
  return Object.freeze(Object.assign({}, ...tables));
}
