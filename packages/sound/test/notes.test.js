import { test } from "node:test";
import assert from "node:assert/strict";
import { noteFrequency, parseTrack, songLength, notesBetween, stepSeconds, isSoundSettings, effectiveVolume, shouldPause, watchPage, createSound, fadeLevel } from "../src/index.js";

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

test("pagehide から pageshow までは visibilityState が visible でも止める", () => {
  const doc = Object.assign(new EventTarget(), { visibilityState: "visible", hasFocus: () => true });
  const win = new EventTarget();
  const visibility = [];
  const stop = watchPage(({ visible }) => visibility.push(visible), { doc, win });
  win.dispatchEvent(new Event("pagehide"));
  win.dispatchEvent(new Event("focus"));
  win.dispatchEvent(new Event("pageshow"));
  stop();
  win.dispatchEvent(new Event("pagehide"));
  assert.deepEqual(visibility, [true, false, false, true]);
});

/** 呼ばれたことを記録するだけの AudioContext の代わり */
function fakeContext() {
  const calls = /** @type {string[]} */ ([]);
  const notes = [];
  const param = () => ({ value: 0, setValueAtTime(value) { this.value = value; }, setTargetAtTime() {}, linearRampToValueAtTime() {}, exponentialRampToValueAtTime() {} });
  const node = () => ({ connect() {}, disconnect() {}, gain: param(), frequency: param() });
  const ctx = {
    calls, notes, currentTime: 0, state: "running", destination: {}, sampleRate: 8000,
    createGain: () => node(),
    createOscillator: () => {
      calls.push("osc");
      return { ...node(), detune: param(), type: "", start() { notes.push(this.frequency.value); }, stop() {}, onended: null };
    },
    createStereoPanner: () => ({ ...node(), pan: param() }),
    createBiquadFilter: () => node(),
    createBuffer: () => ({ getChannelData: () => new Float32Array(8) }),
    createBufferSource: () => { calls.push("noise"); return { ...node(), buffer: null, loop: false, start() {}, stop() {}, onended: null }; },
    suspend: () => { calls.push("suspend"); ctx.state = "suspended"; return Promise.resolve(); },
    resume: () => { calls.push("resume"); ctx.state = "running"; return Promise.resolve(); },
    close: () => { calls.push("close"); ctx.state = "closed"; return Promise.resolve(); },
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

test("ページ復帰時の再開を拒まれても、次の操作で中断状態から戻る", () => {
  const ctx = fakeContext();
  const sound = createSound({ createContext: () => ctx });
  sound.unlock();
  sound.setPaused(true);
  const resume = ctx.resume;
  ctx.resume = () => {
    ctx.state = "interrupted";
    return Promise.reject(new Error("操作が必要"));
  };
  sound.setPaused(false);
  assert.equal(ctx.state, "interrupted");
  ctx.resume = resume;
  sound.unlock();
  assert.equal(ctx.state, "running");
  assert.deepEqual(ctx.calls, ["suspend", "resume"]);
});

test("ブラウザに音声を止められた場合は、ページの停止設定が変わらなくても再開する", () => {
  const ctx = fakeContext();
  const sound = createSound({ createContext: () => ctx });
  sound.unlock();
  ctx.state = "interrupted";
  sound.setPaused(false);
  sound.setPaused(false);
  assert.equal(ctx.state, "running");
  assert.deepEqual(ctx.calls, ["resume"]);
});

test("再開が完了しない AudioContext を、次の操作で曲の位置と設定を保って作り直す", (t) => {
  const original = fakeContext();
  const replacement = fakeContext();
  const contexts = [original, replacement];
  const sound = createSound({ createContext: () => contexts.shift() });
  t.after(() => sound.stopMusic());
  assert.equal(sound.unlock(), true);
  sound.playMusic({ bpm: 120, tracks: [{ wave: "sine", notes: "C4 D4 E4 F4" }] });
  original.currentTime = 0.24;
  original.resume = () => new Promise(() => {});
  sound.setPaused(true);
  assert.equal(sound.unlock({ recreate: true }), false, "裏にいる間は作り直さない");
  sound.setPaused(false);
  original.state = "running"; // 状態だけ running になり、音声の時計は止まったままの Safari を再現

  sound.setSettings({ bgm: { volume: 0.4, muted: false }, se: { volume: 1, muted: true } });
  assert.equal(sound.unlock({ recreate: true }), true);
  assert.equal(original.state, "closed");
  assert.equal(sound.unlock(), false, "同じ操作の click で作り直さない");
  assert.deepEqual(replacement.notes, [noteFrequency("E4"), noteFrequency("F4")]);
  const tones = [{ wave: "square", freq: 880, duration: 50 }];
  sound.playEffect(tones);
  assert.equal(replacement.notes.length, 2, "作り直しても効果音のミュートを引き継ぐ");
  sound.setSettings({ bgm: { volume: 0.4, muted: false }, se: { volume: 1, muted: false } });
  sound.playEffect(tones);
  assert.equal(replacement.notes.at(-1), 880);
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
