// 大ボスの HP の関門（GD 33 章）: HP が 2/3・1/3 のところで止まり、そのボスのギミックを解くとまた削れる。受けるダメージの倍率（鎧・暗闇）もここ。
import { DIRECTIONS } from "@kit/grid";
import { BOSS_GATES, BOSS_TEXT, bossInfo } from "../data/bosses.js";
import { speciesById } from "../data/monsters.js";
import { cellsOf, centerOf, distance } from "./body.js";
import { monsterName, monsterStats } from "./monster.js";
import { tileAt } from "./map.js";
import { TILE } from "../data/dungeon.js";
import { doorways } from "./midboss-place.js";
import { canStand, isOccupied } from "./units.js";
import { initialSkills } from "./skills.js";
import { pushEvent, pushLog } from "./log.js";

/** @typedef {import("./reduce.js").GameState} GameState */
/** @typedef {import("./monster.js").Monster} Monster */
/** @typedef {import("../data/bosses.js").BossInfo} BossInfo */
/** @typedef {import("@kit/rng").Rng} Rng */
/** @typedef {import("@kit/grid").Point} Point */

/**
 * 暗闇のボスがひるんでいて、大きなダメージが通るか。
 * @param {GameState} draft
 * @param {Monster} m
 * @returns {boolean}
 */
export function isExposed(draft, m) {
  return m.exposed !== undefined && draft.turn < m.exposed;
}

/**
 * 大ボスが受けるダメージ（大ボスでなければそのまま）。舞い上がり中・関門で止まっている間は 0。鎧があるうちは armorRate 倍、暗闇のボスはひるんでいなければ dimRate 倍・ひるんでいれば exposedRate 倍（最低 1）。
 * 関門より下まで減るなら関門で止め、関門に来たときの処理をして 0 を返す（HP はこの中で関門の値にする）。
 * @param {GameState} draft
 * @param {Rng} rng
 * @param {Monster} m
 * @param {number} damage
 * @returns {number}
 */
export function gateHit(draft, rng, m, damage) {
  const info = bossInfo(m.species);
  if (!info) return damage;
  if (m.aloft) { pushLog(draft, BOSS_TEXT.aloft); return 0; }
  if (m.locked) { pushLog(draft, BOSS_TEXT.blocked(monsterName(m))); return 0; }
  if (info.style === "armor" && (m.armor ?? 0) > 0) damage = Math.max(1, Math.floor(damage * (info.armorRate ?? 1)));
  if (info.style === "dark") damage = Math.max(1, Math.floor(damage * ((isExposed(draft, m) ? info.exposedRate : info.dimRate) ?? 1)));
  const gate = m.gate ?? 0;
  if (gate >= BOSS_GATES.length) return damage;
  const floorHp = Math.ceil(monsterStats(m).hp * BOSS_GATES[gate]);
  if (m.hp - damage > floorHp) return damage;
  m.hp = floorHp;
  reachGate(draft, rng, m, info, gate);
  return 0;
}

/**
 * 関門に来た: 形態の変わるボスは次の形態へ（関門はそのまま越える）。ほかは止まり、風のボスは天井へ舞い上がって羽根を落とす。
 * @param {GameState} draft
 * @param {Rng} rng
 * @param {Monster} m
 * @param {BossInfo} info
 * @param {number} gate
 */
function reachGate(draft, rng, m, info, gate) {
  if (info.style === "brood" && info.forms?.[gate]) {
    const before = monsterName(m);
    const into = info.forms[gate];
    m.species = into;
    m.hp = Math.ceil(monsterStats(m).hp * BOSS_GATES[gate]);
    m.skills = initialSkills(/** @type {any} */ (null), into, m.level); // 大ボスのスキルは固定（rng を使わない）
    m.buff = null;
    m.charge = 0;
    m.gust = 0;
    m.gate = gate + 1;
    pushLog(draft, BOSS_TEXT.form(before, speciesById(into).name));
    pushEvent(draft, { kind: "phase", at: centerOf(m), name: speciesById(into).name });
    return;
  }
  m.locked = true;
  pushLog(draft, BOSS_TEXT.gateLock(monsterName(m)));
  pushEvent(draft, { kind: "phase", at: centerOf(m), name: BOSS_TEXT.gateBanner });
  if (info.style !== "gale" || !draft.bossRoom) return;
  m.aloft = true;
  m.omen = undefined;
  const room = draft.bossRoom;
  const center = { x: room.x + Math.floor(room.w / 2), y: room.y + Math.floor(room.h / 2) };
  /** @type {Point[]} */
  const inside = [];
  for (let y = room.y; y < room.y + room.h; y++) for (let x = room.x; x < room.x + room.w; x++) inside.push({ x, y });
  /** @param {Point} p */
  const open = (p) => inside.some((c) => c.x === p.x && c.y === p.y) && tileAt(draft.map, p) === TILE.floor && !draft.candles.some((c) => c.x === p.x && c.y === p.y);
  const doors = doorways(draft.map, room);
  /** @param {Point} p */
  const atDoor = (p) => doors.some((d) => distance(d, { ...p, size: m.size }) <= 1);
  const perch = inside.filter((p) => cellsOf({ ...p, size: m.size }).every(open) && canStand(draft, m, p)).sort((a, b) => Number(atDoor(a)) - Number(atDoor(b)) || distance(a, center) - distance(b, center))[0];
  if (perch) { m.x = perch.x; m.y = perch.y; } // 部屋の中ほどの天井へ（入口をふさがない）
  const cells = inside.filter((p) => open(p) && !isOccupied(draft, p));
  draft.marks = [...(draft.marks ?? []), ...rng.shuffle(cells).slice(0, info.feathers ?? 0).map((p) => ({ kind: /** @type {const} */ ("feather"), x: p.x, y: p.y, t: 0 }))];
  pushLog(draft, BOSS_TEXT.rise(monsterName(m)));
}

/**
 * 関門で止まっていたら解く（次の関門へ）。
 * @param {GameState} draft
 * @param {Monster} m
 */
export function unlockGate(draft, m) {
  if (!m.locked) return;
  delete m.locked;
  m.gate = (m.gate ?? 0) + 1;
  pushLog(draft, BOSS_TEXT.gateOpen(monsterName(m)));
  pushEvent(draft, { kind: "phase", at: centerOf(m), name: BOSS_TEXT.openBanner });
}

/** 押し流す風の向き（縦横だけ） */
export const WIND_DIRS = Object.freeze(DIRECTIONS.filter((d) => d.length === 1));
