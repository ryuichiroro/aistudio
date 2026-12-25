// モンスターの生成と出現（GD 6 章）。
import { DIRECTIONS, step, toIndex } from "@kit/grid";
import { classById } from "../data/classes.js";
import { SPECIES, speciesById } from "../data/monsters.js";
import { dungeonById, strengthOf } from "../data/dungeons.js";
import { SHINY_MARK, MIDBOSS_MARK } from "../data/messages.js";
import { bossInfo } from "../data/bosses.js";
import { BEHAVIOR, BOSS, ENEMY_HP_RATE, FLOORS, FLOOR_HP_RATE, FLOOR_SCALE, FOE_POWER, MIDBOSS, SPAWN, STAT_KEYS } from "../data/rules.js";
import { FUSE } from "../data/fuse.js";
import { randomPointInRoom } from "./dungeon.js";
import { uniqueMidBoss } from "../data/midbosses.js";
import { computeStats, rollIvs, rollShiny, uniformIvs } from "./stats.js";
import { roamRooms, roomAt, visibleIndices } from "./vision.js";
import { covers } from "./body.js";
import { isWalkable } from "./map.js";
import { enlarge } from "./units.js";
import { initialSkills, noAilments } from "./skills.js";
import { makeElite } from "./elite.js";
import { rollNushi } from "./nushi.js";
import { NUSHI_TITLES } from "../data/nushi.js";
import { ELITES } from "../data/elites.js";
import { LORD_TEXT } from "../data/lords.js";

/** @typedef {import("@kit/rng").Rng} Rng */
/** @typedef {import("@kit/grid").Point} Point */
/** @typedef {import("./stats.js").Stats} Stats */
/** @typedef {import("./monster-type.js").Monster} Monster */
/** @typedef {import("./monster-type.js").Ally} Ally */

/**
 * 個体を作る。色違い → 個体値 → スキル（Lv までの習得判定）の順に決める。HP は最大値で始まる。scale の既定は 1、hpRate の既定は ENEMY_HP_RATE（階の敵には enemyHpRate(階) を渡す）。
 * @param {Rng} rng
 * @param {{ id: number, species: string, level: number, x: number, y: number, scale?: number, hpRate?: number, power?: number, shinyScale?: number }} spec shinyScale は色違いの出現率の倍率
 * @returns {Monster}
 */
export function createMonster(rng, spec) {
  const shiny = rollShiny(rng, spec.shinyScale);
  const ivs = rollIvs(rng, shiny);
  const skills = initialSkills(rng, spec.species, spec.level);
  /** @type {Monster} */
  const m = { id: spec.id, species: spec.species, x: spec.x, y: spec.y, level: spec.level, hp: 0, ivs, shiny, goal: null, sleep: 0, scale: spec.scale ?? 1, hpRate: spec.hpRate ?? ENEMY_HP_RATE, power: spec.power ?? 1, home: null, skills, ail: noAilments(), buff: null };
  m.hp = monsterStats(m).hp;
  return m;
}

/**
 * 中ボスを作る（GD 4.1）: Lv = 階 + levelBonus、能力値 × 階層の倍率 × statScale（HP と強さは中ボスごとの倍率も。GD 116 章）、個体値は高めに出る、色違いにならない、持ち場はいるマス。eliteMidboss のダンジョンでは必ず特殊個体（GD 277 章）。
 * @param {Rng} rng
 * @param {{ id: number, species: string, floor: number, x: number, y: number, dungeon?: string }} spec dungeon がなければ通常
 * @returns {Monster}
 */
export function createMidBoss(rng, spec) {
  const ivs = rollIvs(rng, false, MIDBOSS.ivTries);
  const own = uniqueMidBoss(spec.species);
  const level = spec.floor + MIDBOSS.levelBonus;
  /** @type {Monster} */
  const m = {
    id: spec.id, species: spec.species, x: spec.x, y: spec.y, level, hp: 0, ivs, shiny: false,
    goal: null, sleep: 0, scale: floorScale(spec.floor) * MIDBOSS.statScale, hpRate: enemyHpRate(spec.floor) * (own?.hpRate ?? MIDBOSS.hpRate), power: foePower(spec.floor, spec.dungeon) * (own?.might ?? 1), home: { x: spec.x, y: spec.y },
    skills: initialSkills(rng, spec.species, level), ail: noAilments(), buff: null,
  };
  if (dungeonById(spec.dungeon).eliteMidboss) makeElite(m);
  m.hp = monsterStats(m).hp;
  return m;
}

/**
 * 階層の倍率（data/rules.js の FLOOR_SCALE の表）。
 * @param {number} floor
 * @returns {number}
 */
export function floorScale(floor) {
  return FLOOR_SCALE[Math.min(FLOOR_SCALE.length, Math.max(1, floor)) - 1];
}

/**
 * その階の敵の HP だけに掛ける倍率（ENEMY_HP_RATE × 階ごとの FLOOR_HP_RATE）。
 * @param {number} floor
 * @returns {number}
 */
