// 途中セーブ（GD 12.1）: 保存した値が冒険の state として使える形かを確かめる。保存そのものは ui（@kit/storage）が行う。
import { DUNGEONS } from "../data/dungeons.js";
import { cleanHeroName } from "./hero-name.js";
import { LEVEL_CHOICE, PASSIVE_FINDS, PASSIVES, RETIRED_PASSIVES, passiveById } from "../data/passives.js";
import { CLASS_RULES } from "../data/classes.js";
import { nextAllyPick } from "./ally-class.js";
import { advanceLevel } from "./level-choice.js";
import { isAllot } from "./allot.js";
import { playerPower } from "./effective.js";
import { lostAllies } from "./revive.js";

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
  if (choice && choice.level !== PASSIVE_FINDS.level) {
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
/** @param {unknown} v @returns {boolean} 位置と HP・Lv・状態異常を持つ駒 */
const unit = (v) => obj(v) && int(v.x) && int(v.y) && int(v.level) && typeof v.hp === "number" && v.hp > 0 && obj(v.ail);
/** @param {unknown} v @returns {boolean} スキルを持つ駒 */
const skilled = (v) => unit(v) && obj(v) && Array.isArray(v.skills) && v.skills.every((s) => obj(s) && typeof s.id === "string" && int(s.cd));
/** @param {unknown} v @returns {boolean} */
const strings = (v) => Array.isArray(v) && v.every((s) => typeof s === "string");

/**
 * 続きから遊べる state か（冒険中で、マップ・駒・持ち物などの形が正しい）。壊れた値・古い形の値は false。
 * @param {unknown} v
 * @returns {v is GameState}
 */
export function isSavedGame(v) {
  if (!obj(v) || v.status !== "playing") return false;
  if (v.dungeon !== undefined && !DUNGEONS.some((d) => d.id === v.dungeon)) return false;
  if (v.tankSwapTurn !== undefined && !int(v.tankSwapTurn)) return false;
  if (obj(v.allyPick) && v.allyPick.kind === "skill" && !strings(v.allyPick.options)) return false;
  if (![v.seed, v.rngState, v.floor, v.turn, v.nextId, v.kills, v.recruits].every(int) || /** @type {number} */ (v.floor) < 1) return false;
  const map = v.map;
  if (!obj(map) || !int(map.width) || !int(map.height) || !Array.isArray(map.tiles) || !Array.isArray(map.rooms)) return false;
  const size = map.width * map.height;
  if (size <= 0 || map.tiles.length !== size || !Array.isArray(v.seen) || v.seen.length !== size) return false;
  const p = v.player;
  if (!skilled(p) || !obj(p) || typeof p.satiety !== "number" || typeof p.exp !== "number" || !obj(p.equipment)) return false;
  if (!Array.isArray(v.monsters) || !v.monsters.every(skilled)) return false;
  if (!Array.isArray(v.allies) || !v.allies.every((a) => skilled(a) && obj(a) && obj(a.equipment) && typeof a.useSkills === "boolean" && typeof a.tactic === "string")) return false;
  if (!(v.midRoom === null || obj(v.midRoom)) || typeof v.omen !== "boolean" || typeof v.theme !== "string" || !(v.look === undefined || int(v.look)) || !(v.pastThemes === undefined || (Array.isArray(v.pastThemes) && v.pastThemes.every((t) => typeof t === "string"))) || !obj(v.retreat) || !int(v.retreat.streak) || !int(v.retreat.turns)) return false;
  if (![...v.monsters, ...v.allies].every((u) => [u.fuse, u.stance, u.aim].every((n) => n === undefined || int(n)))) return false;
  if (!(v.marks === undefined || (Array.isArray(v.marks) && v.marks.every((k) => obj(k) && int(k.x) && int(k.y) && int(k.t) && typeof k.kind === "string")))) return false;
  if (![p, .../** @type {{ luckUp?: unknown }[]} */ (v.allies)].every((u) => u.luckUp === undefined || int(u.luckUp))) return false;
  if (!(p.name === undefined || (typeof p.name === "string" && p.name !== "" && cleanHeroName(p.name) === p.name))) return false;
  if (!isAllot(p.allot, /** @type {number} */ (p.level))) return false;
  if (!(p.flow === undefined || (obj(p.flow) && typeof p.flow.id === "string" && int(p.flow.turn)))) return false;
  if (!(p.passives === undefined || (strings(p.passives) && /** @type {string[]} */ (p.passives).every((id) => Object.hasOwn(RETIRED_PASSIVES, id) || PASSIVES.some((q) => q.id === id))))) return false;
  if (!(v.levelChoice === undefined || v.levelChoice === null || (obj(v.levelChoice) && Array.isArray(v.levelChoice.options) && Array.isArray(v.levelChoice.pending)))) return false;
  if (v.classQueue !== undefined && (!v.allyPick || !Array.isArray(v.classQueue) || !v.classQueue.every(p => obj(p) && p.kind === "class" && int(p.who)))) return false;
  if (v.offerQueue !== undefined && (!v.offer || !Array.isArray(v.offerQueue) || !v.offerQueue.every(o => obj(o) && typeof o.species === "string" && Array.isArray(o.skills) && obj(o.ivs)))) return false;
  if (!(v.skillOffer === null || obj(v.skillOffer))) return false;
  if (!Array.isArray(v.candles) || !v.candles.every((c) => obj(c) && int(c.x) && int(c.y) && typeof c.lit === "boolean")) return false;
  if (!(v.spawned === undefined || (obj(v.spawned) && Object.values(v.spawned).every((n) => typeof n === "number" && n >= 0)))) return false;
  if (!(v.counts === undefined || (Array.isArray(v.counts) && v.counts.every((n) => int(n) && /** @type {number} */ (n) > 0)))) return false;
  if (!Array.isArray(v.items) || !strings(v.inventory) || !strings(v.log) || !Array.isArray(v.events)) return false;
  if (!(v.offer === null || obj(v.offer)) || !(v.bossRoom === null || obj(v.bossRoom)) || !(v.boost === null || obj(v.boost))) return false;
  if (!(v.fallen === undefined || v.fallen === null || obj(v.fallen)) || !(v.charm === undefined || typeof v.charm === "boolean")) return false;
  if (Array.isArray(v.allies) && v.allies.some((a) => obj(a) && a.fuse !== undefined && !int(a.fuse))) return false;
  if (!(v.lost === undefined || (Array.isArray(v.lost) && v.lost.every((a) => obj(a) && int(a.id) && int(a.level) && typeof a.species === "string" && obj(a.ivs) && Array.isArray(a.skills))))) return false;
  if (!(v.graves === undefined || (Array.isArray(v.graves) && v.graves.every((g) => obj(g) && int(g.x) && int(g.y) && int(g.id) && typeof g.name === "string")))) return false;
  if (!(v.waypoints === undefined || (Array.isArray(v.waypoints) && v.waypoints.every((w) => obj(w) && int(w.x) && int(w.y) && typeof w.lit === "boolean" && (w.used === undefined || typeof w.used === "boolean"))))) return false;
  if (!(v.chests === undefined || (Array.isArray(v.chests) && v.chests.every((c) => obj(c) && int(c.x) && int(c.y))))) return false;
  if (!(v.checkpoint === undefined || v.checkpoint === null || (obj(v.checkpoint) && v.checkpoint.checkpoint === undefined && isSavedGame(v.checkpoint)))) return false;
  if (!Array.isArray(v.trail) || !v.trail.every((p) => obj(p) && int(p.x) && int(p.y))) return false;
  return typeof v.recruitBonus === "number" && typeof v.bossMet === "boolean" && typeof v.stairsPrompt === "boolean";
}
