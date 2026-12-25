// 図鑑のマップと BGM（GD 269 章）: 記録の付き方、前からの保存の引き継ぎ、定義から作る一覧、名前を隠すこと、聞き直しと元の曲。
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createGame, reduce } from "../src/core/reduce.js";
import { collect, collected, emptyCollection, inherit, mapEntries, sceneText, songEntries, soundCollection } from "../src/core/collection.js";
import { BOSS_CHOICES, BOSSES, formsOf } from "../src/data/bosses.js";
import { CASTLE_ONLY, COLLECTION_TEXT, floorsText } from "../src/data/collection.js";
import { MUSIC_CATALOG } from "../src/data/music-catalog.js";
import { SONG_NAMES } from "../src/data/music/names.js";
import { BOSS_SONGS, EVENT_SONGS, NORMAL_SONGS } from "../src/data/music/index.js";
import { FLOORS } from "../src/data/rules.js";
import { PLAY_KEYS, SAVE_KEYS } from "../src/data/save-keys.js";
import { floorSong, themeById, THEMES, themesForFloor } from "../src/data/themes/index.js";
import { createCollection, createCollectionStore } from "../src/input/collection.js";
import { openSaves } from "../src/input/saves.js";
import { mapPage, songPage } from "../src/ui/dex-collect.js";
import { chooseMusic } from "../src/ui/sound-cues.js";
import { fromAscii } from "./helpers.js";
import { pageSound } from "./page-audio.js";

const NO_SAVES = { run: null, clears: [], defeats: [] };
/** 書いた回数を数える localStorage の代わり @param {Record<string, string>} [data] */
const memory = (data = {}) => ({
  data, writes: 0,
  /** @param {string} k */
  getItem(k) { return this.data[k] ?? null; },
  /** @param {string} k @param {string} v */
  setItem(k, v) { this.data[k] = v; this.writes++; },
  /** @param {string} k */
  removeItem(k) { delete this.data[k]; },
});
/** @param {ReturnType<typeof memory>} storage @param {Parameters<typeof inherit>[1]} [saves] */
const open = (storage, saves = NO_SAVES) => createCollection({ store: createCollectionStore(storage), enabled: true, saves });

test("階に入るとマップが 1 回だけ記録され、読み直しても残る", () => {
  const storage = memory();
  const c = open(storage);
  c.enter("mossCave");
  c.enter("mossCave");
  assert.equal(storage.writes, 1, "新しく集めたときだけ書く");
  c.hear("spring");
  c.hear("spring");
  assert.equal(storage.writes, 2);
  assert.deepEqual(open(storage).now(), { maps: ["mossCave"], songs: ["spring"] });
  assert.equal(storage.writes, 2, "開き直すだけでは書かない");
  const debug = createCollection({ store: createCollectionStore(storage), enabled: false, saves: NO_SAVES });
  debug.enter("oldCastle");
  assert.equal(storage.writes, 2, "?debug では保存しない");
});

test("main.js は、冒険を始めた・再開したときと、1 手ごとに、今いる階の景色を記録する", () => {
  const main = readFileSync(new URL("../src/main.js", import.meta.url), "utf8");
  assert.match(main, /onBegin\(resumed\) \{[\s\S]*?collection\.enter\(state\.theme\);[\s\S]*?\n {2}\},/);
  assert.match(main, /const next = reduce\(state, action\);[\s\S]*?collection\.enter\(next\.theme\);/);
  assert.match(main, /onSong: collection\.hear/);
});

test("知らない id は残すが数えない。壊れた項目だけを空にする", () => {
  const storage = memory({ [SAVE_KEYS.collection]: JSON.stringify({ v: 1, data: { maps: ["mossCave", "future", 3], songs: "壊れた値" } }) });
  const c = open(storage);
  assert.deepEqual(c.now(), { maps: ["mossCave", "future"], songs: [] });
  assert.deepEqual(collected(mapEntries(), c.now().maps), { got: 1, total: THEMES.length });
  c.hear("noSuchSong");
  assert.deepEqual(open(storage).now(), { maps: ["mossCave", "future"], songs: ["noSuchSong"] });
  for (const broken of [null, 5, "x", []]) assert.deepEqual([soundCollection(broken).maps, soundCollection(broken).songs], [[], []]);
});