export function enemyHpRate(floor) {
  return ENEMY_HP_RATE * FLOOR_HP_RATE[Math.min(FLOOR_HP_RATE.length, Math.max(1, floor)) - 1];
}

/**
 * その階の敵の HP・攻撃・防御の底上げ（data/rules.js の FOE_POWER × ダンジョンの foePowerUp。GD 99・222 章）。
 * @param {number} floor
 * @param {string} [dungeon] なければ通常
 * @returns {number}
 */
export function foePower(floor, dungeon) {
  const i = Math.min(FOE_POWER.length, Math.max(1, floor)) - 1;
  return FOE_POWER[i] * dungeonById(dungeon).foePowerUp[i];
}

/**
 * ボスを作る（Lv・個体値は BOSS の固定値で、Lv と HP・攻撃・防御はダンジョンごとに上がる。GD 190 章。色違いにならない。rng は使わない）。
 * @param {{ id: number, species: string, x: number, y: number, dungeon?: string }} spec dungeon がなければ通常
 * @returns {Monster}
 */
export function createBoss(spec) {
  const { bossLevelBonus, bossPower, bossHpRate } = dungeonById(spec.dungeon);
  const [own, level] = [bossInfo(spec.species), BOSS.level + bossLevelBonus];
  /** @type {Monster} */
  const m = { id: spec.id, species: spec.species, x: spec.x, y: spec.y, level, hp: 0, ivs: uniformIvs(BOSS.iv), shiny: false, goal: null, sleep: 0, scale: 1, hpRate: enemyHpRate(FLOORS.last) * (own?.hpRate ?? BOSS.hpRate) * bossHpRate, power: foePower(FLOORS.last, spec.dungeon) * (own?.might ?? 1) * bossPower, home: null,
    skills: initialSkills(/** @type {any} */ (null), spec.species, level), ail: noAilments(), buff: null };
  m.hp = monsterStats(m).hp;
  return m;
}

/**
 * 表示名（ぬしと特殊個体は二つ名が前に付く。色違い・中ボスは印つき。住みかのぬし専用モンスターは、対面の窓を読むまで伏せる: GD 225 章）。
 * @param {Pick<Monster, "species" | "shiny"> & { home?: Point | null, nushi?: boolean, elite?: boolean, title?: number, name?: string, lair?: unknown, told?: "sign" | "met" }} m
 * @returns {string}
 */
export function monsterName(m) {
  if (m.lair && m.told !== "met") return LORD_TEXT.unknown;
  const own = m.elite ? ELITES[m.species] : undefined;
  return (own ? `${own.title} ` : m.nushi && m.title !== undefined ? NUSHI_TITLES[m.title] ?? "" : "") + (m.name ?? speciesById(m.species).name) + (m.shiny ? SHINY_MARK : "") + (m.home ? MIDBOSS_MARK : "");
}

/**
 * 個体の現在の能力値（最大値）。倍率 scale があれば各能力に（HP・攻撃・防御には power も）掛けて切り捨て、敵の HP にはさらに hpRate を掛けて四捨五入する。
 * @param {Pick<Monster, "species" | "ivs" | "level" | "role"> & { scale?: number, hpRate?: number, power?: number, luckUp?: number, fuse?: number }} m
 * @returns {Stats}
 */
export function monsterStats(m) {
  const species = speciesById(m.species);
  const stats = computeStats(species, m.ivs, m.level, classById(m.role)?.growth);
  const scale = m.scale ?? 1;
  for (const k of STAT_KEYS) {
    const rate = scale * (k === "hp" || k === "atk" || k === "def" ? m.power ?? 1 : 1);
    if (rate !== 1) stats[k] = Math.floor(stats[k] * rate);
  }
  stats.hp = Math.round(stats.hp * (m.hpRate ?? 1)) * (species.finalHpRate ?? 1);
  if (m.fuse) for (const k of STAT_KEYS) stats[k] = Math.round(stats[k] * (1 + FUSE.rate * m.fuse)); // 合成値（GD 176 章）
  stats.luk += m.luckUp ?? 0;
  return stats;
}

/**
 * その階に通常の出現で出る種族の id（ボス・専用の中ボスは含まない）。theme を渡すと、ほかの景色だけに出る種族を除く（GD 28 章）。
 * @param {number} floor
 * @param {string} [theme]
 * @param {number} [ahead] 何階先の種族まで含めるか
 * @param {number} [bossUnlock] 大ボス撃破で解放済みの追加弾。追加種には実際の階を使う。
 * @returns {string[]}
 */
export function speciesForFloor(floor, theme, ahead = 0, bossUnlock = 0) {
  return SPECIES.filter((s) => !s.boss && !s.unique && floor <= s.floors.max
    && (s.bossUnlock ? s.bossUnlock <= bossUnlock && floor >= s.floors.min : floor + ahead >= s.floors.min)
    && (theme === undefined || !s.themes || s.themes.includes(theme))).map((s) => s.id);
}

