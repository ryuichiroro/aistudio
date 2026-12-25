// 炎上（GD 262 章）の足元の炎: 炎と火の粉の並びの計算、燃え上がりの判定、盤面への描画。描画のみで、state は読むだけ。
import { sizeOf } from "../core/body.js";
import { burnStage } from "../core/skills.js";
import { BURN } from "../data/burn.js";
import { BURN_ART, BURN_AURA, BURN_PALETTE, BURN_STAGES } from "../data/burn-aura.js";
import { SPRITE_SIZE } from "../data/sprites/index.js";
import { drawMotes } from "./rank-aura.js";
import { cellHash } from "./scenery.js";
import { spriteCanvas } from "./sprite-cache.js";

/** @typedef {import("./ss-aura.js").Quality} Quality */
/** @typedef {import("../core/reduce.js").GameState} GameState */
/** @typedef {{ t: number, up: boolean }} Flare 燃え上がり。t は 0〜1、up は段階が上がったか（false なら小さく揺れるだけ） */
/** 炎 1 つ。x は中心、y は下端、width・height は大きさ（どれも体の左上からのドット。大きい敵は 32 ドット四方） @typedef {{ x: number, y: number, width: number, height: number, rows: import("@kit/pixel").Pixmap, front: boolean }} Flame */
/** @typedef {import("../core/body.js").Body & { id: number | "player", ail: import("../core/skills.js").Ailments, disguised?: boolean, under?: number }} Wearer */

/** 炎を見せる段階。化けている者と潜っている者は、居場所や正体を明かさないように 0 @param {Pick<Wearer, "ail" | "disguised" | "under">} unit @returns {number} */
export const shownBurn = (unit) => (unit.disguised || unit.under ? 0 : burnStage(unit));

/** 炎を動かさないか（「動きを減らす」と OFF） @param {Quality} quality @param {boolean} reduced */
const isStill = (quality, reduced) => reduced || quality === "off";

/** @param {Wearer["id"]} id */
const seedOf = (id) => (id === "player" ? 0 : id);

/**
 * その時刻の炎。段階 0 なら空。
 * @param {Wearer["id"]} id 個体ごとにコマをずらす
 * @param {number} stage 0〜3
 * @param {number} size 体の 1 辺（マス）
 * @param {number} timeMs
 * @param {Quality} quality
 * @param {boolean} reduced 動きを減らす
 * @param {Flare} [flare]
 * @returns {Flame[]}
 */
export function burnFlames(id, stage, size, timeMs, quality, reduced, flare) {
  if (stage <= 0) return [];
  const still = isStill(quality, reduced);
  const { up, again } = BURN_AURA;
  const swell = !still && flare?.up ? Math.sin(Math.PI * Math.sqrt(flare.t)) : 0; // 速く伸びて、ゆっくり戻る
  const sway = !still && flare && !flare.up ? Math.sin(flare.t * Math.PI * 2 * again.times) * (1 - flare.t) * again.sway : 0;
  const body = SPRITE_SIZE * size;
  return BURN_STAGES[stage - 1].flames.flatMap(({ x, y = BURN_AURA.base, art, front }, i) => {
    const frames = BURN_ART[art];
    const rows = frames[(still ? i : Math.floor(timeMs / BURN_AURA.frameMs) + seedOf(id) + i) % frames.length];
    const flame = (/** @type {boolean} */ before) => ({
      x: x * body + sway * size, y: y * body, rows, front: before,
      width: rows[0].length * size * (1 + (up.width - 1) * swell), height: rows.length * size * (1 + ((before ? up.front : front ? up.behind : up.height) - 1) * swell),
    });
    return front && swell > 0 ? [flame(false), flame(true)] : [flame(front)]; // 前の炎は顔を隠さないように低いまま、体の後ろで燃え上がる
  });
}

/**
 * その時刻の火の粉。体の左右の端だけを上がる。通常の演出のときだけ。
 * @param {Wearer["id"]} id @param {number} stage @param {number} timeMs @param {Quality} quality @param {boolean} reduced
 * @returns {import("./rank-aura.js").Mote[]} 位置は体に対する割合
 */
