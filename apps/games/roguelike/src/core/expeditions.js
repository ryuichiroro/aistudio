// クリア記録とストックの保存データ、冒険開始時の仲間。純粋関数（GD 12.2）。
import { eliteSlots } from "./elite.js";
import { createRng } from "@kit/rng";
import { BOSS_ALLY_SPECIES } from "../data/boss-allies.js";
import { BOSS_CHOICES, formsOf } from "../data/bosses.js";
import { EXPEDITIONS } from "../data/expeditions.js";
import { MESSAGES } from "../data/messages.js";
import { SPECIES, speciesById } from "../data/monsters.js";
import { IV_RANGE, RECRUIT, STAT_KEYS } from "../data/rules.js";
import { allyFromOffer, freeCellNear } from "./allies.js";
import { classById } from "../data/classes.js";
import { allyPower, withMastery } from "./effective.js";
import { monsterName } from "./monster.js";
import { pushLog } from "./log.js";
import { initialSkills } from "./skills.js";
import { nextAllyPick, trimSkills } from "./ally-class.js";
import { finalParty, withSoundFinal } from "./final-party.js";
import { askClass } from "./class-lock.js";
import { expForNext } from "./progress.js";

/** @typedef {import("./reduce.js").GameState} GameState */
/** @typedef {import("./monster.js").Ally} Ally */
/** @typedef {import("./stats.js").Stats} Stats */
/** @typedef {import("../data/classes.js").ClassId} ClassId */
/** @typedef {{ id: number, species: string, ivs: Stats, shiny: boolean, nushi?: boolean, title?: number, elite?: boolean, name: string }} StockEntry */
/** @typedef {{ run: string, at: number, boss: string | null, level: number, turns: number, time: number | null, seed: number, party: { name: string, equipment: string[] }[], equipment: string[], registered?: boolean, hero?: string, final?: import("./final-party.js").FinalParty }} ClearEntry hero は使った主人公の id、final は最終パーティー（どちらも前の記録にはない） */
/** @typedef {{ stock: StockEntry[], clears: ClearEntry[], nextId: number }} Expeditions */

/** @returns {Expeditions} 新しい保存データ */
export function emptyExpeditions() {
  return { stock: [], clears: [], nextId: 1 };
}

/** @param {unknown} value @returns {value is Record<string, unknown>} */
const object = (value) => value !== null && typeof value === "object" && !Array.isArray(value);
/** @param {unknown} n @returns {n is number} */
const nonnegative = (n) => typeof n === "number" && Number.isSafeInteger(n) && n >= 0;
/** @param {unknown} ids @returns {ids is string[]} */
const strings = (ids) => Array.isArray(ids) && ids.every((id) => typeof id === "string");
/** @param {unknown} ivs @returns {ivs is Stats} */
const validIvs = (ivs) => object(ivs) && STAT_KEYS.every((key) => nonnegative(ivs[key]) && ivs[key] >= IV_RANGE.min && ivs[key] <= IV_RANGE.max);

/** @param {unknown} value @returns {value is StockEntry} */
function isStock(value) {
  return object(value) && nonnegative(value.id) && value.id > 0 && typeof value.species === "string" &&
    [...SPECIES, ...BOSS_ALLY_SPECIES].some((species) => species.id === value.species && !species.boss) &&
    typeof value.name === "string" && validIvs(value.ivs) && typeof value.shiny === "boolean" &&
    (value.nushi === undefined || typeof value.nushi === "boolean") && (value.title === undefined || nonnegative(value.title)) &&
    (value.elite === undefined || typeof value.elite === "boolean");
}

/** @param {unknown} value @returns {value is ClearEntry} */
function isClear(value) {
  return object(value) && typeof value.run === "string" && value.run.length > 0 && nonnegative(value.at) &&
    (value.boss === null || BOSS_CHOICES.some((boss) => boss === value.boss)) &&
    [value.level, value.turns, value.seed].every(nonnegative) && (value.time === null || nonnegative(value.time)) &&
    (value.registered === undefined || typeof value.registered === "boolean") && (value.hero === undefined || typeof value.hero === "string") && strings(value.equipment) &&
    Array.isArray(value.party) && value.party.every((ally) => object(ally) && typeof ally.name === "string" && strings(ally.equipment));
}

