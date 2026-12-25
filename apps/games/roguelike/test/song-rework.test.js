// 作り直した曲（1 階の 3 曲。GD 266・268 章 ／ 灼ける裂け目・大物の影・砂の蜃気楼。GD 270 章 ／ 進化した大ボスの 2 曲。GD 271 章）: ほかの曲を変えていないことと、作り直した曲の拍子と長さ。作り直した曲の今のデータは music-archive.test.js が照合する。
import { test } from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { parseTrack, stepSeconds } from "@kit/sound";
import { BOSS_SONGS, EVENT_SONGS, NORMAL_SONGS, TITLE_SONG } from "../src/data/music/index.js";
import { FINAL_BATTLE_SONG } from "../src/data/music/final-battle.js";
import { songMs } from "../src/ui/sound-cues.js";
import { barSteps } from "./helpers.js";

/** 作り直した曲と小節の数 @type {Record<string, number>} */
const REWORKED = { spring: 16, rootbeat: 16, ruins: 16, ember: 28, nushiAlarm: 12, mirage: 28, ironLordRise: 24, galeSongRise: 36 };
/** 作り直した曲以外の曲データの SHA-256（先頭 16 桁）。曲をわざと直したときだけ書き換える @type {Record<string, string>} */
const UNTOUCHED = {
  titleTheme: "d3839b15a0314371",
  finalBattle: "bc8c02f662a0abf0",
  corridor: "3303e0b38ec8aa95",
  draft: "de9e586213cf9926",
  crystal: "8e85f5068ece3b50",
  grove: "1d567b0652e7a64d",
  tide: "c461e3b206e074b5",
  glimmer: "3df58055f98a185d",
  lantern: "38cad80dda58cef9",
  marrow: "a7b09f8c2fc353ee",
  frost: "f4da7cfab608830b",
  jewelbox: "7801a5f50d76f8e1",
  goldvein: "f560d0b3414f50b7",
  palmshade: "1cf2f9cc54b1ac90",
  coralwave: "7abe5a7a6e7f2550",
  starwheel: "dd932e4b8987282d",
  ironclock: "542c55441856eaa2",
  ironLord: "70c86e7a59b0a7b5",
  deepPulse: "1d77275d28f088ad",
  galeSong: "62f5e244967fbfff",
  wingSong: "a399e2ea8b3ad8cf",
  sootDance: "2cb233a007ab94bd",
  abyssTide: "ded89e08d063c03a",
  nushiDuel: "9fa69540cbf8091d",
  gatekeeper: "1b3b2894cff786f9",
  nushiDuelRise: "7a70fc1cafbc82c2",
  wingSongRise: "569355ad4426b04f",
  sootDanceRise: "8478ed195eb982ed",
  abyssTideRise: "f61d0c85bfd72bfe",
  darkMeal: "566611c07b64a1d9",
};

test("作り直した曲以外の曲データは、1 つも変わっていない", () => {
  const songs = { titleTheme: TITLE_SONG, finalBattle: FINAL_BATTLE_SONG, ...NORMAL_SONGS, ...BOSS_SONGS, ...EVENT_SONGS };
  const now = Object.fromEntries(Object.entries(songs).filter(([id]) => !(id in REWORKED))
    .map(([id, song]) => [id, createHash("sha256").update(JSON.stringify(song)).digest("hex").slice(0, 16)]));
  assert.deepEqual(now, UNTOUCHED);
});

test("作り直した曲は、どのトラックも曲の拍子の小節が決めた数だけ並び、1 周 18〜50 秒", () => {
  for (const [id, bars] of Object.entries(REWORKED)) {
    const song = NORMAL_SONGS[id] ?? BOSS_SONGS[id];
    const ms = songMs(song);
    assert.ok(ms >= 18000 && ms <= 50000, `${id} ${ms}`);
    for (const track of song.tracks) assert.deepEqual(track.notes.split("|").map((bar) => parseTrack(bar).length), Array(bars).fill(barSteps(id)), id);
  }
});

/** 小節ごとの形（打つ所・長さ・最初の音からの半音の差）。速さや調が違うだけなら同じになる @param {import("@kit/sound").TrackSpec} track */
const shapes = (track) => track.notes.split("|").map((bar) => parseTrack(bar).notes).filter((notes) => notes.length > 0)
  .map((notes) => notes.map((n) => `${n.step}:${n.length}:${n.drum ?? Math.round(12 * Math.log2(n.freq / notes[0].freq))}`).join(" "));

test("進化した大ボスの 2 曲は、進化前の曲と旋律も伴奏も 1 小節も重ならず、2 曲どうしも拍子が違う", () => {
  for (const [before, after] of [["ironLord", "ironLordRise"], ["galeSong", "galeSongRise"]]) {
    const old = BOSS_SONGS[before].tracks;
    const now = BOSS_SONGS[after].tracks;
    const lead = new Set(shapes(old[0]));
    assert.deepEqual(shapes(now[0]).filter((s) => lead.has(s)), [], `${after} 旋律`);
    const backing = new Set(old.slice(1).flatMap(shapes));
    assert.deepEqual(now.slice(1).flatMap(shapes).filter((s) => backing.has(s)), [], `${after} 伴奏`);
  }
  assert.notEqual(barSteps("ironLordRise"), barSteps("galeSongRise"));
});

test("進化した大ボスの 2 曲の「間」は、どれも 1 秒より短い（曲が止まったと誤解されない）", () => {
  for (const id of ["ironLordRise", "galeSongRise"]) {
    const song = BOSS_SONGS[id];
    const tracks = song.tracks.map((t) => parseTrack(t.notes));
    const starts = [...new Set(tracks.flatMap((t) => t.notes.map((n) => n.step)))].sort((a, b) => a - b);
    const gaps = starts.map((at, i) => ((starts[i + 1] ?? tracks[0].length + starts[0]) - at) * stepSeconds(song.bpm));
    assert.ok(Math.max(...gaps) < 1, `${id} ${Math.max(...gaps)}`);
  }
});
