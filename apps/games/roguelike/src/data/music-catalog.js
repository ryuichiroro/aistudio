// 開発用の試聴・計測で表示する名前と出番。曲と出番はゲームの定義から引く。
import { parseTrack, songLength, stepSeconds } from "@kit/sound";
import { BOSS_SONGS, EVENT_SONGS, NORMAL_SONGS, TITLE_SONG } from "./music/index.js";
import { VOICES } from "./music/arrange.js";
import { SONG_NAMES } from "./music/names.js";
import { FINAL_BATTLE_SONG } from "./music/final-battle.js";
import { OLD_SONGS } from "./music-archive/index.js";
import { BOSSES } from "./bosses.js";
import { MIDBOSS_MUSIC } from "./midbosses.js";
import { NUSHI_DUEL, NUSHI_SONG } from "./nushi.js";
import { speciesById } from "./monsters.js";
import { THEMES, floorSong } from "./themes/index.js";

/** @typedef {import("@kit/sound").Song} Song */
/** @typedef {import("@kit/sound").TrackSpec} TrackSpec */

/** 楽器の形を曲の中に持ち、形からは役割が分からない曲の、トラックごとの役割 @type {Readonly<Record<string, readonly string[]>>} */
const PART_ROLES = Object.freeze({
  starwheel: ["主旋律", "対旋律・持続音", "対旋律・持続音", "分散和音・伴奏", "低音", "太鼓"],
  ironclock: ["主旋律", "低音", "刻み・伴奏", "分散和音・伴奏", "刻み・伴奏", "太鼓", "金物"],
  ember: ["主旋律", "太鼓", "太鼓", "金物", "分散和音・伴奏", "分散和音・伴奏", "低音", "対旋律・持続音"],
  nushiAlarm: ["主旋律", "太鼓", "太鼓", "低音", "対旋律・持続音", "分散和音・伴奏"],
  mirage: ["主旋律", "対旋律・持続音", "太鼓", "手拍子", "手拍子", "金物", "分散和音・伴奏", "低音"],
  ironLordRise: ["主旋律", "金属の打撃", "太鼓", "金物", "低音", "低音", "対旋律・持続音", "刻み・伴奏"],
  galeSongRise: ["主旋律", "分散和音・伴奏", "刻み・伴奏", "低音", "雷", "太鼓", "金物", "対旋律・持続音"],
});

const VOICE_SHAPES = Object.entries(VOICES);
const WAVE_NAMES = { square: "矩形波", triangle: "三角波", sawtooth: "鋸歯状波", sine: "正弦波", noise: "ノイズ", drum: "合成打楽器" };

/** @param {TrackSpec} spec @param {number} index @param {string} id @param {string} [known] 分かっている役割（なければ楽器の形から決める） */
function describePart(spec, index, id, known) {
  const { notes, volume, ...parameters } = spec;
  const props = Object.entries(parameters);
  const voice = VOICE_SHAPES.find(([, shape]) => Object.keys(shape).length === props.length &&
    props.every(([key, value]) => value === shape[/** @type {keyof typeof shape} */ (key)]))?.[0];
  const role = known ?? (index === 0 ? "主旋律"
    : spec.wave === "drum" ? (/(?:^|\s)[kst](?=[:\s]|$)/.test(notes) ? "太鼓" : "金物")
    : voice === "bass" || voice === "drive" || (id === "frost" && index === 2) ? "低音"
    : voice === "strings" || id === "darkMeal" ? "対旋律・持続音"
    : voice === "harp" || voice === "bell" ? "分散和音・伴奏"
    : voice === "pluck" ? "刻み・伴奏" : "旋律の重ね");
  return { role, wave: WAVE_NAMES[spec.wave], voice, volume };
}

const normalScenes = new Map(THEMES.flatMap((theme) => [theme.song, ...(theme.songs ?? [])].map((id) => {
  const floors = [];
  for (let floor = theme.floors[0]; floor <= theme.floors[1]; floor++) {
    if (floorSong(theme, floor) === id) floors.push(`${floor}F`);
  }
  return [id, `${theme.name}（${floors.join("・")}）`];
})));
const bossScenes = new Map(BOSSES.map((boss) => [boss.song, speciesById(boss.species).name]));
bossScenes.set(MIDBOSS_MUSIC.song, "中ボスに気づかれ、その部屋にいる間");
bossScenes.set(NUSHI_SONG, "ぬしの個体が同じ階にいる間（同じ部屋にいる間を除く）");
bossScenes.set(NUSHI_DUEL.nushi, "ふつうのぬしと同じ部屋にいる間");
bossScenes.set(NUSHI_DUEL.lord, "ぬし専用モンスターと同じ部屋にいる間");
const eventScenes = new Map([["darkMeal", "仲間を食べた後（ゲームでは1周）"]]);

/** 1 周の秒数 @param {Song} song */
const songSeconds = (song) => songLength(song.tracks.map((track) => parseTrack(track.notes))) * stepSeconds(song.bpm, song.stepsPerBeat);
/** @param {number} no */
const numberLabel = (no) => `No.${String(no).padStart(2, "0")}`;

/** @param {Record<string, Song>} songs @param {Map<string, string>} scenes @param {string} group */
function catalog(songs, scenes, group) {
  return Object.entries(songs).map(([id, song]) => {
    if (!SONG_NAMES[id]) throw new Error(`music-catalog: 番号がありません ${id}`);
    const { no, title } = SONG_NAMES[id];
    return { id, no, label: numberLabel(no), title, group, scene: scenes.get(id) ?? "使用箇所なし", seconds: songSeconds(song),
      song, parts: song.tracks.map((track, index) => describePart(track, index, id, PART_ROLES[id]?.[index])) };
  });
}

/** 今の曲の一覧（試聴ページの並び順） */
export const MUSIC_CATALOG = [
  ...catalog({ titleTheme: TITLE_SONG }, new Map([["titleTheme", "タイトル画面"]]), "タイトル"),
  ...catalog(NORMAL_SONGS, normalScenes, "景色"),
  ...catalog(BOSS_SONGS, bossScenes, "戦闘"),
  ...catalog(EVENT_SONGS, eventScenes, "イベント"),
  ...catalog({ finalBattle: FINAL_BATTLE_SONG }, new Map([["finalBattle", "将来のラスボス戦用"]]), "試作"),
];

/** 昔の版の一覧（番号順、同じ番号の中は古い順）。番号と名前は今の曲（of）のものを使う。計測と WAV の書き出しには入れない */
export const OLD_MUSIC_CATALOG = Object.entries(OLD_SONGS).map(([id, { of, old, made, why, roles, song }]) => {
  const { no, title } = SONG_NAMES[of];
  return { id, of, old, no, label: `${numberLabel(no)} 旧${old}`, title, scene: `${made} に作った版。変えた理由: ${why}`, seconds: songSeconds(song),
    song, parts: song.tracks.map((track, index) => describePart(track, index, id, roles[index])) };
}).sort((a, b) => a.no - b.no || a.old - b.old);
