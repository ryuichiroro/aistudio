// 最終パーティーと、ゲームオーバーの記録（GD 261 章）
import { test } from "node:test";
import assert from "node:assert/strict";
import { hurtParty } from "../src/core/actions.js";
import { retry } from "../src/core/checkpoint.js";
import { spitOut } from "../src/core/midboss-guard.js";
import { addDefeat, defeatEntry } from "../src/core/defeats.js";
import { clearEntry, emptyExpeditions, isExpeditions } from "../src/core/expeditions.js";
import { finalParty, isFinalParty } from "../src/core/final-party.js";
import { createGame, reduce } from "../src/core/reduce.js";
import { lostAllies } from "../src/core/revive.js";
import { isSavedGame, resumeChoices } from "../src/core/save.js";
import { DEFEATS, LAST_FIGHT_TURNS } from "../src/data/ending.js";
import { SAVE_KEYS } from "../src/data/save-keys.js";
import { createExpeditionFlow } from "../src/input/expeditions.js";
import { createEnding } from "../src/input/ending.js";
import { openSaves } from "../src/input/saves.js";
import { fromAscii } from "./helpers.js";

/** @typedef {import("../src/core/reduce.js").GameState} GameState */
/** 仲間 2 体（右の仲間を B と呼ぶ） @param {Partial<GameState>} [more] @returns {GameState} */
const party = (more = {}) => ({ ...fromAscii(["#######", "#@MU..#", "#.....#", "#######"]), adventureId: "run-1", turn: 100, ...more });
/** 倒す @param {GameState} s @param {"player" | number} who 主人公か、仲間の番号 @param {number} [turn] */
function down(s, who, turn = s.turn) {
  const draft = structuredClone({ ...s, turn });
  hurtParty(draft, who === "player" ? draft.player : draft.allies[who], 99999);
  return draft;
}
const fallen = (/** @type {GameState} */ s) => finalParty(s).allies.filter((a) => a.fallen).map((a) => a.species);
const memory = (/** @type {Record<string, string>} */ data = {}) => ({ data, getItem: (/** @type {string} */ k) => data[k] ?? null, setItem(/** @type {string} */ k, /** @type {string} */ v) { data[k] = v; }, removeItem(/** @type {string} */ k) { delete data[k]; } });

test("大ボス戦で倒れた仲間は入り、その前に倒れた仲間は入らない", () => {
  let s = down(party({ floor: 5 }), 0);
  s = down({ ...s, bossMet: true }, 0, 101);
  assert.deepEqual(fallen({ ...s, turn: 400, status: "cleared" }), ["tsunousa"], "長い大ボス戦でも、始まってからなら入る");
  assert.deepEqual(fallen(down({ ...s, turn: 102 }, "player")), ["tsunousa"]);
});

test("ふつうの戦いは 30 ターン前まで。31 ターン前と、前の階は入らない", () => {
  const s = down(party(), 0);
  assert.equal(LAST_FIGHT_TURNS, 30);
  assert.deepEqual(fallen(down(s, "player", 130)), ["mokori"]);
  assert.deepEqual(fallen(down(s, "player", 131)), []);
  assert.deepEqual(fallen(down({ ...s, floor: s.floor + 1 }, "player", 105)), []);
});

test("同じターンに倒れた仲間も入り、並びは主人公・生き残り・倒れた仲間", () => {
  const s = down(down(party(), 0), "player");
  const { hero, allies } = finalParty(s);
  assert.deepEqual(allies.map((a) => [a.species, a.fallen === true]), [["tsunousa", false], ["mokori", true]]);
  assert.equal(hero.level, s.player.level);
  assert.ok(isFinalParty(JSON.parse(JSON.stringify(finalParty(s)))));
});

