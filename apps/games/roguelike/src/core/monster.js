// モンスターの生成と出現（GD 6 章）。
import { toIndex } from "@kit/grid";
import { SPECIES, speciesById } from "../data/monsters.js";
import { SHINY_MARK, MIDBOSS_MARK } from "../data/messages.js";
import { BOSS, FLOOR_SCALE, MIDBOSS, SPAWN, STAT_KEYS } from "../data/rules.js";
import { randomPointInRoom } from "./dungeon.js";
import { computeStats, rollIvs, rollShiny, uniformIvs } from "./stats.js";
import { roomAt, visibleIndices } from "./vision.js";
import { isWalkable } from "./map.js";
import { initialSkills, noAilments } from "./skills.js";

/** @typedef {import("@kit/rng").Rng} Rng */
/** @typedef {import("@kit/grid").Point} Point */
/** @typedef {import("./stats.js").Stats} Stats */

/**
 * JSON にできるモンスターの個体。
 * @typedef {object} Monster
 * @property {number} id 出現順の通し番号
 * @property {string} species 種族 id
 * @property {number} x
 * @property {number} y
 * @property {number} level
 * @property {number} hp 現在の HP
 * @property {Stats} ivs 個体値（以後変わらない）
 * @property {boolean} shiny 色違いか
 * @property {Point | null} goal 向かっている先（徘徊の目的地か、最後に見た相手の位置）
 * @property {number} sleep 眠り玉の深い眠りの残りターン（0 なら起きている。攻撃を受けても起きない）
 * @property {number} scale 能力値の倍率（階層の倍率 × 中ボスの倍率。仲間とボスは 1）
 * @property {Point | null} home 中ボスの持ち場（中ボスでなければ null）
 * @property {number} [alert] 中ボスが相手に気づいてから動かない残りターン（まだ気づいていなければ無い。GD 26.5）
 * @property {number} [charge] 専用の中ボスの数え（手下を呼ぶまでのターン・ワープのクールタイム。GD 24 章）
 * @property {boolean} [split] 分裂する中ボスがもう分かれたか
 * @property {number} [by] 手下なら呼んだ中ボスの id
 * @property {{ cells: import("@kit/grid").Point[], turn: number }} [omen] 大ボスが予告したマスと、予告したターン（GD 25 章）
 * @property {number} [ward] 燭台のボスの、消えている燭台の数（守りが上がる）
 * @property {import("./skills.js").SkillSlot[]} skills スキル（最大 SKILL_RULES.max。GD 16 章）
 * @property {import("./skills.js").Ailments} ail スキルの状態異常
 * @property {import("./skills.js").Buff | null} buff 能力アップ
 */

/**
 * 仲間。累計経験値・自然回復の端数・プレイヤーから見えずに離れているターン数（ワープの判定）・装備・スキルを使うか を持つ。
 * @typedef {Monster & { exp: number, regen: number, hidden: number, equipment: import("./equipment.js").Equipment, useSkills: boolean, tactic: import("../data/rules.js").Tactic }} Ally
 */

/**
 * 個体を作る。色違い → 個体値 → スキル（Lv までの習得判定）の順に決める。HP は最大値で始まる。scale の既定は 1。
 * @param {Rng} rng
 * @param {{ id: number, species: string, level: number, x: number, y: number, scale?: number }} spec
 * @returns {Monster}
 */
export function createMonster(rng, spec) {
  const shiny = rollShiny(rng);
  const ivs = rollIvs(rng, shiny);
  const skills = initialSkills(rng, spec.species, spec.level);
  /** @type {Monster} */
  const m = { id: spec.id, species: spec.species, x: spec.x, y: spec.y, level: spec.level, hp: 0, ivs, shiny, goal: null, sleep: 0, scale: spec.scale ?? 1, home: null, skills, ail: noAilments(), buff: null };
  m.hp = monsterStats(m).hp;
  return m;
}

/**
 * 中ボスを作る（GD 4.1）: Lv = 階 + levelBonus、能力値 × 階層の倍率 × statScale、色違いにならない、持ち場はいるマス。rng は 4 回進む。
 * @param {Rng} rng
 * @param {{ id: number, species: string, floor: number, x: number, y: number }} spec
 * @returns {Monster}
 */
