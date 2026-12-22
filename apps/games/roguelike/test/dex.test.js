// P26 図鑑（GD 31 章）: 記録の付き方（見つけた / 倒した / 仲間にした、通常・色違い・ぬし）、ボスの記録、保存・読み込み。
import { test } from "node:test";
import assert from "node:assert/strict";
import { createStore } from "@kit/storage";
import { reduce } from "../src/core/reduce.js";
import { dexProgress, dexSections, emptyDex, hasSeen, isDex, markMet, themesOf, updateDex } from "../src/core/dex.js";
import { monsterStats } from "../src/core/monster.js";
import { SPECIES } from "../src/data/monsters.js";
import { LINEAGES } from "../src/data/lineages.js";
import { DEX_STORE, DEX_DESC } from "../src/data/dex.js";
import { SAVE } from "../src/data/rules.js";
import { fromAscii } from "./helpers.js";

/** @typedef {import("../src/core/reduce.js").GameState} GameState */

const ROOM = ["#######", "#@.m..#", "#######"];
const room = () => fromAscii(ROOM, { rooms: [{ x: 1, y: 1, w: 5, h: 1 }] });

/** @returns {Map<string, string>} */
function memory() { return new Map(); }
/** @param {Map<string, string>} m */
const storageOf = (m) => ({ getItem: (/** @type {string} */ k) => m.get(k) ?? null, setItem: (/** @type {string} */ k, /** @type {string} */ v) => { m.set(k, v); } });

test("見つけた: 主人公から見えている敵を、通常・色違い・ぬしで別々に記録する", () => {
  const s = room();
  let dex = updateDex(emptyDex(), s, s);
  assert.equal(dex.species.mokori.seen.normal, 1);
  assert.equal(dex.species.mokori.seen.shiny, 0);
  const shiny = room();
  shiny.monsters[0].shiny = true;
  dex = updateDex(dex, shiny, shiny);
  assert.deepEqual(dex.species.mokori.seen, { normal: 1, shiny: 1, nushi: 0 });
  const nushi = room();
  nushi.monsters[0].nushi = true;
  nushi.monsters[0].shiny = true;
  dex = updateDex(dex, nushi, nushi);
  assert.equal(dex.species.mokori.seen.nushi, 1, "色違いのぬしはぬしとして記録");
  assert.equal(updateDex(dex, nushi, nushi), dex, "増えなければ同じ図鑑を返す");
  const dark = fromAscii(["#######", "#@#.m.#", "#######"], { rooms: [] });
  assert.equal(hasSeen(updateDex(emptyDex(), dark, dark), "mokori"), false, "見えていない敵は記録しない");
});

test("倒した: defeat の出来事で、倒した敵の種族と姿の回数が増える", () => {
  let s = fromAscii(["#####", "#@m.#", "#####"]);
  s.monsters[0].shiny = true;
  let dex = emptyDex();
  for (let i = 0; i < 60 && s.monsters.length > 0; i++) {
    const next = reduce(s, { type: "move", dir: "e" });
    dex = updateDex(dex, s, next);
    s = { ...next, player: { ...next.player, hp: 99 } };
  }
  assert.equal(s.monsters.length, 0);
  assert.deepEqual(dex.species.mokori.defeated, { normal: 0, shiny: 1, nushi: 0 });
});

test("仲間にした: 増えた仲間を姿ごとに数え、最高ランクは良いほうを残す。見つけたにもなる", () => {
  const prev = fromAscii(["#####", "#@..#", "#####"]);
  const ally = { ...fromAscii(["#####", "#@M.#", "#####"]).allies[0] };
  const low = { ...prev, allies: [{ ...ally, ivs: { hp: 0, atk: 0, def: 0, spd: 0, luk: 0 } }] };
  let dex = updateDex(emptyDex(), prev, low);
  assert.deepEqual([dex.species.mokori.recruited.normal, dex.species.mokori.seen.normal, dex.species.mokori.bestRank], [1, 1, "D"]);
  const high = { ...prev, allies: [{ ...ally, id: 200, ivs: { hp: 15, atk: 15, def: 15, spd: 15, luk: 15 } }] };
  dex = updateDex(dex, prev, high);
  assert.equal(dex.species.mokori.bestRank, "SS");
  dex = updateDex(dex, prev, { ...low, allies: [{ ...low.allies[0], id: 201 }] });
  assert.equal(dex.species.mokori.bestRank, "SS", "低いランクでは下がらない");
  assert.equal(dex.species.mokori.recruited.normal, 3);
});

test("見たことのあるスキル: 敵や仲間が使った skill の出来事から、重ねずに記録する", () => {
  const s = room();
  const next = { ...s, events: [{ kind: "skill", at: { x: 3, y: 1 }, unit: s.monsters[0].id, skill: "whirl" }, { kind: "skill", at: { x: 3, y: 1 }, unit: s.monsters[0].id, skill: "whirl" }, { kind: "skill", at: { x: 1, y: 1 }, unit: "player", skill: "needle" }] };
  const dex = updateDex(emptyDex(), s, /** @type {GameState} */ (next));
  assert.deepEqual(dex.species.mokori.skills, ["whirl"]);
});

