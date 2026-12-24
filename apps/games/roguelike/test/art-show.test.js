// 大技の演出と音（GD 249.7）: 6 種類それぞれの専用の演出と音、設定ごとの出し分け、長さ、結果と乱数が変わらないこと。見え方はブラウザで確認する。
import { after, before, test } from "node:test";
import assert from "node:assert/strict";
import { installDom, removeDom } from "./fake-dom.js";
import { reduce } from "../src/core/reduce.js";
import { artState, heroOfArt } from "../src/debug-art.js";
import { ART_FX, ART_LOOKS, ART_TIME } from "../src/data/art-fx.js";
import { ART_SFX } from "../src/data/art-sound.js";
import { CRITICAL_FX, FX } from "../src/data/fx.js";
import { EPIC_STRIKE } from "../src/data/epic-gear.js";
import { HERO_KITS } from "../src/data/heroes.js";
import { SFX } from "../src/data/sound.js";
import { artShow } from "../src/ui/art-timing.js";
import { drawOverlays } from "../src/ui/fx-draw.js";
import { createFx } from "../src/ui/fx.js";
import { eventTimes } from "../src/ui/fx-timing.js";
import { hasten, soundCues } from "../src/ui/sound-cues.js";

before(installDom);
after(removeDom);

/** @typedef {import("../src/core/reduce.js").GameState} GameState */
const IDS = Object.values(HERO_KITS).flatMap((k) => k.arts.map((a) => a.skill.id));

/** 受付中から大技を 1 回出した前後。only は、ほかの者の行動を除いた後 @param {string} id @param {(s: GameState) => void} [change] */
function cast(id, change) {
  const prev = artState(5, /** @type {NonNullable<ReturnType<typeof heroOfArt>>} */ (heroOfArt(id)), id);
  prev.encore ??= { until: prev.turn, foe: prev.monsters[0].id }; // 狩りの号令は、けしかける所から始まる
  change?.(prev);
  const next = reduce(prev, { type: "art", dir: "e", target: prev.monsters[0].id });
  assert.equal(next.turn, prev.turn + 1, id);
  const show = /** @type {NonNullable<ReturnType<typeof artShow>>} */ (artShow(next.events));
  return { prev, next, show, only: { ...next, events: next.events.slice(show.cast, show.end) } };
}
/** @param {ReturnType<typeof cast>} c @param {{ light?: boolean, off?: boolean, speed?: number }} [o] */
function play({ prev, only }, { light = false, off = false, speed = 1 } = {}) {
  const fx = createFx({ reduced: () => light, off: () => off });
  fx.play(only, 0, speed, prev);
  return fx;
}
/** 10 ミリ秒ごとの様子 @param {ReturnType<typeof play>} fx */
const frames = (fx, until = ART_TIME.max + 10) => Array.from({ length: until / 10 }, (_, i) => ({ at: i * 10, ...fx.frame(i * 10) }));

test("6 種類すべてに専用の演出と専用の音があり、使い回しがない", () => {
  assert.equal(IDS.length, 6);
  assert.deepEqual(Object.keys(ART_LOOKS).sort(), [...IDS].sort());
  assert.equal(new Set(Object.values(ART_LOOKS).map((l) => l.scene)).size, 6);
  const names = Object.values(ART_LOOKS).flatMap((l) => Object.values(l.sfx));
  assert.equal(new Set(names).size, names.length);
  assert.deepEqual([...names].sort(), Object.keys(ART_SFX).sort());
  const shapes = IDS.map((id) => [...new Set(frames(play(cast(id))).flatMap((f) => f.overlays.flatMap(({ effect: e }) => (e.kind === "art" ? [e.shape] : []))))].sort().join());
  assert.equal(new Set(shapes).size, 6, shapes.join(" / "));
});

