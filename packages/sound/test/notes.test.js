import { test } from "node:test";
import assert from "node:assert/strict";
import { noteFrequency, parseTrack, songLength, notesBetween, stepSeconds, isSoundSettings, effectiveVolume, shouldPause, createSound, fadeLevel } from "../src/index.js";

const near = (/** @type {number} */ a, /** @type {number} */ b) => assert.ok(Math.abs(a - b) < 0.01, `${a} ≈ ${b}`);

test("音名の周波数: A4 = 440、オクターブで 2 倍、# と b", () => {
  near(noteFrequency("A4"), 440);
  near(noteFrequency("A5"), 880);
  near(noteFrequency("C4"), 261.63);
  near(noteFrequency("C#4"), noteFrequency("Db4"));
  near(noteFrequency("B3") * 2 ** (1 / 12), noteFrequency("C4"));
  assert.throws(() => noteFrequency("H4"));
});

test("トラックの解釈: 長さ・休符・ノイズ・小節の区切り", () => {
  const t = parseTrack(" C4:2 r E4 | x:3  G4 ");
  assert.equal(t.length, 8);
  assert.deepEqual(t.notes.map((n) => [n.step, n.length]), [[0, 2], [3, 1], [4, 3], [7, 1]]);
  assert.equal(t.notes[2].freq, 0);
  near(t.notes[1].freq, noteFrequency("E4"));
  assert.throws(() => parseTrack("C4:0"));
  assert.throws(() => parseTrack("C4:x"));
});

test("ループ: 曲の長さは最長のトラック、短いトラックは曲の中で繰り返し、曲は頭に戻る", () => {
  const melody = parseTrack("C5:2 D5:2 E5:4");
  const bass = parseTrack("C3:2 G2:1");
  const loop = songLength([melody, bass]);
  assert.equal(loop, 8);
  assert.deepEqual(notesBetween(bass, loop, 0, 8).map((n) => n.step), [0, 2, 3, 5, 6]);
  assert.deepEqual(notesBetween(melody, loop, 6, 13).map((n) => n.step), [8, 10, 12]);
  assert.deepEqual(notesBetween(melody, loop, 16, 17).map((n) => n.step), [16]);
  assert.deepEqual(notesBetween(melody, loop, 5, 5), []);
});

test("ステップの秒数", () => {
  near(stepSeconds(120), 0.125);
  near(stepSeconds(60, 2), 0.5);
});

test("設定の検査と実際の音量", () => {
  assert.ok(isSoundSettings({ bgm: { volume: 0.5, muted: false }, se: { volume: 1, muted: true } }));
  for (const bad of [null, 1, {}, { bgm: { volume: 2, muted: false }, se: { volume: 1, muted: false } }, { bgm: { volume: 0.5 }, se: { volume: 1, muted: false } }]) {
    assert.equal(isSoundSettings(bad), false);
  }
  assert.equal(effectiveVolume({ volume: 0.4, muted: true }), 0);
  assert.equal(effectiveVolume({ volume: 0.4, muted: false }), 0.4);
});

test("止めるかの判断: 見えていなければ止める。フォーカスが外れたら pauseOnBlur のときだけ止める", () => {
  for (const visible of [true, false]) {
    for (const focused of [true, false]) {
      for (const pauseOnBlur of [true, false]) {
        const want = !visible || (pauseOnBlur && !focused);
        assert.equal(shouldPause({ visible, focused, pauseOnBlur }), want, JSON.stringify({ visible, focused, pauseOnBlur }));
      }
    }
  }
  assert.ok(isSoundSettings({ bgm: { volume: 1, muted: false }, se: { volume: 1, muted: false }, pauseOnBlur: false }));
  assert.equal(isSoundSettings({ bgm: { volume: 1, muted: false }, se: { volume: 1, muted: false }, pauseOnBlur: "no" }), false);
});

/** 呼ばれたことを記録するだけの AudioContext の代わり */
function fakeContext() {
  const calls = /** @type {string[]} */ ([]);
  const param = () => ({ setValueAtTime() {}, linearRampToValueAtTime() {}, exponentialRampToValueAtTime() {} });
  const node = () => ({ connect() {}, gain: param(), frequency: param() });
  const ctx = {
    calls, currentTime: 0, state: "running", destination: {}, sampleRate: 8000,
    createGain: () => node(),
    createOscillator: () => { calls.push("osc"); return { ...node(), type: "", start() {}, stop() {}, onended: null }; },
    createBiquadFilter: () => node(),
    createBuffer: () => ({ getChannelData: () => new Float32Array(8) }),
    createBufferSource: () => { calls.push("noise"); return { ...node(), buffer: null, loop: false, start() {}, stop() {}, onended: null }; },
    suspend: () => { calls.push("suspend"); ctx.state = "suspended"; return Promise.resolve(); },
    resume: () => { calls.push("resume"); ctx.state = "running"; return Promise.resolve(); },
  };
  return ctx;
}