/** 保存の形か。残しておける数は実績で増えるが、実績の保存がなくても仲間を消さないよう、いつも最大の数まで読む @param {unknown} value @returns {value is Expeditions} */
export function isExpeditions(value) {
  return object(value) && nonnegative(value.nextId) && value.nextId > 0 &&
    Array.isArray(value.stock) && value.stock.length <= EXPEDITIONS.stockMax && value.stock.every(isStock) &&
    value.stock.every((entry) => entry.id < /** @type {number} */ (value.nextId)) &&
    new Set(value.stock.map((entry) => entry.id)).size === value.stock.length &&
    Array.isArray(value.clears) && value.clears.every(isClear) && new Set(value.clears.map((entry) => entry.run)).size === value.clears.length;
}

/** 最終パーティーの項目だけが壊れていれば、その項目だけを捨てる（記録と仲間は残す。GD 261 章） @param {Expeditions} data @returns {Expeditions} */
export const soundExpeditions = (data) => ({ ...data, clears: data.clears.map(withSoundFinal) });

/** 元の個体値が分かるか。旧セーブは未合成なら現在値が加入時の値。 @param {Ally} ally @returns {Stats | null} */
export function stockIvs(ally) {
  const ivs = ally.joinedIvs ?? (ally.fuse ? null : ally.ivs);
  return validIvs(ivs) ? ivs : null;
}

/**
 * クリア後の更新でストックに残す個体値: 冒険中に伸びた分を、能力ごとに EXPEDITIONS.ivGain まで足す。下がった能力は元のまま（GD 12.2）。
 * @param {Stats} stored ストックの今の値 @param {Stats} grown 冒険を終えたときの値 @returns {Stats}
 */
export function updatedIvs(stored, grown) {
  const ivs = { ...stored };
  for (const key of STAT_KEYS) ivs[key] = Math.max(stored[key], Math.min(grown[key], stored[key] + EXPEDITIONS.ivGain));
  return ivs;
}

/**
 * クリア時の登録・更新の可否と、保存できる個体値を返す。
 * @param {readonly StockEntry[]} stock @param {Ally} ally
 * @returns {{ kind: "alreadyStocked" } | { kind: "unknownIvs" } | { kind: "available", ivs: Stats } | { kind: "update", id: number, ivs: Stats }}
 */
export function stockRegistration(stock, ally) {
  if (ally.stockId !== undefined) {
    const original = stock.find((entry) => entry.id === ally.stockId);
    if (original && validIvs(ally.ivs)) {
      const ivs = updatedIvs(original.ivs, ally.ivs);
      if (STAT_KEYS.some((key) => ivs[key] > original.ivs[key])) return { kind: "update", id: original.id, ivs };
    }
    return { kind: "alreadyStocked" };
  }
  const ivs = stockIvs(ally);
  return ivs ? { kind: "available", ivs } : { kind: "unknownIvs" };
}

/** @param {import("./equipment.js").Equipment} gear */
const equipped = (gear) => Object.values(gear).filter((id) => typeof id === "string");

/** @param {GameState} state @param {number | null} time @param {number} at @returns {ClearEntry | null} */
export function clearEntry(state, time, at) {
  if (state.status !== "cleared" || !state.adventureId) return null;
  const defeat = state.events.find((event) => event.kind === "defeat" && event.boss);
  const boss = defeat?.kind === "defeat" && defeat.species ? formsOf(defeat.species)[0] : null;
  return { run: state.adventureId, at, boss, level: state.player.level, turns: state.turn, time, seed: state.seed,
    equipment: equipped(state.player.equipment),
    party: state.allies.map((ally) => ({ name: monsterName(ally), equipment: equipped(ally.equipment) })),
    ...(state.hero ? { hero: state.hero } : {}), final: finalParty(state),
  };
}

/** @param {Expeditions} data @param {ClearEntry} clear @returns {Expeditions} */
export function recordClear(data, clear) {
  return data.clears.some((entry) => entry.run === clear.run) ? data : { ...data, clears: [clear, ...data.clears] };
}

/**
 * クリア時の同行者を1体登録または更新する。満員での新規登録には入れ替え先の ID が必要。
 * @param {Expeditions} data @param {GameState} state @param {number} allyId @param {number} [replaceId] @param {number} [limit] 残しておける数（実績で増える）
 * @returns {Expeditions}
 */
