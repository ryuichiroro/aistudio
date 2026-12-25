import { test } from "node:test";
import assert from "node:assert/strict";
import { createGame, reduce } from "../src/core/reduce.js";
import { visibleAt } from "../src/ui/combat-fx.js";
import { createFx } from "../src/ui/fx.js";
import { FX, FX_TEXT } from "../src/data/fx.js";
import { eventTimes } from "../src/ui/fx-timing.js";
import { fromAscii } from "./helpers.js";

/** @typedef {import("../src/core/log.js").GameEvent} GameEvent */

/**
 * events だけを持つ state。
 * @param {GameEvent[]} events
 */
function withEvents(events) {
  return { ...fromAscii(["#####", "#@.m#", "#####"]), events };
}

const hit = /** @type {GameEvent} */ ({ kind: "attack", from: { x: 1, y: 1 }, to: { x: 2, y: 1 }, attacker: "player", target: 5, hit: true, damage: 7 });

test("命中: 踏み込み → 斬撃・白い点滅・ダメージの数字。0.2 秒前後で踏み込みは終わる", () => {
  const fx = createFx({ reduced: () => false });
  fx.play(withEvents([hit]), 0, 1);
  const early = fx.frame(FX.lunge.duration / 2 - 1);
  assert.ok(early.offsets.player.x > 0, "相手の方向へ踏み込む");
  const mid = fx.frame(FX.lunge.duration / 2 + 10);
  assert.ok(mid.blinks["5"], "受けた側が白く点滅");
  assert.ok(mid.overlays.some((o) => o.effect.kind === "strike" && o.effect.slash));
  assert.ok(mid.overlays.some((o) => o.effect.kind === "popup" && o.effect.text === "7"));
  assert.equal(fx.frame(FX.lunge.duration + 1).offsets.player, undefined);
  assert.ok(FX.lunge.duration <= 250 && FX.strike.duration <= 250 && FX.blink.duration <= 250);
});

test("外れは「ミス」、回復は緑の数字、倒すとパーティクル、ボスを倒すとフラッシュと終了画面の待ち", () => {
  const fx = createFx({ reduced: () => false });
  fx.play(withEvents([
    { ...hit, hit: false, damage: 0 },
    { kind: "heal", unit: "player", amount: 12 },
    { kind: "defeat", at: { x: 2, y: 1 }, id: 5, boss: true },
  ]), 0, 1);
  const f = fx.frame(2 * FX.stagger + FX.lunge.duration / 2 + 50);
  const texts = f.overlays.filter((o) => o.effect.kind === "popup").map((o) => o.effect.kind === "popup" && o.effect.text);
  assert.deepEqual(texts.sort(), ["+12", "ミス"].sort());
  assert.ok(f.overlays.some((o) => o.effect.kind === "particles"));
  assert.ok(f.flash > 0);
  assert.equal(fx.acting(FX.bossDefeat.endDelay - 1), true);
  assert.equal(fx.acting(3 * FX.bossDefeat.endDelay), false);
});

test("ボス部屋に入ると揺れと名前の表示", () => {
  const fx = createFx({ reduced: () => false });
  fx.play(withEvents([{ kind: "bossRoom", name: "オオグロガネ" }]), 0, 1);
  const f = fx.frame(50);
  assert.ok(Math.abs(f.shake.x) + Math.abs(f.shake.y) > 0);
  assert.equal(f.banner?.text, "オオグロガネ");
});

test("ぬし専用モンスターが視界外でも住みかの接近警告は表示する", () => {
  const start = createGame(3, { startFloor: 3, startLevel: 6, lord: "bargrea" });
  const state = reduce({ ...start, monsters: start.monsters.filter((m) => m.lair) }, { type: "wait" });
  const warning = state.events.find((e) => e.kind === "danger");
  assert.ok(warning && warning.kind === "danger");
  assert.equal(visibleAt(state)(warning.at), false);
  const fx = createFx({ reduced: () => false, visibility: visibleAt });
  fx.play(state, 0, 1);
  assert.equal(fx.frame(50).banner?.text, "⚠ 危険 ★★★★★");
});

