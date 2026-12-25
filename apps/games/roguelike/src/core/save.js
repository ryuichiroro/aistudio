// 途中セーブ（GD 12.1）: 古い版を今の形に直し、保存した値が冒険の state として使える形かを確かめる。保存そのものは ui（@kit/storage）が行う。
import { DUNGEONS } from "../data/dungeons.js";
import { HERO_ONLY_SKILLS, heroKit } from "../data/heroes.js";
import { HERO_SKILLS } from "../data/skills.js";
import { HERO_ARTS } from "../data/hero-look.js";
import { cleanHeroName } from "./hero-name.js";
import { CHAIN, LEVEL_CHOICE, PASSIVE_FINDS, PASSIVES, RETIRED_PASSIVES, passiveById } from "../data/passives.js";
import { CLASS_RULES } from "../data/classes.js";
import { SAVE } from "../data/rules.js";
import { nextAllyPick } from "./ally-class.js";
import { advanceLevel } from "./level-choice.js";
import { choosingFirstSkill } from "./first-skill.js";
import { isAllot } from "./allot.js";
import { playerPower } from "./effective.js";
import { lostAllies } from "./revive.js";
import { keepCompany } from "./company.js";

/** 外したパッシブを置き換え先に読み替える。重ねられる数を超えた分は消える（GD 170 章） @param {readonly string[]} ids @returns {string[]} */
function currentPassives(ids) {
  /** @type {string[]} */
  const out = [];
  for (const old of ids) {
    const id = RETIRED_PASSIVES[old] ?? old;
    if (out.filter((k) => k === id).length < passiveById(id).max) out.push(id);
  }
  return out;
}

/** 旧セーブの外したパッシブを読み替え、不足した選択だけを読み込み時に見送る。習得済みの技や入れ替え待ちはそのまま残す。
 * @param {GameState} draft */
export function resumeChoices(draft) {
  if (draft.checkpoint) resumeChoices(draft.checkpoint);
  keepCompany(draft); // 印のない古い途中セーブは、このあと別れても分かるように、読み込んだときに残す（GD 233 章）
  if (draft.checkpoint) keepCompany(draft, draft.checkpoint);
  for (const ally of [...draft.allies, ...lostAllies(draft)]) {
    if (!ally.joinedIvs && !ally.fuse) ally.joinedIvs = { ...ally.ivs }; // 旧セーブでも、未合成のうちに加入時の個体値を控える
  }
  if (draft.player.passives) draft.player.passives = currentPassives(draft.player.passives);
  draft.player.hp = Math.min(draft.player.hp, playerPower(draft).hp); // 自然な伸びを減らす前のセーブ（GD 172 章）
  if (draft.levelChoice) {
    const options = draft.levelChoice.options.map((o) => (o.kind === "passive" ? { ...o, id: RETIRED_PASSIVES[o.id] ?? o.id } : o));
    draft.levelChoice = { ...draft.levelChoice, options: options.filter((o, i) => options.findIndex((q) => q.kind === o.kind && q.id === o.id) === i) };
  }
  const pick = draft.allyPick;
  if (pick?.kind === "skill") {
    const ally = draft.allies.find(a => a.id === pick.who);
    const ids = [...new Set(pick.options.filter(id => !ally?.skills.some(k => k.id === id)))];
    if (!ally || ids.length < CLASS_RULES.choices) {
      if (ally) delete ally.picks;
      draft.allyPick = null;
      nextAllyPick(draft);
    } else draft.allyPick = { ...pick, options: ids.slice(0, CLASS_RULES.choices) };
  }
  const choice = draft.levelChoice;
  if (choice && choice.level !== PASSIVE_FINDS.level && !choosingFirstSkill(draft)) {
    const skills = choice.options.filter(o => o.kind === "skill" && !draft.player.skills.some(k => k.id === o.id));
    const ids = [...new Set(skills.map(o => o.id))];
    if (ids.length < LEVEL_CHOICE.skills) {
      draft.levelChoice = null;
      advanceLevel(draft, choice.pending);
    } else {
      draft.levelChoice = { ...choice, options: [
        ...ids.slice(0, LEVEL_CHOICE.skills).map(id => ({ kind: /** @type {const} */ ("skill"), id })),
        ...choice.options.filter(o => o.kind === "passive"),
      ] };
    }
  }
}

