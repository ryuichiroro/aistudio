import { test } from "node:test";
import assert from "node:assert/strict";
import { createSound, noteFrequency } from "../src/index.js";
import { fakeContext, fakeTime } from "./fake-context.js";

/** 1 音 0.125 秒で、1 周 1 秒の曲（曲ごとに音の高さが違う） @param {string} note @param {string} [first] 1 周の頭の音 */
const song = (note, first = note) => ({ bpm: 120, tracks: [{ wave: /** @type {const} */ ("sine"), notes: `${first} ${Array(7).fill(note).join(" ")}` }] });
const A = song("C4"), B = song("C3"), C = song("C5");
const FADE = { fadeMs: 700 };

/** @param {import("node:test").TestContext} t */
function setup(t) {
  const ctx = fakeContext();
  const time = fakeTime(t, [ctx]);
  /** @type {any[]} */
  const buses = [];
  const createGain = ctx.createGain;
  ctx.createGain = () => { const g = createGain(); buses.push(g); return g; };
  const sound = createSound({ nav: {}, createContext: () => /** @type {any} */ (ctx) });
  sound.unlock();
  const master = buses[0];
  return {
    ctx, time, sound,
    /** まだつながっている、曲ごとの音量 */
    songs: () => buses.filter((g) => g.out.includes(master)),
    /** その高さの音 @param {string} name @returns {any[]} */
    notes: (name) => ctx.sources.filter((s) => s.frequency.value === noteFrequency(name)),
  };
}

test("onEnd: 音の時計で 1 周だけ予約し、終わったら次の曲へ。停止中は進まず、2 周目の頭は予約しない", (t) => {
  const { ctx, time, sound, notes } = setup(t);
  const once = song("C3", "G3");
  sound.playMusic(A);
  time.pass(1000);
  const from = ctx.currentTime;
  let ends = 0;
  sound.playMusic(once, { ...FADE, onEnd: () => { ends++; sound.playMusic(A, FADE); } });
  time.pass(500);
  sound.setPaused(true);
  time.pass(60000);
  assert.equal(ends, 0, "停止中は進まない");
  sound.setPaused(false);
  time.pass(450);
  assert.equal(ends, 0, "1 周の終わりの前");
  assert.equal(sound.status().song, once);
  time.pass(150);
  assert.equal(ends, 1);
  assert.equal(sound.status().song, A);
  assert.ok(ctx.currentTime - from < 1.2);
  time.pass(3000);
  assert.equal(notes("G3").length, 1, "頭の音は 1 回だけ");
  assert.equal(notes("C3").length, 7, "1 周は全部鳴る");
  assert.equal(ends, 1);
});

test("onEnd: 途中でほかの曲に替えるか止めたら呼ばない。次の曲を流さなければ止まる", (t) => {
  const { time, sound, songs } = setup(t);
  let ends = 0;
  const onEnd = () => { ends++; };
  sound.playMusic(B, { onEnd });
  time.pass(500);
  sound.playMusic(A, FADE);
  time.pass(3000);
  sound.playMusic(B, { onEnd });
  time.pass(500);
  sound.stopMusic(FADE);
  time.pass(3000);
  assert.equal(ends, 0);
  sound.playMusic(B, { onEnd });
  time.pass(3000);
  assert.equal(ends, 1);
  assert.equal(sound.status().song, null);
  assert.equal(songs().length, 0);
});

test("切り替え中に停止して戻っても、前の曲は消えるまで音を出し続け、音の時計で 700ms かけて消える", (t) => {
  const { ctx, time, sound, songs, notes } = setup(t);
  sound.playMusic(A);
  time.pass(1000);
  const [old] = songs();
  const from = ctx.currentTime;
  sound.playMusic(B, FADE);
  time.pass(50);
  sound.setPaused(true);
  time.pass(5000);
  assert.ok(songs().includes(old), "停止中に片付けない");
  assert.ok(notes("C4").every((s) => !s.stopped));
  sound.setPaused(false);
  time.pass(300);
  assert.ok(Math.abs(old.gain.value - 0.5) < 1e-6, "残り半分");
  time.pass(300);
  assert.ok(songs().includes(old));
  const last = Math.max(...notes("C4").map((s) => s.when)) - from;
  assert.ok(last > 0.55 && last < 0.7 + 1e-6, `消えるまで予約を続け、その後は予約しない: ${last}`);
  time.pass(150);
  assert.ok(!songs().includes(old), "消えたら片付ける");
  assert.equal(songs().length, 1);
  assert.ok(Math.abs(sound.status().fade - 1) < 1e-6);
});

