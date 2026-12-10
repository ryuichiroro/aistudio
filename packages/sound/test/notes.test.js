import { test } from "node:test";
import assert from "node:assert/strict";
import { noteFrequency, parseTrack, songLength, notesBetween, stepSeconds, isSoundSettings, effectiveVolume } from "../src/index.js";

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