/**
 * その階・景色で出る種族を重みで 1 つ選ぶ。景色の出やすい種族は SPAWN.nativeWeight、ほかは 1。
 * もう出た種族は 1 体ごとに重みが SPAWN.repeatRate 倍になる（GD 146 章）。rng は 1 回進む。
 * @param {Rng} rng
 * @param {number} floor
 * @param {string} theme
 * @param {Readonly<Record<string, number>>} [spawned] 種族 id → もう出た数（state.spawned）
 * @param {Readonly<import("../data/dungeons.js").Dungeon>} [dungeon] 早く出る階と、強さの区分の重み（GD 188 章）
 * @param {number} [bossUnlock] 大ボス撃破で解放済みの追加弾
 * @returns {string}
 */
export function pickSpecies(rng, floor, theme, spawned = {}, dungeon = dungeonById(), bossUnlock = 0) {
  const ids = speciesForFloor(floor, theme, dungeon.floorsAhead, bossUnlock);
  const weights = ids.map((id) => (speciesById(id).themes ? SPAWN.nativeWeight : 1) * dungeon.weights[strengthOf(speciesById(id))] * SPAWN.repeatRate ** (spawned[id] ?? 0));
  let r = rng.float() * weights.reduce((a, w) => a + w, 0);
  for (let i = 0; i < ids.length; i++) {
    r -= weights[i];
    if (r < 0) return ids[i];
  }
  return ids[ids.length - 1];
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
 * プレイヤーから見えない空いた床に出す（GD 6.1・28 章）。種族は階と景色から重みで選ぶ。最初は眠っている種族は眠った状態で、
 * どの 1 体も出たときにぬしになるかを決める（GD 32 章）。群れで出る種族は BEHAVIOR.packSize の数まで隣の空いた床に同じ種族を足す（limit 体を超えない）。出せる場所がなければ空。
 * なるべくプレイヤーのいない部屋を選び、中ボス・大ボスの部屋には出さない（GD 153 章）。id は state.nextId から順に振る（nextId は呼んだ側が進める）。
 * @param {Rng} rng
 * @param {{ floor: number, theme: string, dungeon?: string, spawned?: Record<string, number>, bossUnlock?: number, nushiLure?: number, nushiScale?: number, midRoom?: import("./dungeon.js").Room | null, bossRoom?: import("./dungeon.js").Room | null, map: import("./dungeon.js").DungeonMap, player: Point, monsters: Monster[], allies: Monster[], nextId: number }} state
 * @param {number} [limit] 出してよい数（既定はダンジョンの上限 max までの残り。最低 1）
 * @returns {Monster[]}
 */
export function spawnMonsters(rng, state, limit = dungeonById(state.dungeon).max - state.monsters.length) {
  const dungeon = dungeonById(state.dungeon);
  const { map, player, monsters } = state;
  const here = roomAt(map, player);
  const open = roamRooms(state);
  const rooms = open.filter((r) => r !== here);
  const candidates = rooms.length > 0 ? rooms : open;
  const visible = new Set(visibleIndices(map, player));
  /** @type {Monster[]} */
  const group = [];
  /** @param {Point} p */
  const taken = (p) => !isWalkable(map, p) || (p.x === player.x && p.y === player.y) || [...monsters, ...state.allies, ...group].some((m) => covers(m, p));
  for (let i = 0; i < SPAWN.placeAttempts; i++) {
    const p = randomPointInRoom(rng, rng.pick(candidates));
    if (taken(p) || visible.has(toIndex(p, map.width))) continue;
    const species = pickSpecies(rng, state.floor, state.theme, state.spawned, dungeon, state.bossUnlock);
    /** @param {Point} at */
    const make = (at) => {
      const m = createMonster(rng, { id: state.nextId + group.length, species, level: rollLevel(rng, state.floor) + dungeon.levelBonus[Math.min(dungeon.levelBonus.length, state.floor) - 1], x: at.x, y: at.y, scale: floorScale(state.floor), hpRate: enemyHpRate(state.floor), power: foePower(state.floor, state.dungeon), shinyScale: dungeon.shinyScale });
      if (speciesById(species).trait === "sleeper") m.dormant = true;
      if (rollNushi(rng, state, m)) enlarge({ map, player, allies: state.allies, monsters: [...monsters, ...group] }, m);
      group.push(m);
    };
    make(p);
    if (speciesById(species).trait === "pack") {
      const size = Math.min(rng.int(BEHAVIOR.packSize.min, BEHAVIOR.packSize.max), Math.max(1, limit));
      for (const d of rng.shuffle(DIRECTIONS)) {
        if (group.length >= size) break;
        const q = step(p, d);
        if (!taken(q)) make(q);
      }
    }
    return group;
  }
  return group;
}

/**
 * 中ボスか大ボスかぬし専用モンスターか（眠り粉・縛り縄が短くなる相手）。
 * @param {Monster} m
 * @returns {boolean}
 */
export function isStrongFoe(m) {
  return m.home !== null || m.lair !== undefined || speciesById(m.species).boss === true;
}