test("前からの保存: 途中の冒険で通った景色と、5 階が古城だけだったころの記録だけを引き継ぐ", () => {
  const run = { theme: "crystalMine", pastThemes: ["mossCave", "crystalMine", "gone"] };
  assert.deepEqual(inherit(emptyCollection(), { ...NO_SAVES, run }), { maps: ["mossCave", "crystalMine"], songs: [] });
  assert.deepEqual(inherit(emptyCollection(), { ...NO_SAVES, run: { theme: "tide" } }).maps, []);
  const old = CASTLE_ONLY.until - 1;
  assert.deepEqual(inherit(emptyCollection(), { ...NO_SAVES, clears: [{ at: old }] }).maps, ["oldCastle"]);
  assert.deepEqual(inherit(emptyCollection(), { ...NO_SAVES, defeats: [{ at: old, floor: FLOORS.last }] }).maps, ["oldCastle"]);
  const unsure = { ...NO_SAVES, clears: [{ at: CASTLE_ONLY.until }], defeats: [{ at: old, floor: 4 }] };
  assert.deepEqual(inherit(emptyCollection(), unsure), emptyCollection(), "分からないものは埋めない");
});

test("引き継いで記録しても、ほかの保存は 1 文字も変わらない。遊んだ印にもならない", () => {
  /** @type {Record<string, string>} */
  const before = Object.fromEntries(PLAY_KEYS.map((k) => [k, JSON.stringify({ v: 1, data: { keep: k } })]));
  const storage = memory({ ...before });
  const stores = openSaves({ useRun: true, storage });
  const now = { ...storage.data };
  const c = createCollection({ store: stores.collection, enabled: true, saves: { ...NO_SAVES, run: { theme: "mossCave" } } });
  c.hear("titleTheme");
  assert.deepEqual({ ...storage.data, [SAVE_KEYS.collection]: undefined }, { ...now, [SAVE_KEYS.collection]: undefined });
  for (const k of PLAY_KEYS) assert.equal(storage.data[k], before[k], k);
  assert.ok(!PLAY_KEYS.includes(SAVE_KEYS.collection), "タイトルを開いただけの人を、遊んだ人にしない");
});

test("一覧は景色と曲の定義から自動で作られ、1 つ足すと全体の数も増える", () => {
  const extra = { ...THEMES[0], id: "newPlace", name: "新しい場所", song: "newSong", songs: undefined };
  const themes = [...THEMES, extra];
  assert.equal(mapEntries(themes).length, THEMES.length + 1);
  assert.ok(mapEntries(themes).some((m) => m.id === "newPlace" && m.name === "新しい場所"));
  const names = { ...SONG_NAMES, newSong: { no: 39, title: "新しい曲" } };
  const songs = songEntries({ themes, names });
  assert.equal(songs.length, songEntries().length + 1);
  assert.deepEqual([songs.at(-1)?.no, songs.at(-1)?.title], [39, "新しい曲"]);
});

test("名前・紹介文・番号・場面の説明に抜けがない", () => {
  for (const m of mapEntries()) assert.ok(m.name && m.desc.length >= 20 && m.floors.length > 0, `${m.id} の名前か紹介文（data/collection.js の MAP_DESC）がない`);
  for (const s of songEntries()) {
    assert.ok(s.no > 0 && s.title, `${s.id} の番号か名前（data/music/names.js）がない`);
    const all = { maps: THEMES.map((t) => t.id), songs: [s.id] };
    assert.ok(sceneText(s, all) && sceneText(s, emptyCollection()), `${s.id} の場面の説明がない`);
  }
  assert.equal(floorsText([1, 2, 3]), "1〜3階");
  assert.equal(floorsText([1, 3]), "1・3階");
  assert.equal(floorsText([5]), "5階");
});

test("番号は曲に付いた固定の番号と同じで、番号順。使わない曲と昔の版は載らない", () => {
  const list = songEntries();
  const fixed = new Map(MUSIC_CATALOG.map((e) => [e.id, e.no]));
  for (const s of list) assert.equal(s.no, fixed.get(s.id), s.id);
  assert.deepEqual(list.map((s) => s.no), list.map((s) => s.no).sort((a, b) => a - b));
  assert.deepEqual(list.map((s) => s.id).sort(), ["titleTheme", ...Object.keys({ ...NORMAL_SONGS, ...BOSS_SONGS, ...EVENT_SONGS })].sort());
  assert.ok(list.every((s) => s.id !== "finalBattle" && !/Old\d/.test(s.id)));
  assert.equal(new Set(list.map((s) => s.id)).size, list.length);
});

