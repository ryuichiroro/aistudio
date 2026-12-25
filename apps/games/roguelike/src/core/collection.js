// 図鑑のマップと BGM（GD 269 章）: 集めた id の記録と、景色・曲の定義から作る一覧。純粋（保存は input/collection.js）。
import { BOSS_CHOICES, BOSSES, formsOf } from "../data/bosses.js";
import { CASTLE_ONLY, EVENT_SCENES, MAP_DESC, SCENE_TEXT } from "../data/collection.js";
import { MIDBOSS_MUSIC } from "../data/midbosses.js";
import { speciesById } from "../data/monsters.js";
import { EVENT_SONGS } from "../data/music/index.js";
import { SONG_NAMES } from "../data/music/names.js";
import { NUSHI_DUEL, NUSHI_SONG } from "../data/nushi.js";
import { FLOORS } from "../data/rules.js";
import { THEMES, floorSong } from "../data/themes/index.js";

/** 集めたもの。maps は景色の id、songs は曲の id（知らない id も消さずに持つ） @typedef {{ maps: string[], songs: string[] }} Collection */
/** @typedef {import("../data/themes/index.js").Theme} Theme */
/** @typedef {{ id: string, name: string, floors: number[], desc: string }} MapEntry */
/** 曲の流れる場面 1 つ。theme は景色の id（階の曲だけ） @typedef {{ kind: import("../data/collection.js").SceneKind, name: string, floors: number[], theme?: string }} Scene */
/** no は曲の定義にある固定の番号（名前がなければ 0） @typedef {{ id: string, no: number, title: string, scenes: Scene[] }} SongEntry */

/** @returns {Collection} */
export const emptyCollection = () => ({ maps: [], songs: [] });

/** 保存されていた値を使える形にする（壊れた項目だけを空にする） @param {unknown} v @returns {Collection} */
export function soundCollection(v) {
  const from = v !== null && typeof v === "object" ? /** @type {Record<string, unknown>} */ (v) : {};
  /** @param {unknown} list @returns {string[]} */
  const ids = (list) => (Array.isArray(list) ? [...new Set(list.filter((id) => typeof id === "string" && id !== ""))] : []);
  return { ...from, maps: ids(from.maps), songs: ids(from.songs) };
}

/**
 * 集めたものを足す。どれも集めてあれば、同じものをそのまま返す（書き込みは変わったときだけでよい）。
 * @param {Collection} collection
 * @param {"maps" | "songs"} kind
 * @param {readonly string[]} ids
 * @returns {Collection}
 */
export function collect(collection, kind, ids) {
  const found = [...new Set(ids)].filter((id) => id !== "" && !collection[kind].includes(id));
  return found.length > 0 ? { ...collection, [kind]: [...collection[kind], ...found] } : collection;
}

/**
 * 前からの保存から、入ったと確実に分かる景色を足す: 途中の冒険で通った景色と、5 階が古城の回廊だけだったころに 5 階で終わった冒険。曲は流れた記録がないので足さない。
 * @param {Collection} collection
 * @param {{ run: { theme: string, pastThemes?: string[] } | null, clears: readonly { at: number }[], defeats: readonly { at: number, floor: number }[] }} saves
 * @returns {Collection}
 */
export function inherit(collection, { run, clears, defeats }) {
  const last = [...clears, ...defeats.filter((d) => d.floor >= FLOORS.last)].some((e) => e.at < CASTLE_ONLY.until);
  const ids = [...(run ? [...(run.pastThemes ?? []), run.theme] : []), ...(last ? [CASTLE_ONLY.theme] : [])];
  return collect(collection, "maps", ids.filter((id) => THEMES.some((t) => t.id === id)));
}

/** 景色の出る階 @param {Theme} theme @returns {number[]} */
const floorsOf = ({ floors: [from, to] }) => Array.from({ length: to - from + 1 }, (_, i) => from + i);

/** マップの一覧（浅い階から。同じ階なら定義の順） @param {readonly Theme[]} [themes] @returns {MapEntry[]} */
export function mapEntries(themes = THEMES) {
  return themes.map((t) => ({ id: t.id, name: t.name, floors: floorsOf(t), desc: MAP_DESC[t.id] ?? "" }))
    .sort((a, b) => a.floors[0] - b.floors[0] || a.floors.length - b.floors.length);
}

/**
 * ゲームで流れる曲の一覧（番号順）。景色・中ボス・ぬし・大ボス・出来事の定義から集めるので、どこにも割り当てていない曲は入らない。
 * @param {{ themes?: readonly Theme[], bosses?: readonly { species: string, song: string }[], events?: readonly string[], names?: typeof SONG_NAMES }} [from] テスト用の差し替え
 * @returns {SongEntry[]}
 */
export function songEntries({ themes = THEMES, bosses = BOSSES, events = Object.keys(EVENT_SONGS), names = SONG_NAMES } = {}) {
  /** @type {Map<string, Scene[]>} */
  const songs = new Map();
  /** @param {string} id @param {Scene} scene */
  const add = (id, scene) => songs.set(id, [...(songs.get(id) ?? []), scene]);
  add("titleTheme", { kind: "title", name: "", floors: [] });
  for (const theme of themes) {
    for (const id of new Set(floorsOf(theme).map((f) => floorSong(theme, f)))) {
      add(id, { kind: "floor", name: theme.name, floors: floorsOf(theme).filter((f) => floorSong(theme, f) === id), theme: theme.id });
    }
  }
  add(MIDBOSS_MUSIC.song, { kind: "midboss", name: "", floors: [] });
  add(NUSHI_SONG, { kind: "nushi", name: "", floors: [] });
  add(NUSHI_DUEL.nushi, { kind: "duel", name: "", floors: [] });
  add(NUSHI_DUEL.lord, { kind: "lordDuel", name: "", floors: [] });
  const met = BOSS_CHOICES.flatMap(formsOf);
  for (const b of bosses) if (met.includes(b.species)) add(b.song, { kind: "boss", name: speciesById(b.species).name, floors: [] });
  for (const id of events) add(id, { kind: "event", name: EVENT_SCENES[id] ?? "", floors: [] });
  return [...songs].map(([id, scenes]) => ({ id, no: names[id]?.no ?? 0, title: names[id]?.title ?? "", scenes })).sort((a, b) => a.no - b.no);
}

/**
 * 曲の場面の文。集める前は大まかな場面だけ。集めたあとも、まだ入っていない景色の名前は出さない。
 * @param {SongEntry} song
 * @param {Collection} collection
 * @returns {string}
 */
export function sceneText(song, collection) {
  const got = collection.songs.includes(song.id);
  return [...new Set(song.scenes.map(({ kind, name, floors, theme }) =>
    got && (theme === undefined || collection.maps.includes(theme)) ? SCENE_TEXT[kind].full(name, floors) : SCENE_TEXT[kind].hint(floors)))].join("・");
}

/** 集めた数と全体の数（一覧にない id は数えない） @param {readonly { id: string }[]} entries @param {readonly string[]} got @returns {{ got: number, total: number }} */
export const collected = (entries, got) => ({ got: entries.filter((e) => got.includes(e.id)).length, total: entries.length });
