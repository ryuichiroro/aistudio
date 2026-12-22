import { test } from "node:test";
import assert from "node:assert/strict";
import { createSound, noteFrequency } from "../src/index.js";
import { fakeContext, fakeTime } from "./fake-context.js";

const song = (/** @type {string} */ notes) => ({ bpm: 120, tracks: [{ wave: "sine", notes }] });
/** 1 音 1 秒の 8 秒の曲 */
const SONG = song("C4:8 D4:8 E4:8 F4:8 G4:8 A4:8 B4:8 C5:8");
const GESTURE = { recreate: true };

/** @param {import("node:test").TestContext} t */
function setup(t) {
  /** @type {ReturnType<typeof fakeContext>[]} */
  const made = [];
  const time = fakeTime(t, made);
  const nav = { audioSession: { type: "auto" } };
  const sound = createSound({ nav, createContext: () => { const c = fakeContext(); made.push(c); return /** @type {any} */ (c); } });
  const count = (/** @type {string} */ name) => made.reduce((n, c) => n + c.calls.filter((x) => x === name).length, 0);
  return { made, time, sound, nav, count, taps(n = 3) { for (let i = 0; i < n; i++) { sound.unlock(); sound.unlock(GESTURE); sound.unlock(GESTURE); time.pass(300); } } };
}

for (const away of [100, 5000, 600000]) {
  test(`裏に ${away}ms いて戻り、正常に鳴っていれば、何度操作しても何もしない`, (t) => {
    const { made, time, sound, count, taps } = setup(t);
    sound.unlock(GESTURE);
    sound.playMusic(SONG);
    time.pass(2000);
    sound.setPaused(true);
    time.pass(away);
    sound.setPaused(false);
    const [resumes, suspends] = [count("resume"), count("suspend")];
    taps(15);
    assert.equal(made.length, 1);
    assert.equal(sound.status().recreated, 0);
    assert.deepEqual([count("resume"), count("suspend")], [resumes, suspends]);
    assert.equal(made[0].notes.filter((f) => f === noteFrequency("C4")).length, 1, "頭から流し直さない");
  });
}

for (const state of ["suspended", "interrupted"]) {
  test(`${state} は、画面に戻るか次の操作で再開する。拒まれても、終わらなくても、次の操作でまた試す`, async (t) => {
    const { made, time, sound, count } = setup(t);
    sound.unlock(GESTURE);
    sound.playMusic(SONG);
    time.pass(1000);
    const [ctx] = made;
    const resume = ctx.resume;
    ctx.state = state;
    sound.setPaused(false);
    assert.equal(ctx.state, "running", "画面に戻ったとき");
    ctx.state = state;
    sound.unlock();
    assert.equal(ctx.state, "running", "次の操作");
    let tries = 0;
    for (const result of [() => Promise.reject(new Error("拒否")), () => new Promise(() => {})]) {
      ctx.state = state;
      ctx.resume = () => { tries++; return /** @type {any} */ (result()); };
      sound.unlock(GESTURE);
      await Promise.resolve();
      sound.unlock(GESTURE);
      ctx.resume = resume;
      sound.unlock(GESTURE);
      assert.equal(ctx.state, "running");
      time.pass(2000);
    }
    assert.equal(tries, 4);
    assert.equal(count("close"), 0);
    assert.equal(made.length, 1);
  });

  test(`${state} のまま再開できないときは、操作で試したあとの次の操作で 1 回だけ作り直す`, (t) => {
    const { made, time, sound } = setup(t);
    sound.unlock(GESTURE);
    sound.playMusic(SONG);
    time.pass(1000);
    made[0].state = state;
    made[0].resume = () => new Promise(() => {});
    time.pass(5000);
    sound.unlock(GESTURE);
    assert.equal(made.length, 1, "まず再開を試す");
    time.pass(1600);
    sound.unlock();
    assert.equal(made.length, 1, "作り直してよい操作でなければ作り直さない");
    for (let i = 0; i < 5; i++) { sound.unlock(GESTURE); time.pass(600); }
    assert.equal(made.length, 2);
  });
}