test("呼び戻した仲間は二重に出ず、別れた仲間と、印のない前の途中セーブの仲間は出ない", () => {
  const s = down(party(), 0);
  s.waypoints = [{ x: s.player.x, y: s.player.y, lit: true }];
  const back = reduce(s, { type: "rest", ally: lostAllies(s)[0].id });
  assert.equal(back.allies.length, 2);
  assert.ok(back.allies.every((a) => a.down === undefined));
  assert.deepEqual(finalParty(down(back, "player")).allies.map((a) => a.species).sort(), ["mokori", "tsunousa"]);
  assert.deepEqual(fallen(down(back, "player")), []);
  const left = reduce(party(), { type: "farewell", id: party().allies[0].id });
  assert.equal(left.allies.length, 1);
  assert.equal(finalParty(down(left, "player")).allies.length, 1);
  const { down: _, ...old } = s.allies.concat(lostAllies(s))[1];
  assert.deepEqual(fallen(down({ ...s, lost: [old], fallen: old }, "player")), []);
  const { lost: __, ...older } = s;
  assert.deepEqual(fallen(down({ ...older, fallen: old }, "player")), []);
});

test("飲み込まれたまま終わった仲間は、生き残りと倒れた仲間の間に 1 回だけ入る。吐き出された仲間は、ふつうの仲間", () => {
  const s = fromAscii(["########", "#@MUMm.#", "#......#", "########"]);
  const gone = down({ ...s, adventureId: "run-1", turn: 100 }, 0);
  const held = structuredClone(gone), [ally] = held.allies.splice(0, 1);
  held.monsters[0].swallowed = { ally, turns: 3 };
  const marks = (/** @type {GameState} */ g) => finalParty(g).allies.map((a) => [a.species, a.swallowed === true, a.fallen === true]);
  const dead = down(held, "player");
  assert.deepEqual(marks(dead), [["mokori", false, false], ["tsunousa", true, false], ["mokori", false, true]]);
  const saved = JSON.parse(JSON.stringify(finalParty(dead)));
  assert.ok(isFinalParty(saved));
  assert.ok(!isFinalParty({ ...saved, allies: [{ ...saved.allies[1], swallowed: 1 }] }));
  assert.equal(defeatEntry(dead, null, 9)?.final?.allies[1].swallowed, true);
  spitOut(held, held.monsters[0]);
  assert.deepEqual(marks(down(held, "player")), [["mokori", false, false], ["tsunousa", false, false], ["mokori", false, true]]);
});

test("やり直した冒険では、やり直す前に倒れた仲間が残らない", () => {
  const first = down(party(), 0); // 道しるべに触れる前に倒れた
  const { checkpoint: _, ...kept } = first;
  const dead = down(down({ ...first, checkpoint: structuredClone(kept) }, 0, 105), "player", 106); // 触れたあとにも倒れた
  assert.equal(fallen(dead).length, 2);
  const again = retry(dead);
  assert.equal(lostAllies(again).length, 1, "よみがえらせる候補には残る");
  assert.deepEqual(fallen(down(again, "player", 110)), []);
  assert.equal(finalParty(down(again, "player", 110)).allies.length, 1);
});

/** 保存から終わりまでをつないだ流れ @param {GameState} state @param {ReturnType<typeof memory>} storage @param {boolean} [enabled] */
function flows(state, storage, enabled = true) {
  const stores = openSaves({ useRun: true, storage });
  const expeditions = createExpeditionFlow({ store: stores.expeditions, defeats: stores.defeats, state: () => state, redraw() {}, enabled });
  const view = { retry: false, runTime: null, highScores: [], lastRank: -1 };
  const end = createEnding({ view, state: () => state, setState: (s) => { state = s; }, save() {}, redraw() {}, clock: { seconds: () => 10, finish: () => 12 }, scores: stores.scores, onClear: expeditions.cleared, onDefeat: expeditions.defeated });
  return { stores, end, expeditions, view };
}

