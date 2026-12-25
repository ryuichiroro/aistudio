// 決定音（GD 273 章）: 操作と音の対応、鳴る回数、音量、ほかの音が変わっていないこと
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync, readdirSync } from "node:fs";
import { test } from "node:test";
import { createSound } from "@kit/sound";
import { fakeContext } from "../../../../packages/sound/test/fake-context.js";
import { reduce } from "../src/core/reduce.js";
import { ACTION_SOUNDS, CHOICE_RESULT_MS, CHOICE_SFX, CHOICE_SOUNDS, UI_SOUNDS } from "../src/data/choice-sound.js";
import { BOSS_SONGS, EVENT_SONGS, NORMAL_SONGS, TITLE_SONG } from "../src/data/music/index.js";
import { SFX, SOUND_SETTINGS } from "../src/data/sound.js";
import { actionSelection, createSelectionFeedback } from "../src/ui/selection-sound.js";
import { soundCues } from "../src/ui/sound-cues.js";
import { createTitle } from "../src/input/title.js";
import { fromAscii } from "./helpers.js";
import { createGame } from "../src/core/reduce.js";

const read = (/** @type {string} */ path) => readFileSync(new URL(path, import.meta.url), "utf8");
/** 型の定義に書いてある操作の種類 @param {string} text @param {string} end */
const typesIn = (text, end) => [...new Set([...text.slice(0, text.indexOf(end)).matchAll(/type: "(\w+)"/g)].map((m) => m[1]))].sort();

test("行動と窓の操作のすべてに音が決まっていて、どの種類にも段階・効果音・使う場面がある", () => {
  const state = read("../src/core/game-state.js"), overlay = read("../src/ui/overlay.js");
  assert.deepEqual(Object.keys(ACTION_SOUNDS).sort(), [...typesIn(state.slice(state.indexOf('@typedef {({ type: "move"')), "}} Action"), "fuse"].sort());
  assert.deepEqual(Object.keys(UI_SOUNDS).sort(), typesIn(overlay.slice(overlay.indexOf('@typedef {{ type: "openSheet"')), "}} UiCommand"));
  for (const kind of [...Object.values(ACTION_SOUNDS), ...Object.values(UI_SOUNDS)]) assert.ok(kind === null || Object.hasOwn(CHOICE_SOUNDS, kind), String(kind));
  for (const [kind, { tier, sfx, use }] of Object.entries(CHOICE_SOUNDS)) {
    assert.ok(["light", "normal", "big", "none"].includes(tier) && SFX[sfx].length > 0 && use, kind);
    assert.equal(tier === "none", kind === "blocked");
  }
  assert.deepEqual(new Set(Object.values(CHOICE_SOUNDS).map((c) => c.sfx)).size, Object.keys(CHOICE_SOUNDS).length, "同じ音を別の種類にしない");
});

test("画面と入力に書いた音の名前は、どれも決定音の種類（none は、押した先で決める）", () => {
  let found = 0;
  for (const dir of ["../src/ui/", "../src/input/", "../src/"]) for (const file of readdirSync(new URL(dir, import.meta.url)).filter((f) => f.endsWith(".js") && f !== "sprite-sheet.js")) {
    const text = read(dir + file);
    for (const m of text.matchAll(/(?:\b(?:select|onSelect|suggest)(?:\?\.)?\(|\bsound: |choiceSound = )([^;\n]*)/g)) {
      const names = [...m[1].split(/[),]/)[0].replace(/[!=]== "\w+"/g, "").matchAll(/"(\w+)"/g)].map((n) => n[1]);
      for (const name of names) { found++; assert.ok(name === "none" || Object.hasOwn(CHOICE_SOUNDS, name), `${file}: ${name}`); }
    }
  }
  assert.ok(found > 80, String(found));
});

test("1 回の操作で決定音は 1 回だけ。描き直す前に鳴らしたら、あとの求めでは鳴らさない", () => {
  /** @type {string[]} */
  const played = [];
  /** @type {(() => void)[]} */
  const pending = [];
  const feedback = createSelectionFeedback((s) => played.push(s), (f) => pending.push(f));
  feedback.begin();
  feedback.suggest("confirm");
  feedback.flush();
  assert.deepEqual(played, [], "ボタンの既定の音は、結果が決まるまで待つ");
  feedback.request("depart");
  feedback.flush();
  assert.deepEqual(played, ["depart"], "描き直しを待たない");
  feedback.request("confirm");
  feedback.flush();
  for (const f of pending.splice(0)) f();
  assert.deepEqual(played, ["depart"]);
});