export function burnEmbers(id, stage, timeMs, quality, reduced) {
  if (stage <= 0 || reduced || quality !== "normal") return [];
  const e = BURN_AURA.embers;
  const { embers: count } = BURN_STAGES[stage - 1];
  return Array.from({ length: count }, (_, i) => {
    const clock = timeMs + (i * e.riseMs) / count;
    const t = (clock % e.riseMs) / e.riseMs;
    const side = ((cellHash(seedOf(id) + i, Math.floor(clock / e.riseMs), 17) % 1000) / 1000) * (e.band + e.out) - e.out;
    return { x: i % 2 ? 1 - side : side, y: BURN_AURA.base - e.rise * t, size: e.size, alpha: 1 - t };
  });
}

/**
 * 炎上の出来事から、燃え上がりの演出を作る道具（1 回の play ごとに作る）。
 * +3 のままかけ直したときだけ小さく揺れる（それより下は、かけるたびに必ず上がるため）。上がるときは、当たるまで前の段階の炎で見せる。
 * @param {GameState} prev 前の state
 * @returns {(e: Extract<import("../core/log.js").GameEvent, { kind: "effect" }>, hit: number) => { effect: import("./fx-types.js").Effect, duration: number, delay: number }[]} hit は当たる時刻
 */
export function burnRises(prev) {
  /** @type {Map<Wearer["id"], number>} */
  const now = new Map();
  return ({ effect, unit, stage }, hit) => {
    if (effect !== "burn" || unit === undefined || !stage) return [];
    const u = unit === "player" ? prev.player : [...prev.monsters, ...prev.allies].find((m) => m.id === unit);
    const last = now.get(unit) ?? (u ? burnStage(u) : 0);
    now.set(unit, stage);
    const up = stage < BURN.max || last < BURN.max;
    const before = last < stage ? last : 0; // 同じターンに治ってから、また燃えた
    return [
      { effect: { kind: "flare", unit, up }, duration: (up ? BURN_AURA.up : BURN_AURA.again).duration, delay: hit },
      ...(up && hit > 0 ? [{ effect: /** @type {const} */ ({ kind: "burnHold", unit, stage: before }), duration: hit, delay: 0 }] : []),
    ];
  };
}

/**
 * 足元の炎を描く道具。踏み込み・押し出し・入れ替わりにも付いていく。back は体の後ろ（高い炎と火の粉）、そうでなければ前（低い炎）
 * @param {CanvasRenderingContext2D} ctx
 * @param {number} cell 1 マスの大きさ
 * @param {number} timeMs
 * @param {import("./fx.js").FxFrame | null} fx
 * @param {boolean} reduced
 * @param {Quality} quality
 * @returns {(unit: Wearer, back: boolean) => void}
 */
export function burnPainter(ctx, cell, timeMs, fx, reduced, quality) {
  return (unit, back) => {
    const shown = shownBurn(unit);
    if (shown === 0) return;
    const key = String(unit.id);
    const stage = fx?.burnHold?.[key] ?? shown; // 弾が当たるまでは前の段階
    if (stage === 0) return;
    const size = sizeOf(unit), dot = cell / SPRITE_SIZE;
    const o = fx?.offsets[key], push = fx?.recoil[key];
    const left = Math.round((unit.x + (o?.x ?? 0) + (push?.x ?? 0)) * cell);
    const top = Math.round((unit.y + (o?.y ?? 0) + (push?.y ?? 0)) * cell);
    for (const f of burnFlames(unit.id, stage, size, timeMs, quality, reduced, fx?.flares?.[key])) {
      if (f.front === back) continue;
      const width = Math.round(f.width * dot), height = Math.round(f.height * dot);
      ctx.drawImage(spriteCanvas(f.rows, BURN_PALETTE, 1), left + Math.round(f.x * dot - width / 2), top + Math.round(f.y * dot) - height, width, height);
    }
    if (back) drawMotes(ctx, burnEmbers(unit.id, stage, timeMs, quality, reduced), left, top, cell * size, dot * size, { moteColor: BURN_AURA.embers.color });
  };
}
