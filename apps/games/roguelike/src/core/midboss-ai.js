// 専用の中ボス（GD 24・34 章）: 候補からの選び方と、個性のある戦い方（分裂・手下を呼ぶ・ワープ）。ほかの戦い方は midboss-styles.js。4.1 の決まり（封印・持ち場）は守る。
import { DIRECTIONS, chebyshev, step } from "@kit/grid";
import { MIDBOSS } from "../data/rules.js";
import { MESSAGES } from "../data/messages.js";
import { UNIQUE_MIDBOSSES, uniqueMidBoss } from "../data/midbosses.js";
import { createMonster, floorScale, monsterName, monsterStats, rollLevel, speciesForFloor } from "./monster.js";
import { isWalkable } from "./map.js";
import { isOccupied } from "./units.js";
import { noAilments } from "./skills.js";
import { pushEvent, pushLog } from "./log.js";

/** @typedef {import("./reduce.js").GameState} GameState */
/** @typedef {import("./monster.js").Monster} Monster */
/** @typedef {import("@kit/rng").Rng} Rng */
/** @typedef {import("@kit/grid").Point} Point */

/**
 * 中ボスの種族を選ぶ: その階の専用の中ボス 3 体から重みで（GD 34 章）。forced があればそれ（開発用）。rng は進む。
 * @param {Rng} rng
 * @param {number} floor
 * @param {string} [forced] 種族 id
 * @param {string} [theme] 景色の id（4.1 の中ボスは、ほかの景色だけに出る種族から選ばない）
 * @returns {string}
 */
export function pickMidBoss(rng, floor, forced, theme) {
  if (forced) return forced;
  const uniques = UNIQUE_MIDBOSSES.filter((u) => floor >= u.floors.min && floor <= u.floors.max);
  if (uniques.length === 0) return rng.pick(speciesForFloor(floor, theme)); // 専用の中ボスがいない階（今は無い）
  let r = rng.float() * uniques.reduce((sum, u) => sum + u.weight, 0);
  for (const u of uniques) if ((r -= u.weight) < 0) return u.species;
  return uniques[uniques.length - 1].species;
}

/**
 * 相手に気づいたときの台詞（専用の中ボスだけ）。
 * @param {GameState} draft
 * @param {Monster} m
 */
export function midBossLine(draft, m) {
  const u = uniqueMidBoss(m.species);
  if (u) pushLog(draft, MESSAGES.midbossLine(monsterName(m), u.line));
}

/**
 * 専用の中ボスの戦い方。気づいたあとだけ動く。このターンの行動を使ったら true。
 * split: HP が splitAt 以下になったら、同じ持ち場を持つもう 1 体に分かれる（1 回だけ。どちらも倒すまで封印は解けない）。
 * summon: interval ターンごとに、隣の空いた床へその階の種族の手下を呼ぶ（minions 体まで）。
 * blink: 隣に相手が来たら、持ち場から leash 以内で相手からいちばん遠い空いた床へワープする（cooldown ターンに 1 回）。
 * @param {GameState} draft
 * @param {Rng} rng
 * @param {Monster} m
 * @returns {boolean}
 */
export function uniqueTurn(draft, rng, m) {
  const u = uniqueMidBoss(m.species);
  if (!u || m.alert === undefined || !m.home) return false;
  const foes = [draft.player, ...draft.allies];
  if (u.style === "split") {
    if (m.split || m.hp > monsterStats(m).hp * (u.splitAt ?? 0)) return false;
    m.split = true;
    const cell = freeNeighbor(draft, m);
    if (!cell) return false;
    draft.monsters.push({ ...m, id: draft.nextId, x: cell.x, y: cell.y, goal: null, skills: m.skills.map((s) => ({ ...s })), ail: noAilments(), buff: null, home: { ...m.home } });
    draft.nextId += 1;
    pushLog(draft, MESSAGES.midbossSplit(monsterName(m)));
    pushEvent(draft, { kind: "effect", at: { x: cell.x, y: cell.y }, effect: "warp" });
    return true;
  }
  if (u.style === "summon") {
    m.charge = (m.charge ?? 0) + 1;
    if (m.charge % (u.interval ?? 1) !== 0) return false;
    if (draft.monsters.filter((x) => x.by === m.id).length >= (u.minions ?? 0)) return false;
    const cell = freeNeighbor(draft, m);
    if (!cell) return false;
    const minion = createMonster(rng, { id: draft.nextId, species: rng.pick(speciesForFloor(draft.floor, draft.theme)), level: rollLevel(rng, draft.floor), x: cell.x, y: cell.y, scale: floorScale(draft.floor) });
    draft.monsters.push({ ...minion, by: m.id });
    draft.nextId += 1;
    pushLog(draft, MESSAGES.midbossSummon(monsterName(m)));
    pushEvent(draft, { kind: "effect", at: { x: cell.x, y: cell.y }, effect: "warp" });
    return true;
  }
  if (u.style !== "blink") return false; // ほかの戦い方は midboss-styles.js
  if (m.charge && m.charge > 0) m.charge -= 1;
  if ((m.charge ?? 0) > 0 || !foes.some((f) => chebyshev(f, m) === 1)) return false;
  const home = m.home;
  /** @type {{ p: Point, d: number } | null} */
  let best = null;
  for (let y = home.y - MIDBOSS.leash; y <= home.y + MIDBOSS.leash; y++) {
    for (let x = home.x - MIDBOSS.leash; x <= home.x + MIDBOSS.leash; x++) {
      const p = { x, y };
      if (!isWalkable(draft.map, p) || isOccupied(draft, p)) continue;
      const d = Math.min(...foes.map((f) => chebyshev(f, p)));
      if (d > 1 && (!best || d > best.d)) best = { p, d };
    }
  }
  if (!best) return false;
  pushEvent(draft, { kind: "effect", at: { x: m.x, y: m.y }, effect: "warp" });
  m.x = best.p.x;
  m.y = best.p.y;
  m.charge = u.cooldown ?? 0;
  pushLog(draft, MESSAGES.midbossBlink(monsterName(m)));
  pushEvent(draft, { kind: "effect", at: { x: m.x, y: m.y }, effect: "warp" });
  return true;
}

/**
 * 近づかずに戦うか（blink は自分から歩いて寄らない）。
 * @param {Monster} m
 * @returns {boolean}
 */
export function keepsDistance(m) {
  return uniqueMidBoss(m.species)?.style === "blink";
}

/**
 * 落とす物の表（専用の中ボスなら専用の表、なければ null で 4.1 の表）。
 * @param {Monster} m
 * @returns {readonly { id: string, weight: number }[] | null}
 */
export function uniqueDrops(m) {
  return uniqueMidBoss(m.species)?.drops ?? null;
}

/**
 * 隣の空いた床（北から時計回りで最初）。なければ null。
 * @param {GameState} draft
 * @param {Point} p
 * @returns {Point | null}
 */
function freeNeighbor(draft, p) {
  for (const d of DIRECTIONS) {
    const q = step(p, d);
    if (isWalkable(draft.map, q) && !isOccupied(draft, q)) return q;
  }
  return null;
}
