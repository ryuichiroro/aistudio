// 大ボス（GD 25 章）: 冒険ごとの選び方と、個性のある戦い方（予告してから範囲攻撃・HP で形態変化・燭台の仕掛け）。状態は state に持つ。
import { chebyshev } from "@kit/grid";
import { MESSAGES } from "../data/messages.js";
import { BOSS_CHOICES, bossInfo } from "../data/bosses.js";
import { speciesById } from "../data/monsters.js";
import { monsterName, monsterStats } from "./monster.js";
import { isWalkable } from "./map.js";
import { rollDamage } from "./combat.js";
import { playerPower, allyPower, monsterPower } from "./effective.js";
import { hurtParty } from "./actions.js";
import { initialSkills } from "./skills.js";
import { pushEvent, pushLog } from "./log.js";

/** @typedef {import("./reduce.js").GameState} GameState */
/** @typedef {import("./monster.js").Monster} Monster */
/** @typedef {import("./monster.js").Ally} Ally */
/** @typedef {import("@kit/rng").Rng} Rng */
/** @typedef {import("@kit/grid").Point} Point */
/** @typedef {{ x: number, y: number, lit: boolean }} Candle 燭台（ボス部屋の仕掛け） */

/**
 * 冒険の大ボスを選ぶ（BOSS_CHOICES から 1 体）。forced があればそれ（開発用）。rng は 1 回進む（forced でも同じ）。
 * @param {Rng} rng
 * @param {string} [forced]
 * @returns {string}
 */
export function pickBoss(rng, forced) {
  const picked = rng.pick(BOSS_CHOICES);
  return forced && BOSS_CHOICES.includes(forced) ? forced : picked;
}

/**
 * ボス部屋の仕掛けを置く: 燭台のボスなら部屋の 4 隅の内側に消えた燭台（ほかは空）。守りの重ね（ward）も合わせる。
 * @param {GameState} draft
 * @param {import("./dungeon.js").Room} room
 * @param {Monster} boss
 */
export function setupBossRoom(draft, room, boss) {
  draft.candles = [];
  if (bossInfo(boss.species)?.style !== "candles") return;
  const xs = [room.x + 1, room.x + room.w - 2];
  const ys = [room.y + 1, room.y + room.h - 2];
  for (const y of ys) for (const x of xs) if (isWalkable(draft.map, { x, y })) draft.candles.push({ x, y, lit: false });
  updateWard(draft);
}

/**
 * 主人公か仲間が乗っている消えた燭台を灯す（プレイヤーの行動のあとに呼ぶ）。
 * @param {GameState} draft
 */
export function lightCandles(draft) {
  if (draft.candles.length === 0) return;
  const party = [draft.player, ...draft.allies];
  let changed = false;
  draft.candles = draft.candles.map((c) => {
    if (c.lit || !party.some((u) => u.x === c.x && u.y === c.y)) return c;
    changed = true;
    pushLog(draft, MESSAGES.candleLit);
    pushEvent(draft, { kind: "effect", at: { x: c.x, y: c.y }, effect: "boost" });
    return { ...c, lit: true };
  });
  if (changed) updateWard(draft);
}

/**
 * 大ボスの戦い方。このターンの行動を使ったら true（使わなければ通常の行動へ）。
 * omen: 予告があり、予告したターンより後なら、予告したマスにいる相手へ撃つ（当たらなくても予告は消える）。
 *   予告がなく charge が 0 で range 以内に相手が見えていれば、いちばん近い相手の足元を中心に予告する。
 * phase: HP が at 以下になったら into の種族へ変わる（1 回だけ。変わった種族は phase ではない）。
 * candles: interval ターンに 1 回、灯った燭台のうちボスにいちばん近いものを消す。
 * @param {GameState} draft
 * @param {Rng} rng
 * @param {Monster} m
 * @returns {boolean}
 */
