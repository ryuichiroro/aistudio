import { MESSAGES } from "../data/messages.js";
import { COMBAT, FX_COLORS } from "../data/fx.js";
import { heroName } from "../core/hero-name.js";
import { monsterName } from "../core/monster.js";
import { partyView } from "../core/vision.js";

/** @typedef {import("../core/reduce.js").GameState} State */
/** @typedef {import("../core/log.js").UnitRef} Ref */
/** @typedef {import("@kit/grid").Point} Point */

/** 会心はログだけに記録される。命中文を末尾から一度ずつ消費し、直前の会心文と照合する。
 * @param {State} state @param {State} prev */
export function criticalHits(state, prev) {
  const hits = new Set();
  if (state === prev || !state.log?.length) return hits;
  const log = state.log;
  let overlap = Math.min(prev.log.length, log.length);
  while (overlap && !prev.log.slice(-overlap).every((v,i) => v === log[i])) overlap--;
  const units = [...prev.allies, ...prev.monsters, ...state.allies, ...state.monsters];
  /** @param {Ref} id */
  const name = id => {
    if (id === "player") return heroName(state);
    const unit = units.find(u => u.id === id);
    return unit ? monsterName(unit) : null;
  };
  let end = state.log.length;
  for (let i = state.events.length - 1; i >= 0 && end > overlap; i--) {
    const e = state.events[i];
    if (e.kind !== "attack" || !e.hit) continue;
    const a = name(e.attacker), b = name(e.target);
    if (!a || !b) continue;
    const d = e.damage;
    const lines = e.skill ? [MESSAGES.skillHit(b, d)] : e.attacker === "player" ? [MESSAGES.playerHit(b, d)]
      : e.target === "player" ? [MESSAGES.enemyHit(a, d)]
      : [MESSAGES.allyHit(a, b, d), MESSAGES.allySupport(a, b, d), MESSAGES.enemyHitAlly(a, b, d)];
    let j = end - 1;
    while (j >= overlap && !lines.includes(state.log[j])) j--;
    if (j < overlap) continue;
    if (j > overlap && state.log[j - 1] === MESSAGES.critical(a)) hits.add(i);
    end = j;
  }
  return hits;
}

/** 視界は本編の盤面と同じ。プレビューにはマップがない。
 * @param {State} state @returns {(at: Point) => boolean} */
export function visibleAt(state) {
  if (!state.map) return () => true;
  /** @type {Set<number> | undefined} */
  let cells;
  return p => {
    cells ??= new Set(partyView(state));
    return cells.has(Math.round(p.y) * state.map.width + Math.round(p.x));
  };
}

/** @param {Ref} target @param {boolean} critical */
export function damageColor(target, critical) {
  return critical ? COMBAT.gold : target === "player" ? FX_COLORS.playerDamage : FX_COLORS.damage;
}

/** @param {Point} at @param {Point} from @param {number} damage @param {boolean} light */
export function recoil(at, from, damage, light) {
  const x = at.x - from.x, y = at.y - from.y;
  const r = COMBAT.recoil;
  const amount = (r.base + r.extra * Math.min(1, damage / r.full)) * (light ? COMBAT.lightRatio : 1);
  const length = Math.hypot(x, y) || 1;
  return { x: amount * x / length, y: amount * y / length };
}

/** @type {WeakMap<import("./fx.js").Overlay,number>} */
const lanes = new WeakMap();

/** 表示中の数字を先着順に配置。隣のマスにかかる長い数字も避ける。
 * @param {import("./fx.js").FxFrame} frame */
export function stackLabels(frame) {
  /** @type {{x:number,y:number,w:number}[]} */
  const occupied = [];
  const labels = frame.overlays.filter(o => o.effect.kind === "popup");
  if (!labels.length) return;
  frame.overlays = frame.overlays.filter(o => o.effect.kind !== "popup");
  for (const o of labels) {
    const e = o.effect;
    if (e.kind !== "popup") continue;
    const x = e.at.x, w = (e.critical ? COMBAT.criticalScale : 1) * (0.15 + e.text.length * 0.18);
    let y = e.at.y - (lanes.get(e) ?? 0);
    while (!lanes.has(e) && occupied.some(p => Math.abs(p.x - x) < p.w + w && Math.abs(p.y - y) < COMBAT.lane * 0.99)) y -= COMBAT.lane;
    lanes.set(e, e.at.y - y);
    occupied.push({ x, y, w });
    frame.overlays.push({ ...o, effect: { ...e, lane: e.at.y - y } });
  }
}