test("ゲームオーバーは 1 回の冒険で 1 件だけ。やり直しを選べる間と、開発用の冒険は残さない", () => {
  const dead = down(party(), "player");
  const { checkpoint: _, ...kept } = party();
  const a = flows({ ...dead, checkpoint: kept }, memory());
  a.end.ended();
  assert.equal(a.stores.defeats.load().length, 0);
  a.end.giveUp();
  a.end.giveUp();
  a.expeditions.defeated(12);
  const [entry, ...rest] = a.stores.defeats.load();
  assert.equal(rest.length, 0);
  assert.deepEqual([entry.run, entry.floor, entry.turns, entry.time, entry.seed, entry.dungeon], ["run-1", dead.floor, 100, 12, dead.seed, "normal"]);
  assert.equal(entry.final?.allies.length, 2);
  assert.equal(a.expeditions.view().defeats.length, 1);
  const debug = flows(dead, memory(), false);
  debug.end.ended();
  assert.equal(debug.stores.defeats.load().length, 0);
});

test("31 件目で一番古いものが消え、クリア記録は消えない", () => {
  const storage = memory();
  const won = flows({ ...party(), status: "cleared", adventureId: "won" }, storage);
  won.end.ended();
  for (let i = 0; i <= DEFEATS.limit; i++) flows({ ...down(party(), "player"), adventureId: `r${i}` }, storage).end.ended();
  const { stores } = flows(party(), storage);
  const runs = stores.defeats.load().map((e) => e.run);
  assert.deepEqual([runs.length, runs[0], runs.at(-1)], [30, "r30", "r1"]);
  assert.deepEqual(stores.expeditions.load().clears.map((c) => [c.run, c.final?.allies.length]), [["won", 2]]);
  const list = stores.defeats.load();
  assert.equal(addDefeat(list, list[3]), list);
  assert.equal(defeatEntry({ ...party(), status: "cleared" }, null, 0), null);
});

test("前の形の記録はそのまま読め、最終パーティーの項目だけが壊れていても、ほかは残る", () => {
  const old = { run: "old", at: 5, boss: "ooguro", level: 9, turns: 3000, time: null, seed: 3, party: [{ name: "モコリ", equipment: [] }], equipment: [] };
  const stock = { id: 1, species: "mokori", ivs: party().allies[0].ivs, shiny: false, name: "モコリ" };
  const score = { score: 300, floor: 3, level: 4, kills: 2, recruits: 1, cleared: false, seed: 31 };
  const good = clearEntry({ ...party(), status: "cleared" }, null, 9);
  assert.ok(good);
  const data = { ...emptyExpeditions(), stock: [stock], nextId: 2, clears: [old, { ...good, run: "bad", final: { hero: 1, allies: [{ species: "いない" }] } }, good] };
  assert.ok(isExpeditions(data));
  const dead = defeatEntry(down(party(), "player"), null, 9);
  const text = (/** @type {unknown} */ d) => JSON.stringify({ v: 1, data: d });
  const { stores } = flows(party(), memory({ [SAVE_KEYS.expeditions]: text(data), [SAVE_KEYS.highscores]: text([score]), [SAVE_KEYS.defeats]: text([dead, { ...dead, run: "bad", final: { hero: null } }, { run: "こわれた" }, null]) }));
  const read = stores.expeditions.load();
  assert.deepEqual([read.stock, read.nextId, read.clears.map((c) => [c.run, c.final !== undefined])], [[stock], 2, [["old", false], ["bad", false], ["run-1", true]]]);
  assert.deepEqual(read.clears[0], old);
  assert.deepEqual(stores.scores.load(), [score]);
  assert.deepEqual(stores.defeats.load().map((e) => [e.run, e.final !== undefined]), [["run-1", true], ["bad", false]]);
});

test("途中セーブは、倒れた印のない前の形も、印のある形も読める", () => {
  const s = createGame(12), ally = party().allies[0];
  for (const lost of [[ally], [{ ...ally, down: { floor: 1, turn: 3, boss: false } }]]) {
    const saved = JSON.parse(JSON.stringify({ ...s, lost, fallen: lost[0] }));
    assert.ok(isSavedGame(saved));
    resumeChoices(saved);
    finalParty(saved);
  }
});