export function bossAction(draft, rng, m) {
  const info = bossInfo(m.species);
  if (!info || !draft.bossMet) return false;
  if (info.style === "omen") return omenTurn(draft, rng, m, info);
  if (info.style === "phase") {
    if (m.hp > monsterStats(m).hp * (info.at ?? 0) || !info.into) return false;
    const before = monsterName(m);
    m.species = info.into;
    m.hp = Math.max(1, Math.round(monsterStats(m).hp * (info.hpRate ?? 1)));
    m.skills = initialSkills(/** @type {any} */ (null), info.into, m.level); // 大ボスのスキルは固定（rng を使わない）
    m.buff = null;
    pushLog(draft, MESSAGES.bossPhase(before, speciesById(info.into).name));
    pushEvent(draft, { kind: "phase", at: { x: m.x, y: m.y }, name: speciesById(info.into).name });
    return true;
  }
  if (info.style === "candles") {
    m.charge = (m.charge ?? 0) + 1;
    if (m.charge % (info.interval ?? 1) !== 0) return false;
    const lit = draft.candles.filter((c) => c.lit);
    if (lit.length === 0) return false;
    const target = lit.reduce((a, c) => (chebyshev(c, m) < chebyshev(a, m) ? c : a));
    draft.candles = draft.candles.map((c) => (c === target ? { ...c, lit: false } : c));
    updateWard(draft);
    pushLog(draft, MESSAGES.candleSnuff(monsterName(m)));
    pushEvent(draft, { kind: "effect", at: { x: target.x, y: target.y }, effect: "warp" });
    return true;
  }
  return false;
}

/**
 * 予告と範囲攻撃。
 * @param {GameState} draft
 * @param {Rng} rng
 * @param {Monster} m
 * @param {import("../data/bosses.js").BossInfo} info
 * @returns {boolean}
 */
function omenTurn(draft, rng, m, info) {
  if (m.omen) {
    if (m.omen.turn >= draft.turn) return true; // 予告したターンは構えたまま
    const cells = m.omen.cells;
    m.omen = undefined;
    m.charge = info.interval ?? 0;
    pushLog(draft, MESSAGES.bossBlast(monsterName(m)));
    pushEvent(draft, { kind: "blast", cells });
    const atk = monsterPower(m).atk * (info.power ?? 1);
    for (const u of [draft.player, ...draft.allies]) {
      if (draft.status !== "playing" || !cells.some((c) => c.x === u.x && c.y === u.y)) continue;
      const isPlayer = u === draft.player;
      const def = isPlayer ? playerPower(draft).def : allyPower(/** @type {Ally} */ (u)).def;
      const damage = rollDamage(rng, atk, def);
      pushEvent(draft, { kind: "attack", from: { x: m.x, y: m.y }, to: { x: u.x, y: u.y }, attacker: m.id, target: isPlayer ? "player" : /** @type {Ally} */ (u).id, hit: true, damage });
      pushLog(draft, isPlayer ? MESSAGES.enemyHit(monsterName(m), damage) : MESSAGES.enemyHitAlly(monsterName(m), monsterName(/** @type {Ally} */ (u)), damage));
      hurtParty(draft, u, damage);
    }
    return true;
  }
  if ((m.charge ?? 0) > 0) { m.charge = (m.charge ?? 0) - 1; return false; }
  const foes = [draft.player, ...draft.allies].filter((u) => chebyshev(u, m) <= (info.range ?? 0));
  if (foes.length === 0) return false;
  const target = foes.reduce((a, u) => (chebyshev(u, m) < chebyshev(a, m) ? u : a));
  const r = info.radius ?? 0;
  /** @type {Point[]} */
  const cells = [];
  for (let dy = -r; dy <= r; dy++) {
    for (let dx = -r; dx <= r; dx++) {
      const p = { x: target.x + dx, y: target.y + dy };
      if (Math.abs(dx) + Math.abs(dy) <= r && isWalkable(draft.map, p)) cells.push(p);
    }
  }
  m.omen = { cells, turn: draft.turn };
  pushLog(draft, MESSAGES.bossOmen(monsterName(m)));
  pushEvent(draft, { kind: "omen", cells });
  return true;
}

/**
 * 燭台のボスの守りの重ね（消えている燭台の数）をそろえる。
 * @param {GameState} draft
 */
function updateWard(draft) {
  const unlit = draft.candles.filter((c) => !c.lit).length;
  for (const m of draft.monsters) if (bossInfo(m.species)?.style === "candles") m.ward = unlit;
}