export function createMidBoss(rng, spec) {
  const ivs = rollIvs(rng, false);
  const level = spec.floor + MIDBOSS.levelBonus;
  /** @type {Monster} */
  const m = {
    id: spec.id, species: spec.species, x: spec.x, y: spec.y, level, hp: 0, ivs, shiny: false,
    goal: null, sleep: 0, scale: floorScale(spec.floor) * MIDBOSS.statScale, home: { x: spec.x, y: spec.y },
    skills: initialSkills(rng, spec.species, level), ail: noAilments(), buff: null,
  };
  m.hp = monsterStats(m).hp;
  return m;
}

/**
 * 階層の倍率: 1 + perFloor × (階 − 1)。
 * @param {number} floor
 * @returns {number}
 */
export function floorScale(floor) {
  return 1 + FLOOR_SCALE.perFloor * (floor - 1);
}

/**
 * ボスを作る（Lv・個体値は BOSS の固定値、色違いにならない。rng は使わない）。
 * @param {{ id: number, species: string, x: number, y: number }} spec
 * @returns {Monster}
 */
export function createBoss(spec) {
  const ivs = uniformIvs(BOSS.iv);
  const hp = computeStats(speciesById(spec.species), ivs, BOSS.level).hp;
  return { id: spec.id, species: spec.species, x: spec.x, y: spec.y, level: BOSS.level, hp, ivs, shiny: false, goal: null, sleep: 0, scale: 1, home: null,
    skills: initialSkills(/** @type {any} */ (null), spec.species, BOSS.level), ail: noAilments(), buff: null };
}

/**
 * 表示名（色違い・中ボスは印つき）。
 * @param {Pick<Monster, "species" | "shiny"> & { home?: Point | null }} m
 * @returns {string}
 */
export function monsterName(m) {
  return speciesById(m.species).name + (m.shiny ? SHINY_MARK : "") + (m.home ? MIDBOSS_MARK : "");
}

/**
 * 個体の現在の能力値（最大値）。倍率 scale があれば各能力に掛けて切り捨てる。
 * @param {Pick<Monster, "species" | "ivs" | "level"> & { scale?: number }} m
 * @returns {Stats}
 */
export function monsterStats(m) {
  const stats = computeStats(speciesById(m.species), m.ivs, m.level);
  const scale = m.scale ?? 1;
  if (scale === 1) return stats;
  for (const k of STAT_KEYS) stats[k] = Math.floor(stats[k] * scale);
  return stats;
}

/**
 * その階に通常の出現で出る種族の id（ボスは含まない）。
 * @param {number} floor
 * @returns {string[]}
 */
export function speciesForFloor(floor) {
  return SPECIES.filter((s) => !s.boss && !s.unique && floor >= s.floors.min && floor <= s.floors.max).map((s) => s.id);
}

/**
 * 敵の Lv: 階数 + rng(−1〜+1)、最低 1。
 * @param {Rng} rng
 * @param {number} floor
 * @returns {number}
 */
export function rollLevel(rng, floor) {
  return Math.max(SPAWN.minLevel, floor + rng.int(-SPAWN.levelSpread, SPAWN.levelSpread));
}

/**
 * プレイヤーから見えない空いた床に 1 体出す。出せる場所がなければ null。
 * なるべくプレイヤーのいない部屋を選ぶ。
 * @param {Rng} rng
 * @param {{ floor: number, map: import("./dungeon.js").DungeonMap, player: Point, monsters: Monster[], allies: Monster[], nextId: number }} state
 * @returns {Monster | null}
 */
export function spawnMonster(rng, state) {
  const { map, player, monsters } = state;
  const here = roomAt(map, player);
  const rooms = map.rooms.filter((r) => r !== here);
  const candidates = rooms.length > 0 ? rooms : map.rooms;
  const visible = new Set(visibleIndices(map, player));
  for (let i = 0; i < SPAWN.placeAttempts; i++) {
    const p = randomPointInRoom(rng, rng.pick(candidates));
    const taken = !isWalkable(map, p) || (p.x === player.x && p.y === player.y) || [...monsters, ...state.allies].some((m) => m.x === p.x && m.y === p.y);
    if (taken || visible.has(toIndex(p, map.width))) continue;
    const species = rng.pick(speciesForFloor(state.floor));
    return createMonster(rng, { id: state.nextId, species, level: rollLevel(rng, state.floor), x: p.x, y: p.y, scale: floorScale(state.floor) });
  }
  return null;
}