/** @typedef {import("./reduce.js").GameState} GameState */

/** @param {unknown} v @returns {v is number} */
const int = (v) => Number.isInteger(v);
/** @param {unknown} v @returns {v is Record<string, unknown>} */
const obj = (v) => v !== null && typeof v === "object" && !Array.isArray(v);
/** @typedef {Record<string, unknown>} Raw 検査中の値 */
/** @param {unknown} v @param {(v: unknown) => boolean} check @returns {boolean} なくてもよい項目 */
const optional = (v, check) => v === undefined || check(v);
/** @param {unknown} v @returns {boolean} null か、オブジェクト */
const objOrNull = (v) => v === null || obj(v);
/** @param {unknown} v @param {(v: Raw) => boolean} check @returns {boolean} check を満たすオブジェクトだけの配列 */
const list = (v, check) => Array.isArray(v) && v.every((o) => obj(o) && check(o));
/** @param {unknown} v @returns {v is string[]} */
const strings = (v) => Array.isArray(v) && v.every((s) => typeof s === "string");
/** @param {Raw} v @returns {boolean} マスの位置を持つ */
const at = (v) => int(v.x) && int(v.y);
/** @param {unknown} v @returns {v is Raw} 位置・HP・Lv・状態異常・スキルを持つ駒 */
const unit = (v) => obj(v) && at(v) && int(v.level) && typeof v.hp === "number" && v.hp > 0 && obj(v.ail) && list(v.skills, (s) => typeof s.id === "string" && int(s.cd));
/** @param {unknown} v @returns {boolean} ぬしの知らせの印（GD 225 章） */
const isTold = (v) => v === "sign" || v === "met";
/** @param {Raw} u @returns {boolean} モンスターと仲間に共通の、なくてもよい数と特殊個体の印 */
const unitExtras = (u) => [u.fuse, u.stance, u.aim].every((n) => optional(n, int)) && optional(u.elite, (e) => typeof e === "boolean");

/** 群れの鼓動の印 @param {unknown} v @returns {boolean} */
const isBeat = (v) => obj(v) && typeof v.rate === "number" && v.rate >= 1 && int(v.turns);
/** 大技の id @param {unknown} v @returns {boolean} */
const isArt = (v) => HERO_ONLY_SKILLS.some((s) => s.id === v && s.art);
/** 大技の受付・息吹（GD 249.5） @param {Raw} v @returns {boolean} */
const isEncore = (v) => optional(v.encore, (e) => obj(e) && int(e.until) && optional(e.ally, int) && optional(e.foe, int))
  && optional(v.breath, (b) => obj(b) && int(b.turns) && typeof b.rate === "number");

/** 冒険の進み具合 @param {Raw} v @returns {boolean} */
const isProgress = (v) => v.status === "playing"
  && optional(v.dungeon, (id) => DUNGEONS.some((d) => d.id === id)) && optional(v.hero, (id) => HERO_ARTS.some((h) => h.id === id))
  && [v.seed, v.rngState, v.floor, v.turn, v.nextId, v.kills, v.recruits].every(int) && /** @type {number} */ (v.floor) >= 1
  && optional(v.classLocked, (l) => typeof l === "boolean") && optional(v.hadAlly, (h) => typeof h === "boolean") && optional(v.tankSwapTurn, int) && optional(v.critStreak, int) && optional(v.quarry, (q) => obj(q) && int(q.id) && int(q.turns) && typeof q.rate === "number") && typeof v.recruitBonus === "number"
  && optional(v.spawned, (s) => obj(s) && Object.values(s).every((n) => typeof n === "number" && n >= 0));

/** 地図と、見たマス @param {Raw} v @returns {boolean} */
function isMap({ map, seen }) {
  if (!obj(map) || !int(map.width) || !int(map.height) || !Array.isArray(map.tiles) || !Array.isArray(map.rooms)) return false;
  const size = map.width * map.height;
  return size > 0 && map.tiles.length === size && Array.isArray(seen) && seen.length === size;
}

/** 階の景色とボスの部屋 @param {Raw} v @returns {boolean} */
const isFloor = (v) => typeof v.theme === "string" && optional(v.look, int) && optional(v.pastThemes, strings)
  && objOrNull(v.midRoom) && objOrNull(v.bossRoom) && optional(v.charted, (c) => typeof c === "boolean") && typeof v.omen === "boolean" && typeof v.bossMet === "boolean" && typeof v.stairsPrompt === "boolean";

