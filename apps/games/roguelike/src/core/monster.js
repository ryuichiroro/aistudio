// モンスターの生成と出現（GD 6 章）。
import { toIndex } from "@kit/grid";
import { SPECIES, speciesById } from "../data/monsters.js";
import { SHINY_MARK } from "../data/messages.js";
import { BOSS, SPAWN } from "../data/rules.js";
import { randomPointInRoom } from "./dungeon.js";
import { computeStats, rollIvs, rollShiny, uniformIvs } from "./stats.js";
import { roomAt, visibleIndices } from "./vision.js";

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
 * @property {number} sleep 眠っている残りターン（0 なら起きている）
 */

/**
 * 仲間。累計経験値・自然回復の端数・プレイヤーから見えずに離れているターン数（ワープの判定）・装備を持つ。
 * @typedef {Monster & { exp: number, regen: number, hidden: number, equipment: import("./equipment.js").Equipment }} Ally
 */

/**
 * 個体を作る。色違い → 個体値の順に決める（rng は 5 回進む）。HP は最大値で始まる。
 * @param {Rng} rng
 * @param {{ id: number, species: string, level: number, x: number, y: number }} spec
 * @returns {Monster}
 */
export function createMonster(rng, spec) {
  const shiny = rollShiny(rng);
  const ivs = rollIvs(rng, shiny);
  const hp = computeStats(speciesById(spec.species), ivs, spec.level).hp;
  return { id: spec.id, species: spec.species, x: spec.x, y: spec.y, level: spec.level, hp, ivs, shiny, goal: null, sleep: 0 };
}

/**
 * ボスを作る（Lv・個体値は BOSS の固定値、色違いにならない。rng は使わない）。
 * @param {{ id: number, x: number, y: number }} spec
 * @returns {Monster}
 */
export function createBoss(spec) {
  const ivs = uniformIvs(BOSS.iv);
  const hp = computeStats(speciesById(BOSS.species), ivs, BOSS.level).hp;
  return { id: spec.id, species: BOSS.species, x: spec.x, y: spec.y, level: BOSS.level, hp, ivs, shiny: false, goal: null, sleep: 0 };
}

/**
 * 表示名（色違いは印つき）。
 * @param {Monster} m
 * @returns {string}
 */
export function monsterName(m) {
  return speciesById(m.species).name + (m.shiny ? SHINY_MARK : "");
}

/**
 * 個体の現在の能力値（最大値）。
 * @param {Monster} m
 * @returns {Stats}
 */
export function monsterStats(m) {
  return computeStats(speciesById(m.species), m.ivs, m.level);
}

/**
 * その階に通常の出現で出る種族の id（ボスは含まない）。
 * @param {number} floor
 * @returns {string[]}
 */
export function speciesForFloor(floor) {
  return SPECIES.filter((s) => !s.boss && floor >= s.floors.min && floor <= s.floors.max).map((s) => s.id);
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
    const taken = (p.x === player.x && p.y === player.y) || [...monsters, ...state.allies].some((m) => m.x === p.x && m.y === p.y);
    if (taken || visible.has(toIndex(p, map.width))) continue;
    const species = rng.pick(speciesForFloor(state.floor));
    return createMonster(rng, { id: state.nextId, species, level: rollLevel(rng, state.floor), x: p.x, y: p.y });
  }
  return null;
}
