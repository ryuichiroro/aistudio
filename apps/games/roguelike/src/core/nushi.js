// ぬし（GD 32 章）: 雑魚の出現時の判定と、ぬしにする処理。数値・二つ名・特技は data/nushi.js。
import { NUSHI, NUSHI_SKILLS, NUSHI_TITLES } from "../data/nushi.js";
import { dungeonById } from "../data/dungeons.js";
import { nushiCallRate } from "./passive-effects.js";
import { speciesById } from "../data/monsters.js";
import { SKILL_RULES } from "../data/skills.js";
import { monsterStats } from "./monster.js";

/** @typedef {import("@kit/rng").Rng} Rng */
/** @typedef {import("./monster.js").Monster} Monster */

/**
 * いまの階のぬしの出方。nushiFrom より浅い階は、通常ダンジョンと同じ（GD 279 章）。
 * @param {{ floor: number, dungeon?: string }} state
 * @returns {{ scale: number, sure: number }} 出現率の倍率と、入ったときに必ずぬしにする数
 */
export function nushiRule({ floor, dungeon }) {
  const own = dungeonById(dungeon);
  const { nushiScale, nushiSure } = floor < (own.nushiFrom ?? 1) ? dungeonById() : own;
  return { scale: nushiScale, sure: nushiSure };
}

/**
 * いまの階で 1 体がぬしになる確率: rate × (1 + perFloor × (階 − 1)) × 香炉の倍率 × ぬし寄せの倍率（GD 158 章） × ダンジョンの倍率（GD 188 章） × 開発用の倍率（1 を超えない）。
 * @param {{ floor: number, dungeon?: string, nushiLure?: number, nushiScale?: number, player?: object }} state
 * @returns {number}
 */
export function nushiChance(state) {
  return Math.min(1, NUSHI.rate * (1 + NUSHI.perFloor * (state.floor - 1)) * (state.nushiLure ?? 1) * nushiCallRate(state) * nushiRule(state).scale * (state.nushiScale ?? 1));
}

/** ダンジョンの、ふつうのぬしの能力の倍率 @param {string} [dungeon] なければ通常 @returns {number} */
export const nushiStat = (dungeon) => dungeonById(dungeon).nushiStat ?? NUSHI.statScale;

/**
 * ぬしになれる種族か（雑魚だけ。大ボス・専用の中ボスはならない）。
 * @param {string} species
 * @returns {boolean}
 */
export function canBeNushi(species) {
  const s = speciesById(species);
  return !s.boss && !s.unique && NUSHI_SKILLS[species] !== undefined;
}

/**
 * 出たばかりの雑魚 m がぬしになるかを決め、なればぬしにする（m を書き換える）。判定で rng は必ず 1 回進み、なったときは二つ名でもう 1 回進む。
 * 中ボス（持ち場がある）・ボスはならない。ぬしになったら true。
 * @param {Rng} rng
 * @param {{ floor: number, dungeon?: string, nushiLure?: number, nushiScale?: number, player?: object }} state
 * @param {Monster} m
 * @returns {boolean}
 */
export function rollNushi(rng, state, m) {
  const roll = rng.float();
  if (m.home || !canBeNushi(m.species) || roll >= nushiChance(state)) return false;
  makeNushi(m, rng.int(0, NUSHI_TITLES.length - 1), nushiStat(state.dungeon));
  return true;
}

/**
 * ぬしでない雑魚 count 体を選んでぬしにし、なった個体を返す（m を書き換える。候補が足りなければいるだけ。ぬしの巣窟。GD 192 章）。count が 0 なら rng は進まない。
 * @param {Rng} rng
 * @param {readonly Monster[]} mobs
 * @param {number} count
 * @param {string} [dungeon] なければ通常
 * @returns {Monster[]}
 */
export function makeSureNushi(rng, mobs, count, dungeon) {
  if (count <= 0) return [];
  const chosen = rng.shuffle(mobs.filter((m) => !m.nushi && !m.home && canBeNushi(m.species))).slice(0, count);
  for (const m of chosen) makeNushi(m, rng.int(0, NUSHI_TITLES.length - 1), nushiStat(dungeon));
  return chosen;
}

/**
 * m をぬしにする: 印と二つ名、能力値 × stat、専用の特技（スキルが埋まっていれば最後のものと入れ替える）。HP は最大に。
 * @param {Monster} m
 * @param {number} title NUSHI_TITLES の番号
 * @param {number} [stat] 能力の倍率
 */
export function makeNushi(m, title, stat = NUSHI.statScale) {
  m.nushi = true;
  m.title = title;
  m.scale *= stat;
  const skill = { id: NUSHI_SKILLS[m.species], cd: 0 };
  if (!m.skills.some((s) => s.id === skill.id)) {
    if (m.skills.length < SKILL_RULES.max) m.skills.push(skill);
    else m.skills[m.skills.length - 1] = skill;
  }
  m.hp = monsterStats(m).hp;
}