test("通常: 名前の帯・暗さ・閃光 1 回・揺れ・停止がそろい、会心とエピックより強い。決めた長さで終わって元に戻る", () => {
  for (const id of IDS) {
    const c = cast(id);
    const { strike, total } = c.show;
    assert.ok(total >= 900 && total <= (id === "huntcall" ? 1200 : 960), `${id} ${total}`);
    const fx = play(c);
    const all = frames(fx, total);
    assert.ok(all.every((f) => f.banner?.band), id);
    assert.ok(/** @type {(typeof all)[number]} */ (all.find((f) => f.at === ART_FX.dim.inMs + 10)).dim > 0.6);
    const flashes = all.filter((f, i) => f.flash > (all[i - 1]?.flash ?? 0));
    assert.deepEqual(flashes.length, 1, `${id}: 閃光は 1 回`);
    assert.ok(Math.abs(flashes[0].at - strike) <= 10);
    const hit = play(c).frame(strike + 5).shake;
    assert.ok(Math.hypot(hit.x, hit.y) > 0);
    const board = play(c);
    assert.equal(board.boardTime(strike + ART_FX.stop - 1), strike);
    assert.equal(board.boardTime(strike + ART_FX.stop + 1), strike + ART_FX.stop + 1);
    const again = play(c);
    assert.ok(again.busy(total - 1));
    assert.ok(!again.busy(total), `${id}: 決めた長さで終わる`);
    const end = again.frame(total);
    assert.deepEqual([end.dim, end.shake, end.flash, end.banner, end.overlays.length], [0, { x: 0, y: 0 }, 0, null, 0]);
  }
  assert.ok(ART_FX.shake.amplitude > CRITICAL_FX.shake.amplitude && ART_FX.shake.amplitude > EPIC_STRIKE.shake.amplitude);
  assert.ok(ART_FX.stop > CRITICAL_FX.stop && ART_FX.popup.scale > CRITICAL_FX.popup.scale);
  assert.ok(ART_FX.flash.peak > EPIC_STRIKE.flash.peak && ART_FX.flash.peak <= 0.6);
});

test("軽量・動きを減らす: 揺れ・停止・閃光・踏み込み・粒がなく、帯と止まった光と数字だけ。OFF は帯だけ", () => {
  for (const id of IDS) {
    const c = cast(id);
    for (const f of frames(play(c, { light: true }), c.show.total)) {
      assert.deepEqual([f.shake, f.flash, f.dim, f.offsets, f.trails, f.recoil], [{ x: 0, y: 0 }, 0, 0, {}, {}, {}], id);
      assert.ok(f.banner?.band);
      for (const { effect: e } of f.overlays) assert.ok((e.kind === "art" && e.light) || e.kind === "popup", `${id} ${e.kind}`);
    }
    assert.ok(play(c, { light: true }).frame(c.show.strike + 20).overlays.some((o) => o.effect.kind === "art"), id);
    assert.equal(play(c, { light: true }).boardTime(c.show.strike + 20), c.show.strike + 20);
    for (const f of frames(play(c, { off: true }), c.show.total)) {
      assert.deepEqual([f.overlays.length, f.shake, f.flash, f.dim, f.offsets], [0, { x: 0, y: 0 }, 0, 0, {}], id);
      assert.ok(f.banner?.band);
    }
  }
});

test("どの形も最後まで描け、止まった光では粒を描かない", () => {
  const ctx = /** @type {any} */ (document.createElement("canvas")).getContext("2d");
  for (const id of IDS) for (const light of [false, true]) for (const f of frames(play(cast(id), { light }))) {
    const arts = f.overlays.filter((o) => o.effect.kind === "art");
    const dots = drawOverlays(ctx, arts, 32);
    assert.ok(Number.isFinite(dots) && dots < 400, `${id} ${dots}`);
  }
});

test("早送りでは、画面も音も短くなる", () => {
  for (const id of IDS) {
    const c = cast(id);
    const fx = play(c, { speed: FX.fastForward.speed });
    assert.ok(!fx.busy(c.show.total / FX.fastForward.speed + 1), id);
    const cues = soundCues(c.prev, c.only, { type: "art" }, FX.fastForward.speed);
    const strike = cues.find((q) => q.name === ART_LOOKS[id].sfx.strike);
    assert.equal(strike?.delay, c.show.strike / FX.fastForward.speed);
    assert.equal(strike?.speed, FX.fastForward.speed);
  }
  assert.deepEqual(hasten([{ wave: "square", freq: 1, at: 30, duration: 60 }], 3), [{ wave: "square", freq: 1, at: 10, duration: 20 }]);
  assert.equal(hasten(SFX.hit), SFX.hit);
});

