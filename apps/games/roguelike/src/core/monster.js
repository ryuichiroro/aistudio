// モンスターの生成と出現（GD 6 章）。
import { DIRECTIONS, step, toIndex } from "@kit/grid";
import { classById } from "../data/classes.js";
import { SPECIES, speciesById } from "../data/monsters.js";
import { dungeonById, strengthOf } from "../data/dungeons.js";
import { SHINY_MARK, MIDBOSS_MARK } from "../data/messages.js";
import { VINNAGI_TRIAL, bossInfo } from "../data/bosses.js";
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
import { rollNushi } from "./nushi.js";
import { NUSHI_TITLES } from "../data/nushi.js";

/** @typedef {import("@kit/rng").Rng} Rng */
/** @typedef {import("@kit/grid").Point} Point */
/** @typedef {import("./stats.js").Stats} Stats */

/**
 * JSON にできるモンスターの個体。
 * @typedef {object} Monster
 * @property {number} id 出現順の通し番号
 * @property {string} species 種族 id
 * @property {string} [name] 種族名とは別の表示名
 * @property {number} x
 * @property {number} y
 * @property {number} [size] 体の一辺のマス数（大物の敵は 2。なければ 1。x・y は左上のマス。GD 51 章）
 * @property {boolean} [cramped] 大物だが、狭くてまだ 1 マスのままか
 * @property {number} level
 * @property {number} hp 現在の HP
 * @property {Stats} ivs 個体値（以後変わらない）
 * @property {number} [luckUp] 仲間になってから、レベルアップで運が余分に伸びた分（GD 60 章）
 * @property {boolean} shiny 色違いか
 * @property {import("../data/classes.js").ClassId} [role] 仲間のクラス（仲間になったときに選ぶ。GD 157 章）
 * @property {number} [picks] 仲間がまだ選んでいないスキルの数（3 つ目からは 2 つの候補から選ぶ。GD 157 章）
 * @property {Point | null} goal 向かっている先（徘徊の目的地か、最後に見た相手の位置）
 * @property {number} sleep 眠り玉の深い眠りの残りターン（0 なら起きている。攻撃を受けても起きない）
 * @property {number} scale 能力値の倍率（階層の倍率 × 中ボスの倍率。仲間とボスは 1）
 * @property {number} [hpRate] HP だけに掛ける倍率（敵は enemyHpRate(階)、大ボスはさらに BOSS.hpRate。仲間には無い。GD 52・57 章）
 * @property {number} [power] HP・攻撃・防御に掛ける底上げ（敵は foePower(階)。仲間には無い。GD 99 章）
 * @property {Point | null} home 中ボスの持ち場（中ボスでなければ null）
 * @property {number} [alert] 中ボスが相手に気づいてから動かない残りターン（まだ気づいていなければ無い。GD 26.5）
 * @property {number} [charge] 専用の中ボスの数え（手下を呼ぶまでのターン・ワープのクールタイム。GD 24 章）
 * @property {boolean} [split] 分裂する中ボスがもう分かれたか
 * @property {number} [by] 手下なら呼んだ中ボスの id
 * @property {number} [stagger] ひるんだターン（state.turn）。そのターンは何もできない。攻撃を受けても続く（GD 144 章）
 * @property {boolean} [dormant] 眠っている（最初は眠っている種族。近づかれるか傷を負うと起きる。GD 28 章）
 * @property {number} [metTurn] 中ボス・大ボスを主人公が初めて見たターン（図鑑の撃破ターン数の起点。GD 31 章）
 * @property {boolean} [reborn] 特性の暁のよみがえりをもう使ったか（仲間は階が変わると戻る。GD 86 章）
 * @property {boolean} [nushi] ぬしか（GD 32 章。能力値の倍率は scale に入っている）
 * @property {number} [title] ぬしの二つ名（data/nushi.js の NUSHI_TITLES の番号）
 * @property {import("./dungeon.js").Room} [lair] ぬし専用モンスターの住みか（GD 91 章。この部屋から出ない。続く 4 つも同じ章）
 * @property {boolean} [still] 住みかで休んでいる（だれかが入ると目覚める。仲間は狙わない）
 * @property {boolean} [warned] 近づいた警告を出したか
 * @property {boolean} [enraged] 怒ったことを知らせたか
 * @property {boolean} [diagonal] 次の光線が斜めか
 * @property {boolean} [fled] 逃げ出したことをログに出したか（HP が減ると逃げる種族）
 * @property {{ cells: import("@kit/grid").Point[], path?: import("@kit/grid").Point[], rocks?: import("@kit/grid").Point[], turn: number, at?: number, then?: "again" | "swap" | "back" }} [omen] 大ボスが予告したマスと、予告したターン（GD 25 章）。at は打つターン、then は続きの動き（GD 167 章）。rocks は cells のうち岩が落ちるマス。path は突進で体の左上が通るマス
 * @property {number} [fuse] 点火した敵が爆発するまでの残りターン（GD 164 章。下の 2 つも。戦い方のクールタイムは charge）
 * @property {number} [stance] 反撃の構えの残りターン
 * @property {number} [aim] 狙撃する仲間が狙いをつけたターン
 * @property {number} [ward] 燭台のボスの、消えている燭台の数（守りが上がる）
 * @property {boolean} [disguised] アイテムに化けて隠れている（GD 34 章: ツヅラバケ）
 * @property {import("@kit/grid").Dir} [facing] 鏡の向き（ウツシミ）
 * @property {"anger" | "smile"} [mask] 付けている面（オモテガエ。GD 167 章）
 * @property {number} [under] 土の中にいる残りターン（アシモグリ。0 か無しなら地上）
 * @property {Point} [rise] 次のターンに浮かび上がるマス（アシモグリ）
 * @property {boolean} [shade] 倒せない影か（フタツカゲ。by が本体の id）
 * @property {number} [taken] 力をためている間に受けたダメージ（タメヅチ）
 * @property {{ ally: Ally, turns: number }} [swallowed] 飲み込んでいる仲間と、吐き出すまでのターン（マルノミガメ）
 * @property {number} [puppet] 仲間が操られている残りターン（アヤツリコ）
 * @property {number} [armor] 鎧のボスの残りの鎧の層（GD 33 章）
 * @property {number} [gate] 大ボスが越えた HP の関門の数
 * @property {number} [vinnagiForm] 開発用のヴィンナギの形態番号（0 から）
 * @property {number} [vinnagiAction] 今の形態での行動回数
 * @property {number} [vinnagiDefDown] 水や胸の星の露出で守りが下がる残りターン
 * @property {{turn: number, left: boolean, right: boolean}} [vinnagiWings] 同じターンに攻撃された翼
 * @property {boolean} [locked] 大ボスが関門で止まっている（ギミックを解くまで削れない）
 * @property {boolean} [aloft] 風のボスが天井へ舞い上がっている（攻撃が当たらない）
 * @property {{ dir: import("@kit/grid").Dir, turn: number, at?: number }} [wind] 風のボスが知らせた風向きと、知らせたターン、突風の吹くターン（舞い上がっている間だけ）
 * @property {number} [held] 舞い上がった風のボスの突風を、主人公がしのいだ回数（GD 105 章）
 * @property {number} [dashes] 鎧のボスが、続けてかわされた突進の数（GD 114 章）
 * @property {number} [gust] 大ボスの 2 つ目の数え（風・卵）
 * @property {{ locked: boolean, left: number, turns: number }} [hint] 大ボスのヒントを出すまでの数え（GD 102 章）
 * @property {number} [exposed] 暗闇のボスがひるんでいる間の終わりのターン
 * @property {import("./skills.js").SkillSlot[]} skills スキル（最大 SKILL_RULES.max。GD 16 章）
 * @property {import("./skills.js").Ailments} ail スキルの状態異常
 * @property {import("./skills.js").Buff | null} buff 能力アップ
 */