/** 床に置かれたもの @param {Raw} v @returns {boolean} */
const isPlaced = (v) => list(v.items, (it) => optional(it.own, (own) => typeof own === "boolean"))
  && list(v.candles, (c) => at(c) && typeof c.lit === "boolean")
  && list(v.trail, at)
  && optional(v.marks, (m) => list(m, (k) => at(k) && int(k.t) && typeof k.kind === "string"))
  && optional(v.graves, (g) => list(g, (k) => at(k) && int(k.id) && typeof k.name === "string"))
  && optional(v.waypoints, (w) => list(w, (k) => at(k) && typeof k.lit === "boolean" && optional(k.used, (u) => typeof u === "boolean")))
  && optional(v.chests, (c) => list(c, at)) && optional(v.reached, (r) => list(r, at));

/** 主人公 @param {Raw} v @returns {boolean} */
function isPlayer({ player: p }) {
  return unit(p) && typeof p.satiety === "number" && typeof p.exp === "number" && obj(p.equipment)
    && optional(p.art, isArt) && optional(p.artCd, (n) => int(n) && n >= 0) && optional(p.beat, isBeat) && optional(p.ward, int)
    && optional(p.luckUp, int) && isAllot(p.allot, /** @type {number} */ (p.level))
    && optional(p.name, (name) => typeof name === "string" && name !== "" && cleanHeroName(name) === name)
    && optional(p.flow, (f) => obj(f) && typeof f.id === "string" && int(f.turn) && optional(f.n, (n) => int(n) && n >= 1))
    && optional(p.link, (l) => obj(l) && int(l.turns) && l.turns >= 1 && int(l.step) && l.step >= 2 && l.step <= CHAIN.up.length + 1)
    && optional(p.passives, (ids) => strings(ids) && ids.every((id) => Object.hasOwn(RETIRED_PASSIVES, id) || PASSIVES.some((q) => q.id === id)));
}

/** モンスター・仲間・倒れた仲間 @param {Raw} v @returns {boolean} */
const isUnits = (v) => list(v.monsters, (m) => unit(m) && unitExtras(m) && optional(m.told, isTold))
  && list(v.allies, (a) => unit(a) && unitExtras(a) && obj(a.equipment) && typeof a.useSkills === "boolean" && typeof a.tactic === "string" && optional(a.luckUp, int) && optional(a.galeUp, (n) => typeof n === "number") && optional(a.spurUp, (n) => typeof n === "number") && optional(a.galeTurn, int) && optional(a.beat, isBeat) && optional(a.ward, int))
  && optional(v.fallen, objOrNull)
  && optional(v.lost, (lost) => list(lost, (a) => int(a.id) && int(a.level) && typeof a.species === "string" && obj(a.ivs) && Array.isArray(a.skills)));

/** 答えを待っている選択 @param {Raw} v @returns {boolean} */
const isPending = (v) => objOrNull(v.skillOffer) && objOrNull(v.offer)
  && !(obj(v.allyPick) && v.allyPick.kind === "skill" && !strings(v.allyPick.options))
  && optional(v.levelChoice, (c) => c === null || (obj(c) && Array.isArray(c.options) && Array.isArray(c.pending)))
  && optional(v.artChoice, (c) => obj(c) && int(c.level) && Array.isArray(c.options) && c.options.length > 0 && c.options.every(isArt))
  && optional(v.classQueue, (q) => Boolean(v.allyPick) && list(q, (p) => p.kind === "class" && int(p.who)))
  && optional(v.offerQueue, (q) => Boolean(v.offer) && list(q, (o) => typeof o.species === "string" && Array.isArray(o.skills) && obj(o.ivs)));

/** 持ち物・効果・ログ @param {Raw} v @returns {boolean} */
const isBelongings = (v) => strings(v.inventory) && optional(v.counts, (c) => Array.isArray(c) && c.every((n) => int(n) && n > 0))
  && objOrNull(v.boost) && optional(v.charm, (c) => typeof c === "boolean")
  && obj(v.retreat) && int(v.retreat.streak) && int(v.retreat.turns)
  && strings(v.log) && optional(v.logged, int) && Array.isArray(v.events);

