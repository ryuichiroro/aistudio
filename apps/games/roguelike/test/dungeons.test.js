import assert from "node:assert/strict";
import { test } from "node:test";
import { createRng } from "@kit/rng";
import { intoDungeon } from "../src/core/new-game.js";
import { monsterStats, pickSpecies, speciesForFloor } from "../src/core/monster.js";
import { nushiChance } from "../src/core/nushi.js";
import { foeExp } from "../src/core/progress.js";
import { createGame, reduce } from "../src/core/reduce.js";
import { isSavedGame } from "../src/core/save.js";
import { rollShiny } from "../src/core/stats.js";
import { BOSS_CHOICES } from "../src/data/bosses.js";
import { DUNGEONS, dungeonById, strengthOf } from "../src/data/dungeons.js";
import { SPECIES, speciesById } from "../src/data/monsters.js";
import { fromAscii } from "./helpers.js";
import { createExpeditionFlow, createExpeditionStore } from "../src/input/expeditions.js";

/** @typedef {import("../src/core/reduce.js").GameState} GameState */
const hard = dungeonById("hard");
/** 中ボス・ぬし専用・大ボスを除く雑魚 @param {GameState} s */
const mobs = (s) => s.monsters.filter((m) => !m.home && !m.lair && !speciesById(m.species).boss);
const sum = (/** @type {number[]} */ list) => list.reduce((a, b) => a + b, 0);

test("同じシードで、強敵は敵が多く Lv が高く、弱めの敵の割合が低い（0 ではない）", () => {
  /** @type {Record<"normal" | "hard", { count: number, weak: number, level: number }[]>} */
  const seen = { normal: [], hard: [] };
  for (let seed = 1; seed <= 40; seed++) {
    for (const id of /** @type {const} */ (["normal", "hard"])) {
      const list = mobs(createGame(seed, { dungeon: id, startFloor: 2 }));
      seen[id].push({ count: list.length, weak: list.filter((m) => strengthOf(speciesById(m.species)) === "weak").length, level: sum(list.map((m) => m.level)) });
    }
    assert.ok(seen.hard[seed - 1].count > seen.normal[seed - 1].count, `シード ${seed}`);
  }
  const rate = (/** @type {"normal" | "hard"} */ id, /** @type {"weak" | "level"} */ key) => sum(seen[id].map((r) => r[key])) / sum(seen[id].map((r) => r.count));
  assert.ok(rate("hard", "weak") < rate("normal", "weak") * 0.8);
  assert.ok(rate("hard", "weak") > 0);
  assert.ok(rate("hard", "level") > rate("normal", "level"));
});

test("深い階の種族が早く出て、どの種族も重みは 0 にならない", () => {
  const rng = createRng(3);
  const early = Array.from({ length: 300 }, () => pickSpecies(rng, 2, "x", {}, hard)).filter((id) => speciesById(id).floors.min === 3);
  assert.ok(early.length > 0);
  assert.ok(speciesForFloor(2).every((id) => speciesById(id).floors.min <= 2));
  for (const d of DUNGEONS) for (const w of Object.values(d.weights)) assert.ok(w > 0);
});

test("ぬしと色違いが出やすい", () => {
  assert.ok(nushiChance({ floor: 1, dungeon: "hard" }) > nushiChance({ floor: 1 }));
  const shinies = (/** @type {number} */ scale) => { const rng = createRng(9); return Array.from({ length: 5000 }, () => rollShiny(rng, scale)).filter(Boolean).length; };
  assert.ok(shinies(hard.shinyScale) > shinies(1) * 2);
});

test("5 階の大ボスは、通常と同じ種類のまま Lv と能力が高い", () => {
  const boss = (/** @type {GameState} */ s) => /** @type {import("../src/core/monster.js").Monster} */ (s.monsters.find((m) => speciesById(m.species).boss));
  for (const id of BOSS_CHOICES) {
    const strong = boss(createGame(1, { startFloor: 5, dungeon: "hard", boss: id }));
    const usual = boss(createGame(1, { startFloor: 5, boss: id }));
    assert.equal(strong.species, usual.species);
    assert.ok(strong.level > usual.level, id);
    const [high, low] = [monsterStats(strong), monsterStats(usual)];
    for (const k of /** @type {const} */ (["hp", "atk", "def"])) assert.ok(high[k] > low[k], `${id} ${k}`);
    assert.ok(high.spd >= low.spd && high.luk >= low.luk, id);
    assert.equal(strong.hp, high.hp);
  }
  for (let seed = 1; seed <= 5; seed++) assert.equal(boss(createGame(seed, { startFloor: 5, dungeon: "hard" })).species, boss(createGame(seed, { startFloor: 5 })).species);
});

