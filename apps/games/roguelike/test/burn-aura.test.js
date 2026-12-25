// 炎上の足元の炎（GD 262 章）。
import { test } from "node:test";
import assert from "node:assert/strict";
import { createRng } from "@kit/rng";
import { checkSprite } from "@kit/pixel";
import { strikeWith } from "../src/core/skill-strike.js";
import { burnStage } from "../src/core/skills.js";
import { BURN_ART, BURN_AURA, BURN_PALETTE } from "../src/data/burn-aura.js";
import { FOE_BAR } from "../src/data/board-view.js";
import { SPRITE_SIZE } from "../src/data/sprites/index.js";
import { skillById } from "../src/data/skills.js";
import { burnEmbers, burnFlames, burnPainter, shownBurn } from "../src/ui/burn-aura.js";
import { frameOf } from "../src/ui/combat-fx.js";
import { createFx } from "../src/ui/fx.js";
import { fromAscii } from "./helpers.js";

/** @typedef {import("../src/ui/ss-aura.js").Quality} Quality */
const STAGES = [1, 2, 3];
const TIMES = Array.from({ length: 60 }, (_, i) => i * 70);
/** @param {number} stage @param {{ size?: number, time?: number, quality?: Quality, reduced?: boolean, flare?: import("../src/ui/burn-aura.js").Flare }} [o] */
const flames = (stage, { size = 1, time = 0, quality = "normal", reduced = false, flare } = {}) => burnFlames(1, stage, size, time, quality, reduced, flare);
/** @param {ReturnType<typeof flames>} list */
const tallest = (list) => Math.max(...list.map((f) => f.height));
/** @param {number} stage @param {Quality} quality */
const embers = (stage, quality, reduced = false) => TIMES.reduce((n, t) => n + burnEmbers(1, stage, t, quality, reduced).length, 0);
/** @param {number} stage */
const burning = (stage) => ({ sleep: 0, poison: 0, bind: 0, ...(stage ? { burn: 10, burnStage: stage } : {}) });

test("炎の絵に穴がなく、段階ごとに数と高さが増える。前の炎は足元だけ、0 では何も出ない", () => {
  for (const rows of Object.values(BURN_ART).flat()) assert.deepEqual(checkSprite(rows, BURN_PALETTE), []);
  assert.deepEqual(STAGES.map((s) => flames(s).length), [1, 2, 3]);
  const heights = STAGES.map((s) => tallest(flames(s)));
  assert.ok(heights[0] < heights[1] && heights[1] < heights[2], String(heights));
  for (const s of STAGES) for (const f of flames(s)) if (f.front) assert.ok(f.height <= SPRITE_SIZE * 0.4);
  assert.deepEqual([flames(0), embers(0, "normal")], [[], 0]);
  assert.deepEqual([embers(1, "normal") === 0, embers(2, "normal") > 0, embers(3, "normal") > embers(2, "normal")], [true, true, true]);
});

test("+1 の炎は下端が敵の HP バーより上にあり、+2 より低く、数も少ない", () => {
  const [one] = flames(1);
  assert.ok(one.y <= SPRITE_SIZE - FOE_BAR.height);
  assert.ok(one.height < flames(2)[0].height && one.width < flames(2)[0].width);
});

test("軽量は火の粉だけがなく、OFF と動きを減らすは時刻が変わっても同じ形。どれも段階で数が違う", () => {
  for (const s of STAGES) {
    assert.deepEqual([embers(s, "light"), embers(s, "off"), embers(s, "normal", true)], [0, 0, 0]);
    assert.equal(new Set(TIMES.map((time) => JSON.stringify(flames(s, { time, quality: "light" })))).size > 1, true);
    for (const still of /** @type {const} */ ([{ quality: "off" }, { reduced: true }])) {
      const shapes = TIMES.map((time) => JSON.stringify(flames(s, { ...still, time, flare: { t: (time % 500) / 500, up: true } })));
      assert.equal(new Set(shapes).size, 1);
      assert.equal(flames(s, still).length, s);
    }
  }
});