export function registerStock(data, state, allyId, replaceId, limit = EXPEDITIONS.stockLimit) {
  const clear = state.status === "cleared" && data.clears.find((entry) => entry.run === state.adventureId);
  const ally = state.allies.find((member) => member.id === allyId);
  if (!clear || clear.registered || !ally) return data;
  const registration = stockRegistration(data.stock, ally);
  if (!("ivs" in registration)) return data;

  const ivs = { ...registration.ivs };
  let stock;
  let nextId = data.nextId;
  if (registration.kind === "update") {
    if (replaceId !== undefined) return data;
    stock = data.stock.map((entry) => entry.id === registration.id ? { ...entry, ivs } : entry);
  } else {
    const full = data.stock.length >= limit;
    if (full ? !data.stock.some((entry) => entry.id === replaceId) : replaceId !== undefined) return data;
    stock = [...data.stock.filter((entry) => entry.id !== replaceId), {
      id: nextId, species: ally.species, ivs, shiny: ally.shiny,
      name: ally.name ?? speciesById(ally.species).name,
      ...(ally.nushi ? { nushi: true, title: ally.title } : {}), ...(ally.elite ? { elite: true } : {}),
    }];
    nextId += 1;
  }
  return { stock, nextId, clears: data.clears.map((entry) => entry === clear ? { ...entry, registered: true } : entry) };
}

/** @param {Expeditions} data @param {number} id @returns {Expeditions} */
export function releaseStock(data, id) {
  return data.stock.some((entry) => entry.id === id) ? { ...data, stock: data.stock.filter((entry) => entry.id !== id) } : data;
}

/**
 * ストックから連れて行く Lv の仲間を作る。カードのプレビューと冒険で初期スキルをそろえる。途中の Lv から始めるときは、そこまでの経験値を持ち、3 つ目からのスキルはあとで選ぶ（GD 194 章）。
 * @param {StockEntry} entry @param {number} [id] @param {import("@kit/grid").Point} [position] @param {number} [level] 始まる Lv
 * @returns {Ally}
 */
export function stockAlly(entry, id = entry.id, position = { x: 0, y: 0 }, level = EXPEDITIONS.startLevel) {
  const ally = allyFromOffer({ nextId: id }, { ...entry, ...position, level, skills: eliteSlots(entry, initialSkills(createRng(entry.id), entry.species, level)) });
  trimSkills(ally);
  return { ...ally, exp: expForNext(level - 1), stockId: entry.id, joinedIvs: { ...entry.ivs } };
}

/**
 * 出発前の冒険に、ストックの仲間を 1 体加えた state。加えられなければ同じ state。
 * @param {GameState} state @param {StockEntry} entry @param {ClassId | null} role 選んだクラス。クラスのロック中は null
 * @param {number} [slots] ストックから連れて行ける数
 * @param {number} [level] 始まる Lv
 * @returns {GameState}
 */
export function startWithStock(state, entry, role, slots = EXPEDITIONS.departSlots, level = EXPEDITIONS.startLevel) {
  const mates = state.allies.filter((ally) => ally.stockId !== undefined);
  if (state.status !== "playing" || state.turn !== 0 || state.allies.length >= RECRUIT.maxAllies || mates.length >= slots || mates.some((ally) => ally.stockId === entry.id)) return state;
  const position = freeCellNear(state, state.player);
  if (!position || (role === null ? !state.classLocked : !classById(role))) return state;
  const ally = withMastery(stockAlly(entry, state.nextId, position, level), state.allyRate);
  if (role) ally.role = role;
  ally.hp = allyPower(ally).hp;
  const result = { ...state, hadAlly: true, allies: [...state.allies, ally], nextId: state.nextId + 1, log: [...state.log] };
  pushLog(result, MESSAGES.recruitJoin(monsterName(ally)));
  if (!role) askClass(result, { who: ally.id, kind: "class" });
  if (ally.picks) nextAllyPick(result);
  return result;
}

/** @param {import("./dex.js").Dex} dex @returns {number} 形態違いをまとめた大ボスの撃破数 */
export function bossesCleared(dex) {
  return BOSS_CHOICES.filter((boss) => formsOf(boss).some((form) => (dex.bosses[form]?.defeated ?? 0) > 0)).length;
}