test("ボス: 初めて見たターンで出会った回数、分かれた中ボスは 1 回、全部倒したら倒した回数といちばん短い撃破ターン数", () => {
  const s = room();
  const m = s.monsters[0];
  m.species = "wakaremochi";
  m.home = { x: 3, y: 1 };
  m.hp = monsterStats(m).hp;
  const before = structuredClone(s);
  s.turn = 10;
  markMet(s);
  assert.equal(s.monsters[0].metTurn, 10);
  let dex = updateDex(emptyDex(), before, s);
  assert.equal(dex.bosses.wakaremochi.met, 1);
  const split = { ...s, monsters: [...s.monsters, { ...s.monsters[0], id: 50, x: 4 }] };
  dex = updateDex(dex, s, split);
  assert.equal(dex.bosses.wakaremochi.met, 1, "分かれた 2 体目では増えない");
  const oneLeft = { ...split, turn: 20, monsters: [split.monsters[1]], events: [{ kind: "defeat", at: { x: 3, y: 1 }, id: m.id, boss: false }] };
  dex = updateDex(dex, split, /** @type {GameState} */ (oneLeft));
  assert.equal(dex.bosses.wakaremochi.defeated, 0, "まだ 1 体残っている");
  const none = { ...oneLeft, turn: 25, monsters: [], events: [{ kind: "defeat", at: { x: 4, y: 1 }, id: 50, boss: false }] };
  dex = updateDex(dex, /** @type {GameState} */ (oneLeft), /** @type {GameState} */ (none));
  assert.deepEqual(dex.bosses.wakaremochi, { met: 1, defeated: 1, bestTurns: 15 });
  const slower = { ...none, turn: 99 };
  dex = updateDex(dex, /** @type {GameState} */ (oneLeft), /** @type {GameState} */ (slower));
  assert.equal(dex.bosses.wakaremochi.bestTurns, 15, "長くかかった回では短いほうが残る");
});

test("保存・読み込み: 別のキーにバージョン付きで保存し、壊れた値・古い版・形の違う値は空の図鑑になる", () => {
  const mem = memory();
  const store = () => createStore({ key: DEX_STORE.key, version: DEX_STORE.version, defaults: emptyDex(), validate: isDex, storage: storageOf(mem) });
  const s = room();
  const dex = updateDex(emptyDex(), s, s);
  assert.ok(store().save(dex));
  assert.deepEqual(store().load(), dex);
  assert.notEqual(DEX_STORE.key, SAVE.key, "途中セーブとは別のキー");
  mem.set(DEX_STORE.key, "{壊れた");
  assert.deepEqual(store().load(), emptyDex());
  mem.set(DEX_STORE.key, JSON.stringify({ v: DEX_STORE.version - 1, data: dex }));
  assert.deepEqual(store().load(), emptyDex());
  assert.equal(isDex({ species: { mokori: { seen: {} } }, bosses: {} }), false);
  assert.equal(isDex(emptyDex()), true);
});

test("項目は種族のデータから: 達成率の分母は全種族の数、系統ごとの分母を足すと全体になる。全種族に説明文と出てくる景色がある", () => {
  assert.equal(dexProgress(emptyDex()).total, SPECIES.length);
  assert.equal(LINEAGES.reduce((a, l) => a + dexProgress(emptyDex(), l.id).total, 0), SPECIES.length);
  const s = room();
  assert.deepEqual(dexProgress(updateDex(emptyDex(), s, s)), { seen: 1, total: SPECIES.length });
  for (const sp of SPECIES) {
    assert.ok(DEX_DESC[sp.id], `${sp.id} の説明文`);
    assert.ok(themesOf(sp.id).length > 0, `${sp.id} の景色`);
  }
});

test("一覧の並び: 全種族が 1 回ずつ、系統 → 中ボス → ぬし専用 → 大ボスの順に入り、中は浅い階から。大ボスは形態の順", () => {
  const all = dexSections();
  assert.deepEqual(all.map((g) => g.id), [...LINEAGES.map((l) => l.id), "midboss", "lord", "boss"]);
  assert.deepEqual(all.flatMap((g) => g.species.map((s) => s.id)).sort(), SPECIES.map((s) => s.id).sort());
  for (const { id, species } of all) {
    species.forEach((s, i) => assert.ok(i === 0 || species[i - 1].floors.min <= s.floors.min, s.id));
    if (id === "boss") assert.deepEqual(species, SPECIES.filter((s) => s.boss));
    else if (!["midboss", "lord"].includes(id)) assert.ok(species.every((s) => s.lineage === id && !s.unique));
  }
  for (const l of LINEAGES) {
    const part = dexSections(l.id);
    assert.ok(part.every((g) => g.species.length > 0 && g.species.every((s) => s.lineage === l.id)));
    assert.equal(part.flatMap((g) => g.species).length, dexProgress(emptyDex(), l.id).total);
  }
});
