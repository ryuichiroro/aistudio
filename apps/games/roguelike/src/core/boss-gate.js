// 大ボスの HP の関門（GD 33 章）: HP が 2/3・1/3 のところで止まり、そのボスのギミックを解くとまた削れる。受けるダメージの倍率（鎧・暗闇）もここ。HP が半分になったときの進化（GD 57 章）も。
import { DIRECTIONS } from "@kit/grid";
import { AWAKEN_AT, BOSS_GATES, BOSS_TEXT, VINNAGI_TRIAL, bossInfo } from "../data/bosses.js";
import { MESSAGES } from "../data/messages.js";
import { speciesById } from "../data/monsters.js";
import { cellsOf, centerOf, distance } from "./body.js";
import { monsterName, monsterStats } from "./monster.js";
import { tileAt } from "./map.js";
import { TILE } from "../data/dungeon.js";
import { raisePillars } from "./pillars.js";
import { doorways } from "./midboss-place.js";
import { canStand } from "./units.js";
import { initialSkills } from "./skills.js";
import { pushEvent, pushLog } from "./log.js";
import { changeVinnagiTerrain } from "./vinnagi-terrain.js";

/** @typedef {import("./reduce.js").GameState} GameState */
/** @typedef {import("./monster.js").Monster} Monster */
/** @typedef {import("../data/bosses.js").BossInfo} BossInfo */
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
 * 大ボスに実際に入るダメージ（守り・ひるみを数えたもの。大ボスでなければそのまま）。舞い上がり中・関門で止まっている間は 0。
 * @param {GameState} draft
 * @param {Monster} m
 * @param {number} damage
 * @returns {number}
 */
export function realDamage(draft, m, damage) {
  const info = bossInfo(m.species);
  if (!info || damage <= 0) return damage;
  if (m.vinnagiForm !== undefined && formInterrupted(draft, m.id)) return 0;
  if (m.aloft || m.locked) return 0;
  if (info.style === "armor" && (m.armor ?? 0) > 0) return Math.max(1, Math.floor(damage * (info.armorRate ?? 1)));
  if (info.style === "dark") return Math.max(1, Math.floor(damage * ((isExposed(draft, m) ? info.exposedRate : info.dimRate) ?? 1)));
  return damage;
}

/**
 * 大ボスが受けるダメージ（大ボスでなければそのまま）。舞い上がり中・関門で止まっている間は 0。鎧があるうちは armorRate 倍、暗闇のボスはひるんでいなければ dimRate 倍・ひるんでいれば exposedRate 倍（最低 1）。
 * 進化する HP（AWAKEN_AT）まで減るなら、そこで止めて進化させ 0 を返す。関門より下まで減るなら関門で止め、関門に来たときの処理をして 0 を返す（HP はこの中で関門の値にする）。
 * @param {GameState} draft
 * @param {Monster} m
 * @param {number} damage
 * @returns {number}
 */
export function gateHit(draft, m, damage) {
  const info = bossInfo(m.species);
  if (!info) return damage;
  if (m.aloft) { pushLog(draft, BOSS_TEXT.aloft); return 0; }
  if (m.locked) { pushLog(draft, BOSS_TEXT.blocked(monsterName(m))); return 0; }
  damage = realDamage(draft, m, damage);
  if (m.vinnagiForm !== undefined) {
    const next = VINNAGI_TRIAL.forms[m.vinnagiForm + 1];
    if (!next || damage < m.hp) return damage;
    m.vinnagiForm += 1;
    m.vinnagiAction = 0;
    delete m.vinnagiWings;
    delete m.vinnagiDefDown;
    changeForm(draft, m, next.species, 1, next);
    changeVinnagiTerrain(draft, m.vinnagiForm);
    return 0;
  }
  const gate = m.gate ?? 0;
  const gates = info.gates ?? BOSS_GATES;
  const max = monsterStats(m).hp;
  const floorHp = gate < gates.length ? Math.ceil(max * gates[gate]) : 0;
  const half = info.awaken ? Math.ceil(max * AWAKEN_AT) : 0;
  if (info.awaken && half > floorHp && m.hp - damage <= half) {
    changeForm(draft, m, info.awaken, AWAKEN_AT);
    return 0;
  }
  if (gate >= gates.length || m.hp - damage > floorHp) return damage;
  m.hp = floorHp;
  reachGate(draft, m, info, gate);
  return 0;
}