test("どのマップにも入れて、どの曲もゲームの場面で流れる", () => {
  const maps = new Set(), songs = new Set();
  for (let floor = 1; floor <= FLOORS.last; floor++) {
    for (const t of themesForFloor(floor, floor === FLOORS.last)) { maps.add(t.id); songs.add(floorSong(t, floor)); }
  }
  assert.deepEqual([...maps].sort(), mapEntries().map((m) => m.id).sort());
  const base = fromAscii(["#######", "#@.m..#", "#######"], { rooms: [{ x: 1, y: 1, w: 5, h: 1 }] });
  /** @param {(s: import("../src/core/reduce.js").GameState) => void} change @param {boolean} [started] */
  const hear = (change, started = true) => {
    const s = structuredClone(base);
    change(s);
    const c = chooseMusic(null, s, started, null);
    songs.add(c?.kind === "title" ? "titleTheme" : c && "song" in c ? c.song : "");
  };
  hear(() => {}, false);
  for (const b of BOSSES) if (BOSS_CHOICES.flatMap(formsOf).includes(b.species)) hear((s) => { s.bossMet = true; s.bossRoom = s.map.rooms[0]; s.monsters[0].species = b.species; });
  hear((s) => { s.monsters[0].home = { ...s.map.rooms[0] }; s.monsters[0].alert = /** @type {any} */ (1); });
  hear((s) => { s.monsters[0].nushi = true; });
  hear((s) => { s.monsters[0].nushi = true; s.monsters[0].lair = /** @type {any} */ ({ x: 1, y: 1 }); });
  hear((s) => { s.monsters[0].nushi = true; s.map.rooms = [{ x: 1, y: 1, w: 1, h: 1 }]; });
  songs.add("darkMeal"); // 食べたときに流れることは、下のテストで確かめる
  assert.deepEqual(songEntries().map((s) => s.id).filter((id) => !songs.has(id)), []);
});

/** 文字と属性だけを持つ DOM の代わり @param {import("node:test").TestContext} t */
function fakeDom(t) {
  const make = () => {
    /** @type {any} */
    const node = { children: [], dataset: {}, style: {}, attrs: {}, text: "", hidden: false, className: "", classList: { toggle() {} },
      append(/** @type {any[]} */ ...c) { this.children.push(...c); }, replaceChildren(/** @type {any[]} */ ...c) { this.children = c; this.text = ""; },
      setAttribute(/** @type {string} */ k, /** @type {string} */ v) { this.attrs[k] = v; }, getAttribute(/** @type {string} */ k) { return this.attrs[k] ?? null; },
      addEventListener(/** @type {string} */ _, /** @type {any} */ f) { this.click = f; }, getContext: () => new Proxy({}, { get: () => () => ({}), set: () => true }) };
    Object.defineProperty(node, "textContent", { get: () => node.text + node.children.map((/** @type {any} */ c) => (typeof c === "string" ? c : c.textContent)).join(""), set: (v) => { node.text = v; node.children = []; } });
    return node;
  };
  const previous = Object.getOwnPropertyDescriptor(globalThis, "document");
  Object.defineProperty(globalThis, "document", { configurable: true, value: { createElement: make, createTextNode: (/** @type {string} */ s) => ({ textContent: s }) } });
  t.after(() => previous ? Object.defineProperty(globalThis, "document", previous) : Reflect.deleteProperty(globalThis, "document"));
}
/** 木の中の文字と属性のすべて @param {any} node @returns {string} */
const everything = (node) => (typeof node === "string" ? node : [node.text ?? node.textContent ?? "", node.className, JSON.stringify(node.attrs ?? {}), JSON.stringify(node.dataset ?? {}), ...(node.children ?? []).map(everything)].join("\n")).replace(/[\u200b\u2060]/g, "");
/** @param {any} node @param {(n: any) => boolean} test @returns {any[]} */
const find = (node, test) => [...(test(node) ? [node] : []), ...(node.children ?? []).flatMap((/** @type {any} */ c) => find(c, test))];
const quiet = { play() {}, stop() {}, playing: () => null, silent: () => false };

test("まだ集めていないものの名前は、文字にも読み上げにも出ない", (t) => {
  fakeDom(t);
  const got = { maps: ["mossCave"], songs: ["spring", "tide"] }; // 満ち引きの間は、景色（沈みの遺跡）をまだ集めていない
  const maps = mapPage(got).map(everything).join("\n"), songs = songPage(got, quiet).elements.map(everything).join("\n");
  assert.ok(maps.includes("苔むす洞") && songs.includes("地下の泉") && songs.includes("満ち引きの間"));
  assert.ok(maps.includes(COLLECTION_TEXT.progress(1, 14)) && songs.includes(COLLECTION_TEXT.progress(2, 37)));
  for (const m of mapEntries()) if (!got.maps.includes(m.id)) for (const hidden of [m.name, m.desc, m.id]) assert.ok(!maps.includes(hidden) && !songs.includes(hidden), hidden);
  const known = songEntries().filter((s) => got.songs.includes(s.id)).map((s) => s.title);
  for (const s of songEntries()) if (!got.songs.includes(s.id)) for (const hidden of [s.title, s.id, ...s.scenes.filter((x) => x.kind === "boss").map((x) => x.name)]) assert.ok(!songs.includes(hidden) || known.some((k) => k.includes(hidden)), hidden);
  const rows = find({ children: songPage(got, quiet).elements }, (n) => n.className === "dex-song");
  assert.equal(rows.filter((r) => find(r, (n) => /\bbtn\b/.test(n.className ?? "")).length > 0).length, 2, "押せるのは集めた曲だけ");
});

