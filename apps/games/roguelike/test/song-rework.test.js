// 作り直した曲（1 階の 3 曲。GD 266・268 章 ／ 灼ける裂け目・大物の影・砂の蜃気楼。GD 270 章）: ほかの曲を変えていないことと、作り直した曲の拍子と長さ。1 階の 3 曲の今のデータは music-archive.test.js が照合する。
import { test } from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { parseTrack } from "@kit/sound";
import { BOSS_SONGS, EVENT_SONGS, NORMAL_SONGS, TITLE_SONG } from "../src/data/music/index.js";
import { FINAL_BATTLE_SONG } from "../src/data/music/final-battle.js";
import { songMs } from "../src/ui/sound-cues.js";
import { barSteps } from "./helpers.js";

/** 作り直した曲と小節の数 @type {Record<string, number>} */
const REWORKED = { spring: 16, rootbeat: 16, ruins: 16, ember: 28, nushiAlarm: 12, mirage: 28 };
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
  ironLordRise: "7fdd72719af0f32b",
  galeSongRise: "ed6c4331b7b2cae2",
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
