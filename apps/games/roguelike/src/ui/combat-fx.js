import { centerOf } from "../core/body.js";
import { speciesById } from "../data/monsters.js";
import { BLOOD_COLORS } from "../data/skill-fx.js";
import { lungeOffset, shakeOffset, impactOffset, flashAlpha, blinkOn } from "@kit/fx";
import { ART_FX } from "../data/art-fx.js";
import { COMBAT, CRITICAL_FX, FX_COLORS } from "../data/fx.js";
import { partyView } from "../core/vision.js";
import { CLIP_TIMING } from "../data/actor-animation.js";

/** @typedef {import("../core/reduce.js").GameState} State */
/** @typedef {import("../core/log.js").UnitRef} Ref */
/** @typedef {import("@kit/grid").Point} Point */

/** 近接は命中まで予備動作、弾を飛ばす動作は発射から決めを再生する。
 * @param {Ref} unit @param {Point} from @param {Point} to @param {number} leadMs 決めまでの時間。飛ぶ弾は発射時なので 0。
 * @returns {Extract<import("./fx.js").Effect, { kind: "attackPose" }>} */
export function attackPose(unit, from, to, leadMs) {
  const [, contact, recover] = CLIP_TIMING.attack;
  return { kind: "attackPose", unit, leadMs, duration: leadMs + contact + recover, direction: { x: to.x - from.x, y: to.y - from.y } };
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
    const x = e.at.x + (e.shift ?? 0), w = (e.rim ? ART_FX.popup.scale * ART_FX.popup.tight : e.critical ? CRITICAL_FX.popup.scale : 1) * (0.15 + e.text.length * 0.18);
    const lane = e.rim ? ART_FX.popup.lane : COMBAT.lane;
    let y = e.at.y - (lanes.get(e) ?? 0);
    while (!lanes.has(e) && occupied.some(p => Math.abs(p.x - x) < p.w + w && Math.abs(p.y - y) < lane * 0.99)) y -= lane;
    lanes.set(e, e.at.y - y);
    occupied.push({ x, y, w });
    frame.overlays.push({ ...o, effect: { ...e, lane: e.at.y - y } });
  }
}

/**
 * 駒の今の位置。いなければ null。
 * @param {State} state
 * @param {Ref} unit
 * @returns {Point | null}
 */
export function unitAt(state, unit) {
  if (unit === "player") return state.player;
  const u = state.allies.find((a) => a.id === unit) ?? state.monsters.find((m) => m.id === unit);
  return u ? centerOf(u) : null;
}
/**
 * 血しぶきの色（系統ごと）。このターンに倒れた者は前の state から探す。
 * @param {State} next
 * @param {State} prev
 * @param {Ref} unit
 * @returns {string}
 */
export function bloodOf(next, prev, unit) {
  const found = [...next.monsters, ...next.allies, ...prev.monsters, ...prev.allies].find((u) => u.id === unit);
  return BLOOD_COLORS[unit === "player" || !found ? "player" : speciesById(found.species).lineage];
}

/** 現在の描画指示を組み立てる。 @param {readonly {data:import("./fx.js").Effect,t:number}[]} active */
export function frameOf(active) {
  /** @type {import("./fx.js").FxFrame} */
  const out = { shake: { x: 0, y: 0 }, flash: 0, offsets: {}, recoil: {}, flares: {}, burnHold: {}, blinks: {}, poses: {}, dim: 0, trails: {}, overlays: [], banner: null };
  const hurtMs = CLIP_TIMING.hurt[0] + CLIP_TIMING.hurt[1];
  for (const { data: e, t } of active) {
    switch (e.kind) {
      case "lunge": {
        const { trail } = e;
        /** @param {number} at */
        const offset = (at) => lungeOffset(at, e.dx, e.dy, e.amplitude);
        out.offsets[String(e.unit)] = offset(t);
        if (trail) out.trails[String(e.unit)] = Array.from({ length: trail.count }, (_, i) => ({ at: offset(Math.max(0, t - trail.step * (i + 1))), alpha: trail.alpha * (1 - i / trail.count) }));
        break;
      }
      case "flare": out.flares = { ...out.flares, [String(e.unit)]: { t, up: e.up } }; break;
      case "burnHold": out.burnHold = { [String(e.unit)]: e.stage, ...out.burnHold }; break; // 同じ駒は先に入れたほうを優先
      case "dim": out.dim = e.peak * (t < e.hold ? Math.min(1, t / e.rise) : 1 - (t - e.hold) / (1 - e.hold)); break;
      case "attackPose": {
        const elapsed = t * e.duration;
        const prep = CLIP_TIMING.attack[0];
        const poseTime = elapsed < e.leadMs ? prep * elapsed / e.leadMs : prep + elapsed - e.leadMs;
        out.poses[String(e.unit)] = { kind: "attack", elapsed: poseTime, direction: e.direction };
        break;
      }
      case "blink":
        out.poses[String(e.unit)] = { kind: "hurt", elapsed: t * hurtMs };
        if (e.push) {
          const k = Math.sin(Math.sqrt(t) * Math.PI) * (1 - t);
          out.recoil[String(e.unit)] = { x: e.push.x * k, y: e.push.y * k };
        }
        if (blinkOn(t, e.times)) out.blinks[String(e.unit)] = true; break;
      case "shake": {
        const s = e.angle === undefined ? shakeOffset(t, e.amplitude) : impactOffset(t, e.amplitude, e.angle);
        out.shake = { x: out.shake.x + s.x, y: out.shake.y + s.y };
        break;
      }
      case "flash": out.flash = Math.max(out.flash, flashAlpha(t, e.peak)); break;
      case "banner": out.banner = { text: e.text, t, color: e.color, ...(e.band ? { band: e.band } : {}) }; break;
      case "hold": break;
      default: out.overlays.push({ effect: e, t });
    }
  }
  stackLabels(out);
  return out;
}
