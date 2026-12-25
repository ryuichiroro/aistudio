// 開発用の試聴・計測で表示する名前と出番。曲と出番はゲームの定義から引く。
import { parseTrack, songLength, stepSeconds } from "@kit/sound";
import { BOSS_SONGS, EVENT_SONGS, NORMAL_SONGS, TITLE_SONG } from "./music/index.js";
import { VOICES } from "./music/arrange.js";
import { FINAL_BATTLE_SONG } from "./music/final-battle.js";
import { BOSSES } from "./bosses.js";
import { MIDBOSS_MUSIC } from "./midbosses.js";
import { NUSHI_DUEL, NUSHI_SONG } from "./nushi.js";
import { speciesById } from "./monsters.js";
import { THEMES, floorSong } from "./themes/index.js";

/** @typedef {import("@kit/sound").Song} Song */
/** @typedef {import("@kit/sound").TrackSpec} TrackSpec */

/** @type {Record<string, string>} 曲データのコメントにある曲名。進化曲には元の曲名を使う。 */
const TITLES = {
  titleTheme: "タイトルBGM", finalBattle: "ラスボス戦アレンジ",
  corridor: "石の回廊", spring: "地下の泉", draft: "風の抜け道", ruins: "眠る遺跡", crystal: "水晶のきらめき",
  ember: "灼ける裂け目", grove: "木漏れ日の小径", tide: "満ち引きの間", glimmer: "きらめく鉱脈",
  rootbeat: "根の鼓動", lantern: "茸のともしび", mirage: "砂の蜃気楼", marrow: "骨鳴り", frost: "霜の子守歌",
  jewelbox: "宝石箱の階段", goldvein: "黄金の鉱脈", palmshade: "ヤシの木かげ", coralwave: "珊瑚のさざ波",
  starwheel: "天球の巡り", ironclock: "鋼の歯車",
  ironLord: "鉄の主", deepPulse: "最下層の鼓動", galeSong: "吹きすさぶ羽", wingSong: "羽ばたく主",
  sootDance: "煤の舞", abyssTide: "満ちる潮", nushiAlarm: "大物の影", nushiDuel: "牙の間合い", gatekeeper: "門番の足音", darkMeal: "口の中の闇",
};

const VOICE_SHAPES = Object.entries(VOICES);
const WAVE_NAMES = { square: "矩形波", triangle: "三角波", sawtooth: "鋸歯状波", sine: "正弦波", noise: "ノイズ", drum: "合成打楽器" };

/** @param {TrackSpec} spec @param {number} index @param {string} id */
function describePart(spec, index, id) {
  const { notes, volume, ...parameters } = spec;
  const props = Object.entries(parameters);
  const voice = VOICE_SHAPES.find(([, shape]) => Object.keys(shape).length === props.length &&
    props.every(([key, value]) => value === shape[/** @type {keyof typeof shape} */ (key)]))?.[0];
  const role = index === 0 ? "主旋律"
    : spec.wave === "drum" ? (/(?:^|\s)[kst](?=[:\s]|$)/.test(notes) ? "太鼓" : "金物")
    : voice === "bass" || voice === "drive" || (id === "frost" && index === 2) ? "低音"
    : voice === "strings" || id === "darkMeal" ? "対旋律・持続音"
    : voice === "harp" || voice === "bell" ? "分散和音・伴奏"
    : voice === "pluck" ? "刻み・伴奏" : "旋律の重ね";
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

/** @param {Record<string, Song>} songs @param {Map<string, string>} scenes @param {string} group */
function catalog(songs, scenes, group) {
  return Object.entries(songs).map(([id, song]) => {
    const base = id.replace(/Rise$/, "");
    const title = TITLES[base] ?? id;
    const seconds = songLength(song.tracks.map((track) => parseTrack(track.notes))) * stepSeconds(song.bpm, song.stepsPerBeat);
    return { id, title: base === id ? title : `${title}（${id === NUSHI_DUEL.lord ? "ぬし専用" : "進化"}）`, group, scene: scenes.get(id) ?? "使用箇所なし", seconds,
      song, parts: song.tracks.map((track, index) => describePart(track, index, id)) };
  });
}

export const MUSIC_CATALOG = [
  ...catalog({ titleTheme: TITLE_SONG }, new Map([["titleTheme", "タイトル画面"]]), "タイトル"),
  ...catalog(NORMAL_SONGS, normalScenes, "景色"),
  ...catalog(BOSS_SONGS, bossScenes, "戦闘"),
  ...catalog(EVENT_SONGS, eventScenes, "イベント"),
  ...catalog({ finalBattle: FINAL_BATTLE_SONG }, new Map([["finalBattle", "将来のラスボス戦用"]]), "試作"),
];