test("動きを減らす設定では揺れ・フラッシュが弱く短く、点滅は 1 回", () => {
  const normal = createFx({ reduced: () => false });
  const reduced = createFx({ reduced: () => true });
  const events = withEvents([hit, { kind: "bossRoom", name: "x" }, { kind: "defeat", at: { x: 2, y: 1 }, id: 5, boss: true }]);
  normal.play(events, 0, 1);
  reduced.play(events, 0, 1);
  let maxN = 0;
  let maxR = 0;
  for (let t = 0; t < 500; t += 5) {
    maxN = Math.max(maxN, Math.hypot(normal.frame(t).shake.x, normal.frame(t).shake.y));
    maxR = Math.max(maxR, Math.hypot(reduced.frame(t).shake.x, reduced.frame(t).shake.y));
  }
  assert.ok(maxR < maxN * 0.5, `${maxR} / ${maxN}`);
  // frame は終わった演出を取り除くので、時刻を戻して比べるときは作り直す
  const flashAt = (/** @type {boolean} */ isReduced) => { const fx = createFx({ reduced: () => isReduced }); fx.play(events, 0, 1); return fx.frame(2 * FX.stagger + FX.lunge.duration / 2 + 30).flash; };
  assert.ok(flashAt(true) < flashAt(false));
  const blinkOn = (/** @type {boolean} */ isReduced) => {
    const fx = createFx({ reduced: () => isReduced });
    fx.play(events, 0, 1);
    let flips = 0;
    let prev = false;
    for (let t = 0; t < 600; t += 2) { const on = Boolean(fx.frame(t).blinks["5"]); if (on && !prev) flips += 1; prev = on; }
    return flips;
  };
  assert.equal(blinkOn(true), 1);
  assert.equal(blinkOn(false), FX.blink.times);
});

test("早送り（押しっぱなし）では演出が speed 倍で終わる", () => {
  const fx = createFx({ reduced: () => false });
  fx.play(withEvents([hit]), 0, FX.fastForward.speed);
  assert.equal(fx.busy(FX.popup.duration), false);
});

/** play のあと、出ている間に見えた文字 @param {import("../src/core/reduce.js").GameState} next @param {import("../src/core/reduce.js").GameState} prev */
function supportLabels(next, prev) {
  const fx = createFx({ reduced: () => false });
  fx.play(next, 0, 1, prev);
  return fx.frame(FX.lunge.duration / 2 + FX.stagger).overlays.flatMap((o) => (o.effect.kind === "popup" && o.effect.text === FX_TEXT.support ? [o.effect.at] : []));
}

test("「援護！」は味方越しに攻撃したときだけ、助けた仲間の上に出る。待ち時間は増えない", () => {
  const line = fromAscii(["#######", "#M@k..#", "#######"], { level: 10, rooms: [{ x: 1, y: 1, w: 5, h: 1 }] });
  line.monsters[0].hp = 9999;
  const helped = reduce(line, { type: "wait" });
  assert.deepEqual(supportLabels(helped, line).map(({ x, y }) => [x, y]), [[1, 1]]);
  const plain = helped.events.map((e) => (e.kind === "attack" ? { ...e, allySupport: undefined } : e));
  assert.deepEqual(eventTimes(helped.events), eventTimes(plain));
  for (const row of ["#@Mk..#", "#M@.k.#"]) { // 隣の敵を自分で攻撃した / すき間があって援護できない
    const s = fromAscii(["#######", row, "#######"], { level: 10, rooms: [{ x: 1, y: 1, w: 5, h: 1 }] });
    s.monsters[0].hp = 9999;
    const next = reduce(s, { type: "wait" });
    assert.deepEqual(supportLabels(next, s), [], row);
  }
});
