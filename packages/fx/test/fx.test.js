import { test } from "node:test";
import assert from "node:assert/strict";
import { progress, shakeOffset, flashAlpha, blinkOn, lungeOffset, popupState, particles, spray, glowState, createTimeline, reduceMotion } from "@kit/fx";

const close = (a, b) => Math.abs(a - b) < 1e-9;

test("progress は 0〜1 に収まり、長さ 0 は 1", () => {
  assert.equal(progress(100, 200, 50), 0);
  assert.equal(progress(100, 200, 200), 0.5);
  assert.equal(progress(100, 200, 999), 1);
  assert.equal(progress(0, 0, 0), 1);
});

test("揺れは始まりに大きく、終わりで 0", () => {
  assert.deepEqual(shakeOffset(1, 10), { x: 0, y: 0 });
  const mid = shakeOffset(0.1, 10);
  assert.ok(Math.abs(mid.x) <= 9 && Math.abs(mid.y) <= 9);
  assert.ok(Math.abs(shakeOffset(0.9, 10).x) <= 1);
});

test("フラッシュは peak から 0 へ", () => {
  assert.equal(flashAlpha(0, 0.8), 0.8);
  assert.ok(close(flashAlpha(0.5, 0.8), 0.4));
  assert.equal(flashAlpha(1, 0.8), 0);
});

test("点滅: times 回点いて、終わったら消える。1 回なら前半だけ", () => {
  assert.deepEqual([0, 0.3, 0.55, 0.8].map((t) => blinkOn(t, 2)), [true, false, true, false]);
  assert.deepEqual([0.1, 0.6].map((t) => blinkOn(t, 1)), [true, false]);
  assert.equal(blinkOn(1, 2), false);
});

test("踏み込みは半分で最も遠く、始まりと終わりは 0", () => {
  assert.ok(close(lungeOffset(0, 1, 0, 4).x, 0));
  assert.ok(close(lungeOffset(0.5, 1, 0, 4).x, 4));
  assert.ok(close(lungeOffset(0.5, 1, 1, 4).x, 4 / Math.SQRT2));
  assert.deepEqual(lungeOffset(1, 1, 0, 4), { x: 0, y: 0 });
});

test("ポップアップは上へ浮かび、後半で消える", () => {
  assert.deepEqual(popupState(0, 10), { dy: -0, alpha: 1 });
  assert.equal(popupState(0.5, 10).alpha, 1);
  assert.ok(popupState(0.8, 10).alpha < 1);
  assert.ok(close(popupState(1, 10).dy, -10));
  assert.equal(popupState(1, 10).alpha, 0);
});

test("パーティクルは同じ seed で同じ、広がって消える", () => {
  assert.deepEqual(particles(5, 6, 0.4, 10), particles(5, 6, 0.4, 10));
  assert.notDeepEqual(particles(5, 6, 0.4, 10), particles(6, 6, 0.4, 10));
  const end = particles(5, 6, 1, 10);
  assert.equal(end.length, 6);
  assert.ok(end.every((p) => p.alpha === 0 && Math.hypot(p.x, p.y) <= 10 + 1e-9));
  assert.ok(particles(5, 6, 0, 10).every((p) => p.x === 0 && p.y === 0));
});

test("光は広がり、半分で最も明るく、終わりで消える", () => {
  assert.ok(close(glowState(0.5).alpha, 1));
  assert.equal(glowState(1).alpha, 0);
  assert.equal(glowState(1).radius, 1);
});

test("タイムライン: 遅れ・早送り・終わったものの取り除き", () => {
  /** @type {ReturnType<typeof createTimeline<string>>} */
  const tl = createTimeline();
  tl.add("a", 200, 0);
  tl.add("b", 200, 0, { delay: 100 });
  tl.add("c", 200, 0, { speed: 4 });
  assert.deepEqual(tl.active(25).map((e) => [e.data, e.t]), [["a", 0.125], ["c", 0.5]], "c は 4 倍速で長さ 50");
  assert.deepEqual(tl.active(50).map((e) => [e.data, e.t]), [["a", 0.25]]);
  assert.deepEqual(tl.active(150).map((e) => e.data), ["a", "b"]);
  assert.equal(tl.busy(299), true);
  assert.deepEqual(tl.active(300), []);
  assert.equal(tl.busy(300), false);
  tl.add("d", 100, 0);
  tl.add("e", 100, 0, { delay: 50 });
  tl.add("f", 100, 0);
  tl.remove((x) => x !== "f");
  assert.deepEqual(tl.active(60).map((x) => x.data), ["f"], "始まる前のものも取り除く");
  tl.clear();
  assert.equal(tl.busy(0), false);
});

test("動きを減らす: 揺れ・フラッシュを弱く短く、点滅は 1 回。設定なしならそのまま", () => {
  const factors = { strength: 0.3, durationScale: 0.5 };
  const spec = { duration: 200, amplitude: 10, peak: 0.8, times: 3 };
  assert.deepEqual(reduceMotion(spec, false, factors), spec);
  const r = reduceMotion(spec, true, factors);
  assert.equal(r.duration, 100);
  assert.ok(close(r.amplitude ?? 0, 3));
  assert.ok(close(r.peak ?? 0, 0.24));
  assert.equal(r.times, 1);
  assert.equal(spec.times, 3, "元は変えない");
});

test("しぶき: 向きのある方へ飛び、seed が同じなら同じ。終わりで消える", () => {
  const right = spray(3, 12, 0.5, 1, 0, 10);
  assert.equal(right.length, 12);
  assert.ok(right.every((p) => p.x > 0 && p.alpha > 0));
  assert.deepEqual(spray(3, 12, 0.5, 1, 0, 10), right);
  const all = spray(3, 30, 0.5, 0, 0, 10);
  assert.ok(all.some((p) => p.x > 0) && all.some((p) => p.x < 0));
  assert.ok(spray(3, 12, 1, 1, 0, 10).every((p) => p.alpha === 0));
});
