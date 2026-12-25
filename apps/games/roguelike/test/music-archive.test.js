// 曲の番号と昔の版（試聴ページ用。docs/MUSIC.md）: 番号と id の組、昔の版が当時の曲のままか、ゲーム本体が読み込まないこと。
import { test } from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { parseTrack } from "@kit/sound";
import { MUSIC_CATALOG, OLD_MUSIC_CATALOG } from "../src/data/music-catalog.js";
import { BOSS_SONGS, NORMAL_SONGS } from "../src/data/music/index.js";

const sha = (/** @type {unknown} */ v) => createHash("sha256").update(JSON.stringify(v)).digest("hex").slice(0, 16);

/** 番号と id の組。新しい曲は最後に足す。今ある行は変えない・消さない @type {Record<number, string>} */
const NUMBERS = {
  1: "titleTheme",
  2: "corridor",
  3: "spring",
  4: "draft",
  5: "ruins",
  6: "crystal",
  7: "ember",
  8: "grove",
  9: "tide",
  10: "glimmer",
  11: "rootbeat",
  12: "lantern",
  13: "mirage",
  14: "marrow",
  15: "frost",
  16: "jewelbox",
  17: "goldvein",
  18: "palmshade",
  19: "coralwave",
  20: "starwheel",
  21: "ironclock",
  22: "ironLord",
  23: "deepPulse",
  24: "galeSong",
  25: "wingSong",
  26: "sootDance",
  27: "abyssTide",
  28: "nushiAlarm",
  29: "nushiDuel",
  30: "gatekeeper",
  31: "nushiDuelRise",
  32: "ironLordRise",
  33: "galeSongRise",
  34: "wingSongRise",
  35: "sootDanceRise",
  36: "abyssTideRise",
  37: "darkMeal",
  38: "finalBattle",
};
/** BGM2・RUINS2・BGM3・BGM4 で書き直した 8 曲の今のデータ（ほかの曲は song-rework.test.js） @type {Record<string, string>} */
const REWORKED = { spring: "12bcb7b1c5c2a08e", rootbeat: "c1686b4aea722d80", ruins: "9e7672a6b30d186a",
  ember: "9783a82d31c9f766", nushiAlarm: "6652b902da547cb9", mirage: "1f72066e7eaab2a1",
  ironLordRise: "3d26a65470e67852", galeSongRise: "795122b316c5073d" };
/** Git の履歴（Old1 は 9f4288a、Old2 は 92f6fab、ruinsOld3 は 8aef727 の 1 つ前、BGM3 の 3 曲は f9c5857、BGM4 の 2 曲は a7fdb0d）から取り出した曲データの SHA-256（先頭 16 桁） @type {Record<string, string>} */
const OLD = {
  corridorOld1: "cb5bcd2eebb729ba",
  springOld1: "aafec4301bc549dd",
  draftOld1: "8c45e69c70e929d8",
  ruinsOld1: "d72b36c70a3f962f",
  crystalOld1: "6e865fdc79bd8370",
  emberOld1: "8d8d555011d0fe49",
  groveOld1: "5e978de58b1bd407",
  tideOld1: "0de9ce624002f789",
  glimmerOld1: "5f9705acf3caabc6",
  rootbeatOld1: "67497bf2c8154576",
  lanternOld1: "addf1cfcb7ba97b2",
  mirageOld1: "054e7619a655b0d5",
  marrowOld1: "060f9bcebb187e57",
  frostOld1: "bf0348f14fb1a10d",
  ironLordOld1: "c11ba88a9a816b58",
  deepPulseOld1: "e9741a475b79e008",
  galeSongOld1: "3a9475456cef5ef0",
  wingSongOld1: "20cc77c162f2ac10",
  sootDanceOld1: "531c081a0a327819",
  abyssTideOld1: "83f0bdb98de25202",
  nushiAlarmOld1: "241ea67d45929c45",
  gatekeeperOld1: "bdb3e5d063173541",
  ironLordRiseOld1: "bb00f0b701dc80bc",
  galeSongRiseOld1: "68e6f8ccaf84bb2c",
  wingSongRiseOld1: "e7617f7b65a4eac0",
  sootDanceRiseOld1: "7bca69c845899594",
  abyssTideRiseOld1: "75cc19dd1cabdcfd",
  darkMealOld1: "e0568e658d601516",
  springOld2: "0ae237a81c08907e",
  rootbeatOld2: "78dceecf4cdbe9f0",
  ruinsOld2: "7c78f32277e01619",
  ruinsOld3: "9e37579ffcb64490",
  emberOld2: "4395a20486a04d1f",
  nushiAlarmOld2: "87ce523140201017",
  mirageOld2: "bd1dbf96c02d4659",
  ironLordRiseOld2: "7fdd72719af0f32b",
  galeSongRiseOld2: "ed6c4331b7b2cae2",
};