test("同じ敵（種族と Lv が同じ）の経験値は、強敵が通常より少ないか同じ", () => {
  assert.ok(hard.expRate < 1);
  for (const { id, exp } of SPECIES) for (let level = 1; level <= 12; level++) {
    const foe = { species: id, level };
    assert.equal(foeExp(foe), exp * level);
    assert.ok(foeExp(foe, "hard") <= foeExp(foe), `${id} Lv${level}`);
  }
});

test("倒して得る経験値にもダンジョンの倍率が効く", () => {
  /** @param {GameState} s */
  const fightEast = (s) => { for (let i = 0; i < 200 && s.monsters.length > 0; i++) { s = reduce(s, { type: "move", dir: "e" }); s = { ...s, player: { ...s.player, hp: 999 } }; } return s; };
  const gained = (/** @type {string | undefined} */ dungeon) => {
    const base = fromAscii(["#####", "#@k.#", "#####"], { level: 4, rooms: [{ x: 1, y: 1, w: 3, h: 1 }] });
    let s = dungeon ? { ...base, dungeon } : base;
    s = fightEast(s);
    assert.equal(s.kills, 1);
    return s.player.exp;
  };
  assert.ok(gained("hard") < gained(undefined));
});

test("通常の冒険の state は変わらず、強敵の冒険は保存して続けられる。知らないダンジョンの保存は使わない", () => {
  assert.deepEqual(createGame(7, { dungeon: "normal" }), createGame(7));
  assert.ok(!("dungeon" in createGame(7)));
  const state = reduce(createGame(7, { dungeon: "hard" }), { type: "wait" });
  assert.equal(state.dungeon, "hard");
  assert.ok(isSavedGame(JSON.parse(JSON.stringify(state))));
  assert.equal(isSavedGame({ ...state, dungeon: "nowhere" }), false);
});

test("始める前の冒険を、シードと名前を保って強敵に変える", () => {
  const base = createGame(8);
  const named = { ...base, player: { ...base.player, name: "ソラ" } };
  const moved = intoDungeon(named, "hard");
  assert.deepEqual([moved.seed, moved.player.name, moved.dungeon], [8, "ソラ", "hard"]);
  assert.equal(intoDungeon(named, "normal"), named);
});

test("出発のとき、解放済みなら通常か強敵かを選べる。解放前はそのまま始まる", () => {
  const data = new Map();
  const store = createExpeditionStore({ getItem: (key) => data.get(key) ?? null, setItem: (key, value) => data.set(key, value) });
  const open = (/** @type {typeof DUNGEONS} */ dungeons) => createExpeditionFlow({ store, state: () => createGame(1), redraw() {}, enabled: true, dungeons: () => dungeons });
  /** @type {GameState[]} */
  const started = [];
  /** @type {import("../src/input/expeditions.js").Begin} */
  const begin = (prepare) => { const next = prepare ? prepare(createGame(4)) : createGame(4); if (next) started.push(next); return next !== null; };
  assert.equal(open([DUNGEONS[0]]).beforeNew(begin), false);

  const flow = open(DUNGEONS);
  assert.equal(flow.beforeNew(begin), true);
  flow.input({ type: "slot", index: 1 });
  assert.equal(started.at(-1)?.dungeon, "hard");
  assert.equal(flow.isOpen(), false);
  assert.equal(flow.beforeNew(begin), true);
  flow.pickDungeon("normal");
  assert.equal(started.at(-1)?.dungeon, undefined);

  const ivs = { hp: 1, atk: 1, def: 1, spd: 1, luk: 1 };
  assert.ok(store.save({ stock: [{ id: 1, species: "mokori", ivs, shiny: false, name: "モコリ" }], clears: [], nextId: 2 }));
  flow.beforeNew(begin);
  flow.pickDungeon("hard");
  assert.equal(flow.view().panel?.kind, "departure");
  flow.close();
  assert.equal(flow.view().panel?.kind, "dungeon", "戻るとダンジョン選びへ");
  flow.pickDungeon("hard");
  flow.pickDeparture(1);
  flow.depart("support");
  flow.depart();
  assert.deepEqual([started.at(-1)?.dungeon, started.at(-1)?.allies[0].stockId], ["hard", 1]);
});
