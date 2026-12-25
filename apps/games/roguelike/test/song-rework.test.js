// 1 階の 3 曲（地下の泉・根の鼓動・眠る遺跡）の手直し（GD 266・268 章）: ほかの曲を変えていないことと、3 曲の長さ。
import { test } from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { parseTrack } from "@kit/sound";
import { BOSS_SONGS, EVENT_SONGS, NORMAL_SONGS, TITLE_SONG } from "../src/data/music/index.js";
import { FINAL_BATTLE_SONG } from "../src/data/music/final-battle.js";
import { songMs } from "../src/ui/sound-cues.js";

const REWORKED = ["spring", "rootbeat", "ruins"];
/** 手直しする前の、3 曲以外の曲データの SHA-256（先頭 16 桁）。曲をわざと直したときだけ書き換える @type {Record<string, string>} */
const UNTOUCHED = {
  titleTheme: "d3839b15a0314371",
  finalBattle: "bc8c02f662a0abf0",
  corridor: "3303e0b38ec8aa95",
  draft: "de9e586213cf9926",
  crystal: "8e85f5068ece3b50",
  ember: "4395a20486a04d1f",
  grove: "1d567b0652e7a64d",
  tide: "c461e3b206e074b5",
  glimmer: "3df58055f98a185d",
  lantern: "38cad80dda58cef9",
  mirage: "bd1dbf96c02d4659",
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
  nushiAlarm: "87ce523140201017",
  nushiDuel: "9fa69540cbf8091d",
  gatekeeper: "1b3b2894cff786f9",
  nushiDuelRise: "7a70fc1cafbc82c2",
  ironLordRise: "7fdd72719af0f32b",
  galeSongRise: "ed6c4331b7b2cae2",
  wingSongRise: "569355ad4426b04f",
  sootDanceRise: "8478ed195eb982ed",
  abyssTideRise: "f61d0c85bfd72bfe",
  darkMeal: "566611c07b64a1d9",
};

test("手直しした 3 曲以外の曲データは、1 つも変わっていない", () => {
  const songs = { titleTheme: TITLE_SONG, finalBattle: FINAL_BATTLE_SONG, ...NORMAL_SONGS, ...BOSS_SONGS, ...EVENT_SONGS };
  const now = Object.fromEntries(Object.entries(songs).filter(([id]) => !REWORKED.includes(id))
    .map(([id, song]) => [id, createHash("sha256").update(JSON.stringify(song)).digest("hex").slice(0, 16)]));
  assert.deepEqual(now, UNTOUCHED);
});

test("手直しした 3 曲は、どのトラックも 16 ステップの小節が 16 個で、1 周 18〜50 秒", () => {
  for (const id of REWORKED) {
    const song = NORMAL_SONGS[id];
    const ms = songMs(song);
    assert.ok(ms >= 18000 && ms <= 50000, `${id} ${ms}`);
    for (const track of song.tracks) assert.deepEqual(track.notes.split("|").map((bar) => parseTrack(bar).length), Array(16).fill(16), id);
  }
});