for (const away of [false, true]) {
  test(`${away ? "裏から戻って" : "見えたまま"}時計が止まっていたら、次の操作で 1 回だけ作り直し、曲の位置と音量を引き継ぐ`, (t) => {
    const { made, time, sound } = setup(t);
    sound.setSettings({ bgm: { volume: 0.4, muted: false }, se: { volume: 1, muted: false } });
    sound.unlock(GESTURE);
    sound.playMusic(SONG);
    time.pass(2500);
    if (away) { sound.setPaused(true); time.pass(5000); }
    made[0].frozen = true;
    if (away) sound.setPaused(false);
    time.pass(1600);
    assert.equal(made.length, 1, "操作までは作り直さない");
    for (let i = 0; i < 10; i++) { sound.unlock(); sound.unlock(GESTURE); time.pass(300); }
    assert.equal(made.length, 2);
    assert.equal(sound.status().recreated, 1);
    assert.equal(made[0].state, "closed");
    assert.ok(made[0].sources.every((s) => s.stopped), "前の曲は止める（二重に鳴らない）");
    assert.equal(made[1].notes[0], noteFrequency("F4"), "2.5 秒の次の音から続ける");
    assert.equal(sound.status().volume, 0.4);
    assert.equal(sound.status().fade, 1);
  });
}

test("時計が止まっていても、一時停止中や裏にいる間は作り直さない。裏にいた間は数えない", (t) => {
  const { made, time, sound } = setup(t);
  sound.unlock(GESTURE);
  sound.playMusic(SONG);
  made[0].frozen = true;
  time.pass(600);
  sound.setPaused(true);
  for (let i = 0; i < 10; i++) { time.pass(500); sound.unlock(GESTURE); }
  sound.setPaused(false);
  sound.unlock(GESTURE);
  assert.equal(made.length, 1, "戻った直後も、測り直すまで作り直さない");
});

test("止まった時計がひとりでに動き出したら、作り直さない", (t) => {
  const { made, time, sound, taps } = setup(t);
  sound.unlock(GESTURE);
  made[0].frozen = true;
  time.pass(1600);
  made[0].frozen = false;
  time.pass(50);
  taps(5);
  assert.equal(made.length, 1);
});

test("探索→ボス→探索をフェード中に切り替えると、鳴っている曲は最後の 1 曲だけで、音量は戻る（裏にいる間の切り替えも同じ）", (t) => {
  const { made, time, sound } = setup(t);
  const field = song("C4:2 E4:2"), boss = song("C2:2 E2:2");
  const heard = () => new Set(made[0].notes.splice(0));
  sound.unlock(GESTURE);
  sound.playMusic(field);
  time.pass(1000);
  for (let i = 0; i < 6; i++) {
    sound.playMusic(boss, { fadeMs: 700 });
    time.pass(150);
    if (i === 3) { sound.setPaused(true); time.pass(3000); }
    sound.playMusic(field, { fadeMs: 700 });
    if (i === 3) { time.pass(3000); sound.setPaused(false); }
    time.pass(150);
  }
  time.pass(2000);
  heard();
  const old = made[0].sources.length;
  time.pass(2000);
  assert.equal(sound.status().song, field);
  assert.ok(Math.abs(sound.status().fade - 1) < 1e-9);
  assert.deepEqual(heard(), new Set([noteFrequency("C4"), noteFrequency("E4")]));
  assert.ok(made[0].sources.length > old, "鳴り続ける");
  assert.equal(made.length, 1);
});

test("audioSession: 音が出る設定なら playback（AudioContext より先に決める）、両方出なければ ambient。無い環境でも動く", (t) => {
  const { sound, nav } = setup(t);
  /** @type {(bgm: object, se: object) => void} */
  const set = (bgm, se) => sound.setSettings({ bgm: { volume: 0.5, muted: false, ...bgm }, se: { volume: 0.5, muted: false, ...se } });
  const expect = (/** @type {string} */ type) => assert.equal(sound.status().session, type);
  set({}, {}); expect("playback");
  set({ muted: true }, {}); expect("playback");
  set({ muted: true }, { volume: 0 }); expect("ambient");
  set({}, { muted: true }); expect("playback");
  nav.audioSession.type = "auto";
  let before = "";
  const other = createSound({ nav, createContext: () => { before = nav.audioSession.type; return /** @type {any} */ (fakeContext()); } });
  other.unlock();
  assert.equal(before, "playback");
  other.setPaused(true);
  const none = createSound({ nav: {}, createContext: () => /** @type {any} */ (fakeContext()) });
  none.setSettings({ bgm: { volume: 0, muted: false }, se: { volume: 1, muted: false } });
  assert.ok(none.unlock());
  assert.equal(none.status().session, null);
});