test("BGM のページ: 再生・切り替え・停止のボタンと、音が出ないときの知らせ", (t) => {
  fakeDom(t);
  /** @type {string | null} */
  let now = null;
  let silent = true;
  const listen = { play: (/** @type {string} */ id) => { now = id; }, stop: () => { now = null; }, playing: () => now, silent: () => silent };
  const page = songPage({ maps: ["mossCave"], songs: ["spring", "grove"] }, listen);
  const [, notice, list] = /** @type {any[]} */ (page.elements);
  const rows = find(list, (n) => n.className === "dex-song" && n.dataset.got === "true");
  const buttons = rows.map((r) => find(r, (n) => /\bbtn\b/.test(n.className))[0]);
  const state = () => rows.map((r, i) => `${r.dataset.playing} ${buttons[i].textContent}`);
  assert.equal(notice.hidden, false);
  assert.deepEqual(state(), ["false 再生", "false 再生"]);
  buttons[0].click({});
  assert.deepEqual(state(), ["true 停止", "false 再生"]);
  buttons[1].click({});
  assert.deepEqual([now, ...state()], ["grove", "false 再生", "true 停止"]);
  buttons[1].click({});
  assert.deepEqual([now, ...state()], [null, "false 再生", "false 再生"]);
  silent = false;
  page.sync();
  assert.equal(notice.hidden, true);
});

test("曲はゲームの場面で流れ始めたときだけ記録する。聞き直しをやめると元の曲に戻り、記録も state も変わらない", (t) => {
  /** @type {string[]} */
  const heard = [];
  const page = pageSound(t, { onSong: (id) => heard.push(id) });
  const s = createGame(5), before = JSON.stringify(s), floor = floorSong(themeById(s.theme), s.floor);
  page.sound.update(s, false, false);
  assert.deepEqual(heard, ["titleTheme"], "音を出せる前（最初の操作の前）でも、場面に来れば記録する");
  page.click();
  page.sound.update(s, true, false);
  page.sound.update(s, true, false);
  page.pass(1000);
  assert.deepEqual(heard, ["titleTheme", floor]);
  const { listen } = page.sound;
  for (const id of ["ironLord", "crystal"]) {
    listen.play(id);
    page.sound.update(s, true, false); // 描き直しても続く
    page.pass(1000);
    assert.deepEqual([page.song(), listen.playing()], [id, id]);
  }
  listen.stop();
  page.pass(1000);
  assert.deepEqual([page.song(), listen.playing()], [floor, null]);
  listen.stop();
  listen.play("noSuchSong");
  assert.equal(listen.playing(), null);
  assert.deepEqual(heard, ["titleTheme", floor], "聞き直しでは増えない");
  assert.equal(JSON.stringify(s), before, "ターンも乱数も進まない");
});

test("食べたときの曲も記録する。その間に聞き直しても、やめれば階の曲に戻り、終わりの切り替えは起きない", (t) => {
  /** @type {string[]} */
  const heard = [];
  const page = pageSound(t, { onSong: (id) => heard.push(id) });
  const s = fromAscii(["#####", "#@M.#", "#####"]), floor = floorSong(themeById(s.theme), s.floor);
  page.sound.update(s, true, false);
  page.click();
  page.pass(1000);
  const action = /** @type {const} */ ({ type: "eat", id: s.allies[0].id });
  const next = reduce(s, action);
  page.sound.effects(s, next, action, 1);
  page.sound.update(next, true, false);
  page.pass(1000);
  assert.deepEqual([page.song(), heard], ["darkMeal", [floor, "darkMeal"]]);
  page.sound.listen.play("ironLord");
  page.pass(20000);
  assert.equal(page.song(), "ironLord");
  page.sound.listen.stop();
  page.pass(1000);
  assert.equal(page.song(), floor);
  page.sound.listen.play("ironLord");
  page.sound.update({ ...next, bossMet: true, status: "dead" }, true, false);
  page.pass(1000);
  assert.deepEqual([page.song(), page.sound.listen.playing()], ["なし", null], "場面の曲が変わったら、そちらが勝つ");
});

test("足す順は集めた順で、同じものだけなら同じ値を返す", () => {
  const c = collect(emptyCollection(), "maps", ["b", "a", "b", ""]);
  assert.deepEqual(c.maps, ["b", "a"]);
  assert.equal(collect(c, "maps", ["a"]), c);
});