test("全曲に番号があり、番号と id の組は決めたときのまま", () => {
  assert.equal(new Set(MUSIC_CATALOG.map((e) => e.no)).size, MUSIC_CATALOG.length);
  assert.deepEqual(Object.fromEntries(MUSIC_CATALOG.map((e) => [e.no, e.id])), NUMBERS);
});

test("書き直した曲の今のデータは変わっていない", () => {
  assert.deepEqual(Object.fromEntries(Object.keys(REWORKED).map((id) => [id, sha(NORMAL_SONGS[id] ?? BOSS_SONGS[id])])), REWORKED);
});

test("昔の版は、履歴から取り出した当時の曲と一致し、どのトラックも解釈できる", () => {
  assert.deepEqual(Object.fromEntries(OLD_MUSIC_CATALOG.map((e) => [e.id, sha(e.song)]).sort()), Object.fromEntries(Object.entries(OLD).sort()));
  for (const e of OLD_MUSIC_CATALOG) {
    for (const t of e.song.tracks) assert.ok(parseTrack(t.notes).notes.length > 0, e.id);
    assert.ok(e.seconds > 0, e.id);
    assert.ok(e.parts.every((p) => p.role), e.id);
  }
});

test("昔の版は id が今の曲と重ならず、同じ番号の中で古い順に旧1 から並ぶ", () => {
  const ids = new Map(MUSIC_CATALOG.map((e) => [e.id, e.no]));
  /** @type {Map<string, string[]>} */
  const made = new Map();
  for (const e of OLD_MUSIC_CATALOG) {
    assert.ok(!ids.has(e.id), e.id);
    assert.equal(e.no, ids.get(e.of), e.id);
    const dates = made.get(e.of) ?? [];
    assert.equal(e.old, dates.length + 1, e.id);
    dates.push(e.scene.slice(0, 10));
    assert.deepEqual(dates, [...dates].sort(), e.id);
    made.set(e.of, dates);
  }
});

test("昔の版は今の型や楽器を参照せず、ゲーム本体（main.js）から読み込まれない", () => {
  /** @param {URL} entry */
  const reach = (entry) => {
    const seen = new Set([entry.href]);
    for (const href of seen) {
      for (const [, path] of readFileSync(new URL(href), "utf8").matchAll(/(?:\bfrom|\bimport)\s*\(?\s*["'](\.{1,2}\/[^"']+\.js)["']/g)) seen.add(new URL(path, href).href);
    }
    return [...seen];
  };
  const archive = new URL("../src/data/music-archive/index.js", import.meta.url);
  assert.ok(reach(archive).every((href) => href.includes("/music-archive/")));
  const game = reach(new URL("../src/main.js", import.meta.url));
  assert.ok(game.some((href) => href.endsWith("/data/music/normal.js")));
  assert.deepEqual(game.filter((href) => /music-archive|music-catalog/.test(href)), []);
});

test("楽器の形を曲の中に持つ曲の低音と伴奏は、役割の名前で出る", () => {
  for (const id of ["starwheel", "ironclock", "ember", "nushiAlarm", "mirage", "ironLordRise", "galeSongRise"]) {
    const roles = MUSIC_CATALOG.find((e) => e.id === id)?.parts.map((p) => p.role) ?? [];
    assert.ok(roles.includes("低音") && !roles.includes("旋律の重ね"), `${id} ${roles}`);
  }
});