test("選べないときは決定音にならず、大事な決定では結果の音を重ねない", () => {
  const s = fromAscii(["#######", "#@....#", "#######"]);
  for (const action of /** @type {import("../src/core/reduce.js").Action[]} */ ([{ type: "recruit", accept: true }, { type: "farewell", id: 9 }, { type: "eat", id: 9 }, { type: "choose", index: 0 }, { type: "allyPick", index: 0 }, { type: "learn", forget: 0 }, { type: "use", index: 0 }, { type: "equip", index: 0, target: "player" }, { type: "descend" }, { type: "skill", slot: 3 }])) {
    assert.equal(actionSelection(s, reduce(s, action), action), "blocked", action.type);
  }
  const offered = { ...s, offer: /** @type {any} */ ({ species: "mokori", level: 1, ivs: { hp: 8, atk: 8, def: 8, spd: 8, luk: 8 }, skills: [], x: 3, y: 1 }) };
  const yes = /** @type {const} */ ({ type: "recruit", accept: true });
  const joined = reduce(offered, yes);
  assert.equal(joined.allies.length, 1);
  assert.equal(actionSelection(offered, joined, yes), "joinNormal");
  assert.deepEqual(soundCues(offered, joined, yes, 1), []);
  assert.equal(actionSelection(offered, reduce(offered, { type: "recruit", accept: false }), { type: "recruit", accept: false }), "cancel");
  const free = { ...joined, allyPick: null, classQueue: [] };
  const bye = /** @type {const} */ ({ type: "farewell", id: free.allies[0].id });
  const left = reduce(free, bye);
  assert.equal(actionSelection(free, left, bye), "farewell");
  assert.deepEqual(soundCues(free, left, bye, 1), []);
  const held = { ...s, inventory: /** @type {any} */ (["dagger"]) };
  const wear = /** @type {const} */ ({ type: "equip", index: 0, target: "player" });
  const worn = reduce(held, wear);
  assert.equal(actionSelection(held, worn, wear), "confirm");
  assert.deepEqual(soundCues(held, worn, wear, 1), [{ name: "equip", delay: CHOICE_RESULT_MS }], "結果の音は、決定音の頭のあと");
});

test("冒険が始まるときだけ、出発の音を 1 回求める", () => {
  /** @type {string[]} */
  const sounds = [];
  let state = createGame(1);
  const view = /** @type {any} */ ({ started: false, resumable: false, naming: null });
  let name = /** @type {string | null} */ (null);
  const title = createTitle({ view, state: () => state, setState: (s) => { state = s; }, fresh: () => createGame(2), discard() {}, keep() {}, onBegin() {}, names: { load: () => name, save: (n) => { name = n; } }, redraw() {}, select: (k) => sounds.push(k) });
  title.confirm();
  assert.deepEqual([view.naming, sounds], ["first", []], "名前を聞く間は、まだ出発しない");
  title.name("テスト");
  assert.deepEqual([view.started, sounds], [true, ["depart"]]);
  title.leave();
  title.confirm();
  assert.deepEqual(sounds, ["depart", "depart"], "続きから");
});

test("音量 0 か消音なら鳴らない。連打すると、前の決定音をすぐ消して次を鳴らす", () => {
  const ctx = fakeContext();
  const sound = createSound({ nav: {}, createContext: () => /** @type {any} */ (ctx) });
  sound.unlock();
  const { se, bgm } = SOUND_SETTINGS.defaults;
  for (const off of [{ ...se, volume: 0 }, { ...se, muted: true }]) {
    sound.setSettings({ bgm, se: off });
    sound.playEffect(SFX.confirm, 0, { solo: true });
  }
  assert.equal(ctx.sources.length, 0);
  sound.setSettings({ bgm, se });
  /** @type {any[]} */
  const buses = [];
  const createGain = ctx.createGain;
  ctx.createGain = () => { const g = createGain(); buses.push(g); return g; };
  sound.playEffect(SFX.confirm, 0, { solo: true });
  ctx.currentTime = 0.05;
  const first = buses[0];
  buses.length = 0;
  sound.playEffect(SFX.confirm, 0, { solo: true });
  ctx.currentTime = 0.06;
  assert.deepEqual([first.gain.value, buses.length > 0], [0, true]);
});

test("決定音は、BGM と重なっても割れない大きさで、低い音や刺さる高い音だけに頼らない", () => {
  for (const [name, tones] of Object.entries(CHOICE_SFX)) {
    for (let ms = 0; ms < 1200; ms += 2) {
      const sum = tones.reduce((n, { at = 0, duration, volume = 1, decay }) => (ms < at || ms >= at + duration ? n : n + volume * (decay ? 0.06 ** ((ms - at) / duration) : 1)), 0);
      assert.ok(sum <= 0.8201, `${name} ${ms}ms: ${sum}`);
    }
    const main = Math.max(...tones.filter((t) => t.wave !== "noise").map((t) => Math.max(t.freq, t.freqEnd ?? 0)));
    assert.ok(main >= 400 && main <= 2000, name);
  }
});

test("決定音のほかの効果音と BGM のデータは、SE1 の前と同じ（わざと変えたときは、値を直す）", () => {
  const hash = (/** @type {unknown} */ x) => createHash("sha256").update(JSON.stringify(x)).digest("hex");
  const rest = Object.fromEntries(Object.entries(SFX).filter(([k]) => !(k in CHOICE_SFX)).sort(([a], [b]) => (a < b ? -1 : 1)));
  assert.equal(hash(rest), "d416a41f068a7a1c3d69a658e475fc043f1a38d19ffd3fef3e122c01426a02c7");
  assert.equal(hash([TITLE_SONG, NORMAL_SONGS, BOSS_SONGS, EVENT_SONGS]), "1901c72cd40757a7d751b4ebbd69adc1d705e2cd1dc3f3bc754beedeb2de3d86");
  assert.deepEqual(SOUND_SETTINGS.defaults, { bgm: { volume: 0.5, muted: false }, se: { volume: 0.7, muted: false }, pauseOnBlur: true });
});