test("音: ためは初めに、決めは閃光と同じ時刻に鳴り、ふだんの技・振り・当たりの音は重ねない", () => {
  for (const id of IDS) {
    const { prev, only, show } = cast(id);
    const { sfx } = ART_LOOKS[id];
    const cues = soundCues(prev, only, { type: "art" }, 1);
    assert.deepEqual(cues.filter((c) => c.name === sfx.rise).map((c) => c.delay), [0]);
    assert.deepEqual(cues.filter((c) => c.name === sfx.strike).map((c) => c.delay), [show.strike]);
    assert.equal(cues.filter((c) => c.name === sfx.hit).length, sfx.hit ? show.leads.length : 0, id);
    if (id === "fullmoon") assert.ok(show.hits.length > 1 && show.leads.length === 0, "同時に当たっても、決めの音は 1 回");
    assert.ok(!cues.some((c) => ["skill", "swing", "hit", "use", "epicHit"].includes(c.name)), id);
    const rise = Math.max(...SFX[sfx.rise].map((t) => (t.at ?? 0) + t.duration));
    assert.ok(rise <= show.hits[0] + 1, `${id}: ためは最初の一撃までに終わる`);
    const strike = SFX[sfx.strike];
    assert.ok(strike.some((t) => t.wave === "triangle" && !t.at && t.freq < 150 && (t.volume ?? 1) >= 0.9), `${id}: 重い低音`);
    assert.ok(strike.some((t) => t.wave === "noise" && !t.at), `${id}: ノイズの一撃`);
    assert.ok(strike.some((t) => (t.at ?? 0) + t.duration >= 440), `${id}: 余韻`);
  }
});

test("音の重なりは、割れない大きさまで", () => {
  for (const [name, tones] of Object.entries(ART_SFX)) for (let ms = 0; ms < 800; ms += 5) {
    const sum = tones.filter((t) => (t.at ?? 0) <= ms && ms < (t.at ?? 0) + t.duration).reduce((n, t) => n + (t.volume ?? 1), 0);
    assert.ok(sum <= 3.1, `${name} ${ms}ms ${sum}`);
  }
});

test("ほかの者の行動は、大技の演出が終わってから始まる。大技のないターンの時刻は変わらない", () => {
  for (const id of IDS) {
    const { next, show } = cast(id);
    const times = eventTimes(next.events);
    assert.equal(times.length, next.events.length);
    assert.ok(times.slice(show.end).every((t) => t.start >= show.total), id);
    assert.ok(times.slice(show.cast, show.end).every((t) => t.hit <= show.total), id);
  }
  const rest = cast("fullmoon").next.events.filter((e) => e.kind !== "skill" && !(e.kind === "attack" && e.skill === "fullmoon"));
  assert.equal(artShow(rest), null);
  assert.equal(eventTimes(rest)[0]?.start ?? 0, 0);
});

test("狩りの号令は、仲間が残像つきで順に飛びかかり、揺れが強くなる。仲間の位置は変わらない", () => {
  const c = cast("huntcall");
  assert.equal(c.show.hits.length, c.prev.allies.length);
  const fx = play(c);
  const peak = (/** @type {number} */ at) => Math.max(...[2, 6, 10, 14, 18, 22, 26, 30].map((d) => { const { shake } = play(c).frame(at + d); return Math.hypot(shake.x, shake.y); }));
  const peaks = c.show.hits.map(peak);
  assert.ok(peaks.every((p, i) => i === 0 || p > peaks[i - 1]), String(peaks));
  const first = c.next.events[c.show.cast + 1];
  assert.ok(first.kind === "attack");
  const mid = fx.frame(c.show.hits[0] - 5);
  assert.ok(mid.trails[String(first.attacker)].length > 0);
  assert.deepEqual(fx.frame(c.show.total).offsets, {});
});

test("若葉の息吹が続くターンは、回復した者に小さな光。息吹のない回復には出ない", () => {
  const { next } = cast("leafbreath");
  next.player.hp = 1;
  const later = reduce({ ...next, monsters: [] }, { type: "wait" });
  const shapes = (/** @type {GameState} */ prev) => { const fx = createFx({ reduced: () => false }); fx.play(later, 0, 1, prev); return frames(fx).flatMap((f) => f.overlays).filter((o) => o.effect.kind === "art").length; };
  assert.ok(shapes({ ...next, monsters: [] }) > 0);
  assert.equal(shapes({ ...next, monsters: [], breath: undefined }), 0);
});

test("演出は、大技の結果と乱数を変えない", () => {
  for (const id of IDS) {
    const c = cast(id);
    const before = JSON.stringify([c.prev, c.next]);
    const fx = createFx({ reduced: () => false });
    fx.play(c.next, 0, 1, c.prev);
    frames(fx);
    soundCues(c.prev, c.next, { type: "art" }, 1);
    assert.equal(JSON.stringify([c.prev, c.next]), before, id);
    assert.equal(JSON.stringify(cast(id).next), JSON.stringify(c.next), id);
  }
});