/**
 * 撃破をきっかけに変身して、ターンの残りを中断したか。
 * @param {GameState} draft
 * @param {number} [id] 調べるボスの id。省略時はどのボスでもよい
 */
export function formInterrupted(draft, id) {
  return draft.events.some((e) => e.kind === "phase" && e.interruptingBoss !== undefined && (id === undefined || e.interruptingBoss === id));
}

/**
 * 姿を変える: 名前・絵・能力・スキル・戦い方が into のものになり、HP は新しい姿の最大 × rate。予告・風・数え・能力アップは消える（眠り・ひるみは残る）。鎧は新しい姿の枚数になる。
 * @param {GameState} draft
 * @param {Monster} m
 * @param {string} into
 * @param {number} rate
 * @param {{name: string, line: string, element: import("../data/skill-fx.js").Element}} [rebirth]
 */
function changeForm(draft, m, into, rate, rebirth) {
  const before = monsterName(m);
  const name = rebirth?.name ?? speciesById(into).name;
  const info = /** @type {BossInfo} */ (bossInfo(into));
  m.species = into;
  if (rebirth) m.name = name;
  m.hp = Math.ceil(monsterStats(m).hp * rate);
  m.skills = rebirth ? [] : initialSkills(/** @type {any} */ (null), into, m.level); // 大ボスのスキルは固定（rng を使わない）
  m.buff = null;
  m.charge = 0;
  m.gust = 0;
  delete m.dashes;
  m.omen = undefined;
  m.wind = undefined;
  if (info.style === "armor") m.armor = info.layers ?? 0;
  pushLog(draft, BOSS_TEXT.form(before, name));
  pushLog(draft, rebirth?.line ?? MESSAGES.bossLine(name, info.line));
  pushEvent(draft, { kind: "phase", at: centerOf(m), name, evolve: rebirth?.element ?? info.element, ...(rebirth ? { interruptingBoss: m.id } : {}) });
}

/**
 * 関門に来た: 形態の変わるボスは次の形態へ（関門はそのまま越える）。暗闇のボスは、燭台を灯しきったそのターンなら関門をそのまま越え、
 * そのあとのひるみの間なら、すぐ灯りを消して守りを固める（灯したままで解けない時間を作らない。GD 132 章）。ほかは止まり、風のボスは天井へ舞い上がり、部屋に柱が立つ（突風をしのぐ。boss-gale.js）。
 * @param {GameState} draft
 * @param {Monster} m
 * @param {BossInfo} info
 * @param {number} gate
 */
function reachGate(draft, m, info, gate) {
  if (info.style === "brood" && info.forms?.[gate]) {
    changeForm(draft, m, info.forms[gate], (info.gates ?? BOSS_GATES)[gate]);
    m.gate = gate + 1;
    return;
  }
  if (info.style === "dark" && isExposed(draft, m)) {
    if (/** @type {number} */ (m.exposed) - draft.turn > (info.flinch ?? 0)) { m.gate = gate + 1; return; }
    blowOut(draft, m);
  }
  m.locked = true;
  pushLog(draft, BOSS_TEXT.gateLock(monsterName(m)));
  pushEvent(draft, { kind: "phase", at: centerOf(m), name: BOSS_TEXT.gateBanner });
  if (info.style === "tide") m.omen = undefined; // 大波をやめて満ち潮へ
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
  m.wind = undefined;
  raisePillars(draft);
  pushLog(draft, BOSS_TEXT.rise(monsterName(m)));
}

/**
 * 暗闇のボスが煤の息で燭台を全部消し、ひるみから覚める。
 * @param {GameState} draft
 * @param {Monster} m
 */
export function blowOut(draft, m) {
  delete m.exposed;
  m.sleep = 0;
  draft.candles = draft.candles.map((c) => ({ ...c, lit: false }));
  pushLog(draft, BOSS_TEXT.blowOut(monsterName(m)));
  pushEvent(draft, { kind: "blast", cells: draft.candles.map((c) => ({ x: c.x, y: c.y })) });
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