test("一時停止: AudioContext を止めて再開する。止めている間の効果音は鳴らさない", () => {
  const ctx = fakeContext();
  const sound = createSound({ createContext: () => /** @type {any} */ (ctx) });
  sound.unlock();
  sound.setPaused(true);
  assert.equal(sound.paused(), true);
  sound.playEffect([{ wave: "square", freq: 440, duration: 50 }]);
  assert.ok(!ctx.calls.includes("osc"), "止めている間の効果音は作らない");
  sound.setPaused(true);
  assert.deepEqual(ctx.calls.filter((c) => c === "suspend"), ["suspend"], "同じ状態なら何もしない");
  sound.setPaused(false);
  assert.ok(ctx.calls.includes("resume"));
  sound.playEffect([{ wave: "square", freq: 440, duration: 50 }]);
  assert.ok(ctx.calls.includes("osc"), "再開したら鳴る");
});

test("unlock より前に止めた場合は、unlock しても止まったまま", () => {
  const ctx = fakeContext();
  const sound = createSound({ createContext: () => /** @type {any} */ (ctx) });
  sound.setPaused(true);
  sound.unlock();
  assert.equal(ctx.state, "suspended");
  sound.unlock();
  assert.ok(!ctx.calls.includes("resume"), "止めている間は unlock で再開しない");
});

test("fadeLevel: 直線で 0 → 1（in）/ 1 → 0（out）。範囲外は端の値、fadeMs が 0 なら終わった値", () => {
  assert.equal(fadeLevel(0, 400, "in"), 0);
  assert.equal(fadeLevel(100, 400, "in"), 0.25);
  assert.equal(fadeLevel(400, 400, "in"), 1);
  assert.equal(fadeLevel(900, 400, "in"), 1);
  assert.equal(fadeLevel(100, 400, "out"), 0.75);
  assert.equal(fadeLevel(-50, 400, "out"), 1);
  assert.equal(fadeLevel(0, 0, "in"), 1);
  assert.equal(fadeLevel(0, 0, "out"), 0);
});

test("太鼓: k・s・t・h・o は太鼓の音符になり、長さと位置は音名と同じ", () => {
  const t = parseTrack("k:2 s h o:4 t");
  assert.deepEqual(t.notes.map((n) => [n.step, n.length, n.drum, n.freq]), [[0, 2, "k", 0], [2, 1, "s", 0], [3, 1, "h", 0], [4, 4, "o", 0], [8, 1, "t", 0]]);
  assert.equal(parseTrack("x C4").notes[0].drum, undefined);
});

test("playMusic: fadeMs だけなら重ねて切り替え、outMs を渡すと前の曲が消え終わってから次の曲を始める", (t) => {
  t.mock.timers.enable({ apis: ["setInterval", "setTimeout"] });
  /** @type {{ ramps: [number, number][], at: number[] }[]} 作った順の音量の記録 */
  const gains = [];
  /** @type {number[]} 音符の始まる時刻 */
  const starts = [];
  const param = (/** @type {{ ramps: [number, number][], at: number[] }} */ log) => ({ value: 1, cancelScheduledValues() {}, setTargetAtTime() {}, exponentialRampToValueAtTime() {}, setValueAtTime(/** @type {number} */ _, /** @type {number} */ at) { log.at.push(at); }, linearRampToValueAtTime(/** @type {number} */ v, /** @type {number} */ at) { log.ramps.push([v, at]); } });
  const make = () => {
    const log = { ramps: /** @type {[number, number][]} */ ([]), at: /** @type {number[]} */ ([]) };
    const quiet = () => param({ ramps: [], at: [] });
    return { log, node: { connect() {}, disconnect() {}, gain: param(log), frequency: quiet(), Q: quiet(), detune: quiet(), pan: quiet(), delayTime: quiet(), start(/** @type {number} */ at) { starts.push(at); }, stop() {}, onended: null } };
  };
  const ctx = new Proxy(/** @type {any} */ ({ currentTime: 10, state: "running", destination: {}, sampleRate: 8000, createBuffer: () => ({ getChannelData: () => new Float32Array(8) }) }), {
    get: (o, k) => k in o ? o[k] : String(k).startsWith("create") ? () => { const n = make(); if (k === "createGain") gains.push(n.log); return n.node; } : undefined,
  });
  const song = () => ({ bpm: 120, tracks: [{ wave: /** @type {const} */ ("square"), notes: "C4 D4 E4 F4" }] });
  const sound = createSound({ createContext: () => ctx });
  sound.unlock();
  /** 次の曲に替えて、前の曲と次の曲の音量・次の曲の最初の音の時刻を返す @param {{ fadeMs?: number, outMs?: number }} options */
  const swap = (options) => {
    let bus = gains.length;
    sound.playMusic(song());
    const old = gains[bus];
    bus = gains.length;
    starts.length = 0;
    sound.playMusic(song(), options);
    ctx.currentTime += 2;
    t.mock.timers.tick(2000);
    const result = { out: old.ramps.at(-1), in: gains[bus].ramps[0], first: Math.min(...starts) };
    sound.stopMusic();
    return result;
  };
  const cross = swap({ fadeMs: 700 });
  assert.deepEqual([cross.out, cross.in], [[0, 10.7], [1, 10.7]]);
  assert.ok(cross.first < 10.1, "すぐに始める");
  const now = ctx.currentTime;
  const apart = swap({ fadeMs: 300, outMs: 1000 });
  assert.deepEqual([apart.out, apart.in], [[0, now + 1], [1, now + 1.3]]);
  assert.ok(apart.first >= now + 1, "消え終わるまで始めない");
});