test("大きい敵では、炎の並びも 1 つの大きさも体の幅に合う", () => {
  for (const s of STAGES) {
    const [one, two] = [flames(s), flames(s, { size: 2 })];
    assert.deepEqual(two.map((f) => [f.x, f.y, f.width, f.height]), one.map((f) => [f.x, f.y, f.width, f.height].map((n) => n * 2)));
  }
  const xs = flames(3, { size: 2 }).map((f) => f.x);
  assert.ok(Math.max(...xs) - Math.min(...xs) > SPRITE_SIZE * 2 * 0.8);
});

test("潜っている敵と化けている敵には描かない。踏み込みと押し出しには付いていく", () => {
  /** @param {object} extra @param {import("../src/ui/fx.js").FxFrame | null} [fx] */
  const drawn = (extra, fx = null) => {
    /** @type {number[]} */
    const lefts = [];
    const canvas = { getContext: () => new Proxy({}, { get: () => () => {}, set: () => true }) };
    const had = globalThis.document;
    Object.assign(globalThis, { document: { createElement: () => canvas } });
    try {
      const ctx = /** @type {CanvasRenderingContext2D} */ (/** @type {unknown} */ ({ fillRect() {}, drawImage: (/** @type {unknown} */ _, /** @type {number} */ x) => lefts.push(x) }));
      const paint = burnPainter(ctx, 64, 0, fx, false, "normal");
      for (const back of [true, false]) paint({ id: 1, x: 2, y: 2, ail: burning(3), ...extra }, back);
    } finally { Object.assign(globalThis, { document: had }); }
    return lefts;
  };
  assert.equal(drawn({}).length, 3);
  assert.deepEqual([drawn({ under: 2 }), drawn({ disguised: true }), drawn({ ail: burning(0) })], [[], [], []]);
  assert.deepEqual([shownBurn({ ail: burning(2) }), shownBurn({ ail: burning(2), under: 1 })], [2, 0]);
  const moved = { ...frameOf([]), offsets: { 1: { x: 0.5, y: 0 } }, recoil: { 1: { x: 0.25, y: 0 } } };
  assert.deepEqual(drawn({}, moved), drawn({}).map((x) => x + 48));
});

test("段階が上がった出来事でだけ大きく燃え上がり、+3 のかけ直しは小さく揺れるだけ。描画は state を変えない", () => {
  for (const before of [0, 1, 2, 3]) {
    const prev = fromAscii(["#######", "#@m...#", "#######"], { rooms: [{ x: 1, y: 1, w: 5, h: 1 }] });
    prev.monsters[0].ail = burning(before);
    prev.monsters[0].hp = 9999;
    const next = structuredClone(prev);
    strikeWith(next, { ...createRng(1), chance: (/** @type {number} */ p) => p > 0.5 }, next.player, next.monsters[0], skillById("sparks"), false);
    assert.equal(burnStage(next.monsters[0]), Math.min(3, before + 1));
    const kept = structuredClone(next);
    const fx = createFx({ reduced: () => false });
    fx.play(next, 0, 1, prev);
    const frames = Array.from({ length: 200 }, (_, i) => fx.frame(i * 10));
    const flares = frames.flatMap((f) => f.flares?.[1] ?? []);
    assert.ok(flares.length > 0);
    assert.ok(flares.every((f) => f.up === (before < 3)));
    for (const f of frames) if (f.burnHold && 1 in f.burnHold) assert.equal(f.burnHold[1], before);
    assert.deepEqual(next, kept);
  }
  const swell = (/** @type {boolean} */ up) => Math.max(...[0.1, 0.25, 0.5].map((t) => tallest(flames(3, { flare: { t, up } })))) / tallest(flames(3));
  assert.ok(swell(true) > 1.5);
  assert.equal(swell(false), 1);
  assert.notEqual(flames(3, { flare: { t: 0.1, up: false } })[0].x, flames(3)[0].x);
  for (const f of flames(3, { flare: { t: 0.25, up: true } })) if (f.front) assert.ok(f.height <= SPRITE_SIZE / 2);
  const calm = createFx({ reduced: () => false });
  calm.play({ ...fromAscii(["#@m#"]), events: [{ kind: "venom", unit: 1, at: { x: 2, y: 0 }, amount: 3, burn: 2 }] }, 0, 1);
  assert.deepEqual(calm.frame(300).flares, {});
  assert.ok(BURN_AURA.up.duration > BURN_AURA.again.duration);
});