test("処理が詰まったら、過ぎた時刻の音は鳴らさず、曲の今の位置から続ける", (t) => {
  const { ctx, time, sound } = setup(t);
  sound.playMusic(A);
  time.pass(1000);
  const before = ctx.sources.length;
  ctx.currentTime += 0.6; // タイマーが動かないまま、音の時計だけが進む
  time.pass(1000);
  const later = ctx.sources.slice(before);
  assert.ok(later.length >= 7, "続きは鳴る");
  for (const s of later) {
    assert.ok(s.when >= s.calledAt - 1e-6, `過ぎた音: ${s.when} < ${s.calledAt}`);
    const step = (s.when - 0.05) / 0.125;
    assert.ok(Math.abs(step - Math.round(step)) < 1e-6, "刻みはずれない");
  }
  assert.equal(new Set(later.map((s) => s.when.toFixed(4))).size, later.length, "同じ時刻に重ねない");
});

test("切り替えと停止を重ねても、最後の曲だけが正しい音量で残り、無音にも二重にもならない", (t) => {
  const { ctx, time, sound, songs } = setup(t);
  const order = [A, B, C];
  sound.playMusic(A);
  time.pass(500);
  for (let i = 1; i <= 24; i++) {
    if (i % 4 === 0) sound.setPaused(true);
    if (i % 5 === 0) sound.stopMusic(i % 2 ? FADE : {});
    if (i % 7 === 0) sound.playMusic(B, { ...FADE, onEnd: () => sound.playMusic(A, FADE) });
    time.pass(i * 10 % 200);
    sound.playMusic(order[i % 3], FADE);
    time.pass(i % 3 * 150);
    if (i % 4 === 0) { time.pass(2000); sound.setPaused(false); }
  }
  const last = order[24 % 3];
  time.pass(1000);
  assert.equal(sound.status().song, last);
  assert.equal(songs().length, 1, "残るのは 1 曲");
  assert.ok(Math.abs(songs()[0].gain.value - 1) < 1e-6);
  const before = ctx.sources.length;
  time.pass(1000);
  const heard = ctx.sources.slice(before);
  assert.equal(heard.length, 8, "1 秒に 8 音（途切れず、重ならない）");
  assert.ok(heard.every((s) => s.frequency.value === noteFrequency("C4")));
  sound.playMusic(B, FADE);
  time.pass(100);
  sound.stopMusic();
  assert.equal(songs().length, 0, "すぐ止めたら、切り替え中の前の曲も止まる");
  time.pass(2000);
  assert.ok(ctx.sources.length > before);
});

test("duck と stopEffect: 効果音の間だけ BGM を下げ、曲を替えても戻る。名前の違う solo どうしは消し合わない", (t) => {
  const { ctx, time, sound } = setup(t);
  const tone = (/** @type {number} */ duration) => [{ wave: /** @type {const} */ ("sine"), freq: 440, duration, attack: 20, cutoff: 1000 }];
  sound.playMusic(A);
  sound.playEffect(tone(1000), 0, { solo: "long", duck: 0.5 });
  time.pass(500);
  sound.playEffect(tone(50), 0, { solo: true });
  sound.playMusic(B, FADE);
  assert.deepEqual([sound.status().duck, sound.status().volume], [0.5, 1]);
  time.pass(1000);
  assert.equal(sound.status().duck, 1);
  sound.playEffect(tone(3000), 0, { solo: "long", duck: 0.5 });
  time.pass(500);
  sound.stopEffect("other");
  assert.equal(sound.status().duck, 0.5);
  sound.stopEffect("long");
  time.pass(500);
  assert.equal(sound.status().duck, 1, "途中で止めたら、すぐ戻し始める");
  assert.ok(ctx.sources.length > 0);
});