/**
 * 仲間。fuse は合成値（GD 176 章）。累計経験値・自然回復の端数・プレイヤーから見えずに離れているターン数（ワープの判定）・装備・スキルを使うか を持つ。
 * joinedIvs は迎えた時点の個体値、stockId は同行元のストック ID（GD 12.2）、mastery は仲間の極意の倍率（state.allyRate と同じ。GD 195 章）。
 * @typedef {Monster & { exp: number, regen: number, hidden: number, equipment: import("./equipment.js").Equipment, useSkills: boolean, tactic: import("../data/rules.js").Tactic, fuse?: number, joinedIvs?: Stats, stockId?: number, mastery?: number, marbleAt?: Point & { turn: number } }} Ally
 */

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
 * 中ボスを作る（GD 4.1）: Lv = 階 + levelBonus、能力値 × 階層の倍率 × statScale（HP と強さは中ボスごとの倍率も。GD 116 章）、個体値は高めに出る、色違いにならない、持ち場はいるマス。
 * @param {Rng} rng
 * @param {{ id: number, species: string, floor: number, x: number, y: number }} spec
 * @returns {Monster}
 */
export function createMidBoss(rng, spec) {
  const ivs = rollIvs(rng, false, MIDBOSS.ivTries);
  const own = uniqueMidBoss(spec.species);
  const level = spec.floor + MIDBOSS.levelBonus;
  /** @type {Monster} */
  const m = {
    id: spec.id, species: spec.species, x: spec.x, y: spec.y, level, hp: 0, ivs, shiny: false,
    goal: null, sleep: 0, scale: floorScale(spec.floor) * MIDBOSS.statScale, hpRate: enemyHpRate(spec.floor) * (own?.hpRate ?? MIDBOSS.hpRate), power: foePower(spec.floor) * (own?.might ?? 1), home: { x: spec.x, y: spec.y },
    skills: initialSkills(rng, spec.species, level), ail: noAilments(), buff: null,
  };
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
 * その階の敵の HP・攻撃・防御の底上げ（data/rules.js の FOE_POWER。GD 99 章）。
 * @param {number} floor
 * @returns {number}
 */
export function foePower(floor) {
  return FOE_POWER[Math.min(FOE_POWER.length, Math.max(1, floor)) - 1];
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
  const m = { id: spec.id, species: spec.species, x: spec.x, y: spec.y, level, hp: 0, ivs: uniformIvs(BOSS.iv), shiny: false, goal: null, sleep: 0, scale: 1, hpRate: enemyHpRate(FLOORS.last) * (own?.hpRate ?? BOSS.hpRate) * bossHpRate, power: foePower(FLOORS.last) * (own?.might ?? 1) * bossPower, home: null,
    skills: initialSkills(/** @type {any} */ (null), spec.species, level), ail: noAilments(), buff: null };
  m.hp = monsterStats(m).hp;
  return m;
}

/**
 * 表示名（ぬしは二つ名が前に付く。色違い・中ボスは印つき）。
 * @param {Pick<Monster, "species" | "shiny"> & { home?: Point | null, nushi?: boolean, title?: number, name?: string }} m
 * @returns {string}
 */
export function monsterName(m) {
  return (m.nushi && m.title !== undefined ? NUSHI_TITLES[m.title] ?? "" : "") + (m.name ?? speciesById(m.species).name) + (m.shiny ? SHINY_MARK : "") + (m.home ? MIDBOSS_MARK : "");
}

/**
 * 個体の現在の能力値（最大値）。倍率 scale があれば各能力に（HP・攻撃・防御には power も）掛けて切り捨て、敵の HP にはさらに hpRate を掛けて四捨五入する。
 * @param {Pick<Monster, "species" | "ivs" | "level" | "role" | "vinnagiForm"> & { scale?: number, hpRate?: number, power?: number, luckUp?: number, fuse?: number }} m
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
  const form = m.vinnagiForm === undefined ? undefined : VINNAGI_TRIAL.forms[m.vinnagiForm];
  if (form) for (const key of /** @type {const} */ (["atk", "def", "spd"])) stats[key] = Math.max(1, Math.floor(stats[key] * form[key]));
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
      const m = createMonster(rng, { id: state.nextId + group.length, species, level: rollLevel(rng, state.floor) + dungeon.levelBonus[Math.min(dungeon.levelBonus.length, state.floor) - 1], x: at.x, y: at.y, scale: floorScale(state.floor), hpRate: enemyHpRate(state.floor), power: foePower(state.floor), shinyScale: dungeon.shinyScale });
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