/** やり直しの地点。中にもう 1 つは持てない @param {Raw} v @returns {boolean} */
const isCheckpoint = (v) => optional(v.checkpoint, (c) => c === null || (obj(c) && c.checkpoint === undefined && isSavedGame(c)));

const CHECKS = Object.freeze([isProgress, isEncore, isMap, isFloor, isPlaced, isPlayer, isUnits, isPending, isBelongings, isCheckpoint]);

/**
 * 続きから遊べる state か（冒険中で、マップ・駒・持ち物などの形が正しい）。壊れた値・古い形の値は false。
 * @param {unknown} v
 * @returns {v is GameState}
 */
export function isSavedGame(v) {
  return obj(v) && CHECKS.every((check) => check(v));
}

/**
 * 途中セーブの直し方。キーは直す前の版で、値はその版の state を次の版の形にして返す（やり直しの地点には別に呼ばれる）。
 * SAVE.version を上げたら、ここに 1 つ足す。直し方のない 15 以前は続きに使わない。
 * @type {Readonly<Record<number, (state: Raw) => Raw>>}
 */
const SAVE_STEPS = Object.freeze({
  16: (state) => state, // 17 で主人公の id（hero）が増えた。前の冒険には足さず、特性・専用技・弱点のない性能のまま続ける（GD 249 章）
  17: withHeroSkill, // 18 で旅人の戦い方が増えた。17 で始めた旅人は、専用技をまだ持っていない（GD 249.3）
  18: (state) => state, // 19 で大技が増えた。選ぶ Lv を過ぎていれば、次のレベルアップで選ぶ（GD 249.5）
  19: (state) => state, // 20 で地図のアイテムを使った印（charted）が増えた。前に使ったかは分からないので、赤くせずに続ける（GD 254 章）
  20: withReached, // 21 で一度着いた場所（reached）が増えた（GD 257 章）
  21: withoutFree, // 22 で作戦「自由に戦う」（free）がなくなった（GD 26.6）
});

/** 灯した道しるべは、乗ったことが分かるので着いた所にする。階段と宝箱は分からないので、まだ着いていない扱い @param {Raw} state @returns {Raw} */
function withReached(state) {
  const lit = Array.isArray(state.waypoints) ? state.waypoints.filter((w) => w?.lit === true).map(({ x, y }) => ({ x, y })) : [];
  return lit.length > 0 ? { ...state, reached: lit } : state;
}

/** 作戦が「自由に戦う」の仲間を「いっしょに戦う」にする。帰り鈴などで戻る、倒れた仲間も同じ @param {Raw} state @returns {Raw} */
function withoutFree(state) {
  const fix = (/** @type {any} */ a) => (a?.tactic === "free" ? { ...a, tactic: "together" } : a);
  const out = { ...state };
  for (const key of ["allies", "lost"]) if (Array.isArray(out[key])) out[key] = out[key].map(fix);
  if (out.fallen) out.fallen = fix(out.fallen);
  return out;
}

/** 主人公の専用技を持っていなければ、空いている枠に足す（埋まっていれば足さない） @param {Raw} state @returns {Raw} */
function withHeroSkill(state) {
  const kit = heroKit(/** @type {import("../data/heroes.js").HeroId | undefined} */ (state.hero));
  const { player } = state;
  if (!kit || !obj(player) || !Array.isArray(player.skills) || player.skills.length >= HERO_SKILLS.max || player.skills.some((s) => s?.id === kit.skill.id)) return state;
  return { ...state, player: { ...player, skills: [...player.skills, { id: kit.skill.id, cd: 0 }] } };
}

/**
 * 古い版の途中セーブを 1 版ずつ今の形に直す（@kit/storage の migrate に渡す）。直し方がなければ null（続きなし）。
 * @param {unknown} data
 * @param {number} from data の版
 * @param {{ steps?: Readonly<Record<number, (state: Raw) => Raw>>, to?: number }} [options] テスト用
 * @returns {unknown}
 */
export function migrateSavedGame(data, from, { steps = SAVE_STEPS, to = SAVE.version } = {}) {
  let state = data;
  for (let version = from; version < to; version++) {
    const step = steps[version];
    if (!step || !obj(state)) return null;
    const { checkpoint, ...rest } = state;
    state = { ...step(rest), ...(checkpoint === undefined ? {} : { checkpoint: obj(checkpoint) ? step(checkpoint) : checkpoint }) };
  }
  return state;
}
