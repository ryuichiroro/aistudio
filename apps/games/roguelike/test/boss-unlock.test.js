import { test } from "node:test";
import assert from "node:assert/strict";
import { createRng } from "@kit/rng";
import { recordsOf } from "../src/core/achievements.js";
import { damageEnemy } from "../src/core/actions.js";
import { dexSections, emptyDex, hasSeen, updateDex } from "../src/core/dex.js";
import { bossesCleared, emptyExpeditions } from "../src/core/expeditions.js";
import { pickSpecies, speciesForFloor } from "../src/core/monster.js";
import { BOSS_UNLOCK_SPECIES } from "../src/data/boss-unlock.js";
import { dungeonById } from "../src/data/dungeons.js";
import { createAchievements, createAchievementStore } from "../src/input/achievements.js";
import { achievementRows } from "../src/ui/achievements.js";
import { fromAscii } from "./helpers.js";

const wave = "bossMonsters1";
const horrorWave = "bossMonsters2";
const cuteWave = "bossMonsters3";
const mysteriousWave = "bossMonsters4";
const legendWave = "bossMonsters5";
const ids = BOSS_UNLOCK_SPECIES.filter((s) => s.bossUnlock === 1).map((s) => s.id).sort();
const horrorIds = BOSS_UNLOCK_SPECIES.filter((s) => s.bossUnlock === 2).map((s) => s.id).sort();
const cuteIds = BOSS_UNLOCK_SPECIES.filter((s) => s.bossUnlock === 3).map((s) => s.id).sort();
const mysteriousIds = BOSS_UNLOCK_SPECIES.filter((s) => s.bossUnlock === 4).map((s) => s.id).sort();
const legendIds = ["akatsukiten", "dairiseki", "gekkeishishi", "hoshinoishi", "mefunoinu", "olivemori", "taiyouba", "tategoto", "uminouma", "yorunofukuro"];
const emptyRecords = recordsOf(emptyExpeditions(), [], emptyDex());
const arena = () => fromAscii(["#####", "#@B.#", "#####"]);

function newFlow() {
  const data = new Map();
  const store = createAchievementStore({ getItem: (key) => data.get(key) ?? null, setItem: (key, value) => data.set(key, value) });
  return { store, flow: createAchievements({ store, records: emptyRecords, enabled: true }) };
}

function defeat(dex, species = "ooguro2") {
  const state = arena();
  const boss = state.monsters[0];
  Object.assign(boss, { species, gate: 99 });
  const prev = structuredClone(state);
  damageEnemy(state, createRng(1), boss, 9999, state.player);
  assert.equal(state.status, "cleared");
  return { dex: updateDex(dex, prev, state), state };
}

/** 指定した弾のうち、その階で出る種族。 */
const eligible = (floor, unlock, waveIds = ids) => speciesForFloor(floor, undefined, dungeonById("hard").floorsAhead, unlock).filter((id) => waveIds.includes(id)).sort();

test("大ボスの撃破がないと第1弾10体は出ず、図鑑では未発見のまま掲載される", () => {
  const { flow } = newFlow();
  const state = flow.equip(arena());
  for (const floor of [1, 2, 3, 4, 5]) assert.deepEqual(eligible(floor, state.bossUnlock), []);
  const listed = dexSections().flatMap((group) => group.species).filter((s) => ids.includes(s.id));
  assert.equal(listed.length, 10);
  assert.ok(listed.every((s) => !hasSeen(emptyDex(), s.id)));
  const row = achievementRows(flow.done()).find((entry) => entry.id === wave);
  assert.deepEqual(row, { id: wave, name: "王を越えた者", done: false, condition: "大ボスを1種類倒す" });
});

test("大ボスを1種類倒すと実績を保存して、2〜4階の通常出現に第1弾10体が加わる", () => {
  const { flow, store } = newFlow();
  const battle = defeat(emptyDex());
  const state = flow.check(battle.state, bossesCleared(battle.dex));
  assert.equal(state.bossUnlock, 1);
  assert.ok(store.load().done.includes(wave));
  assert.ok(flow.earned().includes(wave));
  assert.deepEqual(eligible(1, state.bossUnlock), []);
  assert.deepEqual(eligible(5, state.bossUnlock), []);
  const rng = createRng(23);
  for (const floor of [2, 3, 4]) {
    assert.deepEqual(eligible(floor, state.bossUnlock), ids);
    const rolled = new Set(Array.from({ length: 600 }, () => pickSpecies(rng, floor, "mossCave", {}, dungeonById(), state.bossUnlock)));
    assert.ok(ids.every((id) => rolled.has(id)));
  }
  const row = achievementRows(flow.done()).find((entry) => entry.id === wave);
  assert.ok(row?.done && row.note && row.unlocks.includes("10体"));
  const fromOldDex = createAchievements({ store: newFlow().store, records: recordsOf(emptyExpeditions(), [], battle.dex), enabled: true });
  assert.equal(fromOldDex.equip(arena()).bossUnlock, 1);
  assert.deepEqual(fromOldDex.earned(), []);
});

test("大ボスを1種類倒しただけでは第2弾は出ず、図鑑には未発見で10体が並ぶ", () => {
  const { flow } = newFlow();
  const battle = defeat(emptyDex());
  const state = flow.check(battle.state, bossesCleared(battle.dex));
  assert.equal(state.bossUnlock, 1);
  for (const floor of [1, 2, 3, 4, 5]) assert.deepEqual(eligible(floor, state.bossUnlock, horrorIds), []);
  const listed = dexSections().flatMap((group) => group.species).filter((s) => horrorIds.includes(s.id));
  assert.equal(listed.length, 10);
  assert.ok(listed.every((s) => !hasSeen(battle.dex, s.id)));
  assert.deepEqual(achievementRows(flow.done()).find((row) => row.id === horrorWave), {
    id: horrorWave, name: "二つの王冠の影", done: false, condition: "大ボスを2種類倒す",
  });
});

test("異なる大ボスを2種類倒すと実績を保存し、第2弾10体が第1弾とともに2〜4階で出る", () => {
  const { flow, store } = newFlow();
  const first = defeat(emptyDex());
  flow.check(first.state, bossesCleared(first.dex));
  flow.begin(false);
  const second = defeat(first.dex, "nagihara2");
  const state = flow.check(second.state, bossesCleared(second.dex));
  assert.equal(state.bossUnlock, 2);
  assert.ok(store.load().done.includes(horrorWave));
  assert.deepEqual(flow.earned(), [horrorWave]);
  assert.deepEqual(eligible(1, state.bossUnlock, horrorIds), []);
  assert.deepEqual(eligible(5, state.bossUnlock, horrorIds), []);
  const rng = createRng(26);
  for (const floor of [2, 3, 4]) {
    assert.deepEqual(eligible(floor, state.bossUnlock, horrorIds), horrorIds);
    assert.deepEqual(eligible(floor, state.bossUnlock), ids);
    const rolled = new Set(Array.from({ length: 600 }, () => pickSpecies(rng, floor, "mossCave", {}, dungeonById(), state.bossUnlock)));
    assert.ok(horrorIds.every((id) => rolled.has(id)));
  }
  const row = achievementRows(flow.done()).find((entry) => entry.id === horrorWave);
  assert.ok(row?.done && row.note && row.unlocks.includes("10体"));
  const fromOldDex = createAchievements({ store: newFlow().store, records: recordsOf(emptyExpeditions(), [], second.dex), enabled: true });
  assert.equal(fromOldDex.equip(arena()).bossUnlock, 2);
  assert.deepEqual(fromOldDex.earned(), []);
});

test("同じ大ボスを次の冒険で倒しても、別形態で倒しても撃破種類数と解放は増えない", () => {
  const { flow } = newFlow();
  const first = defeat(emptyDex());
  flow.check(first.state, bossesCleared(first.dex));
  flow.begin(false);
  const second = defeat(first.dex);
  assert.equal(bossesCleared(second.dex), 1);
  assert.equal(flow.check(second.state, bossesCleared(second.dex)).bossUnlock, 1);
  assert.deepEqual(flow.earned(), []);
  assert.ok(!flow.done().includes(horrorWave));
  assert.deepEqual(eligible(3, flow.equip(arena()).bossUnlock, horrorIds), []);
  const record = second.dex.bosses.ooguro2;
  const bothForms = { ...second.dex, bosses: { ...second.dex.bosses, ooguro: record } };
  assert.equal(bossesCleared(bothForms), 1);
});

function twoBosses() {
  const { flow, store } = newFlow();
  const first = defeat(emptyDex());
  flow.check(first.state, bossesCleared(first.dex));
  flow.begin(false);
  const second = defeat(first.dex, "nagihara2");
  const state = flow.check(second.state, bossesCleared(second.dex));
  return { flow, store, dex: second.dex, state };
}

test("大ボスを2種類倒した時点では第3弾は出ず、図鑑の10体は未発見のまま", () => {
  const { flow, dex, state } = twoBosses();
  assert.equal(state.bossUnlock, 2);
  for (const floor of [1, 2, 3, 4, 5]) assert.deepEqual(eligible(floor, state.bossUnlock, cuteIds), []);
  const listed = dexSections().flatMap((group) => group.species).filter((s) => cuteIds.includes(s.id));
  assert.equal(listed.length, 10);
  assert.ok(listed.every((s) => !hasSeen(dex, s.id)));
  assert.deepEqual(achievementRows(flow.done()).find((row) => row.id === cuteWave), {
    id: cuteWave, name: "三つの王冠と小さな足音", done: false, condition: "大ボスを3種類倒す",
  });
});

test("大ボスを3種類倒すと実績を保存し、第3弾10体が2〜4階の出現候補に加わる", () => {
  const { flow, store, dex } = twoBosses();
  flow.begin(false);
  const third = defeat(dex, "sumikui2");
  const state = flow.check(third.state, bossesCleared(third.dex));
  assert.equal(state.bossUnlock, 3);
  assert.ok(store.load().done.includes(cuteWave));
  assert.deepEqual(flow.earned(), [cuteWave]);
  assert.equal(cuteIds.length, 10);
  assert.deepEqual(eligible(1, state.bossUnlock, cuteIds), []);
  assert.deepEqual(eligible(5, state.bossUnlock, cuteIds), []);
  const rng = createRng(29);
  for (const floor of [2, 3, 4]) {
    assert.deepEqual(eligible(floor, state.bossUnlock, cuteIds), cuteIds);
    const rolled = new Set(Array.from({ length: 600 }, () => pickSpecies(rng, floor, "mossCave", {}, dungeonById(), state.bossUnlock)));
    assert.ok(cuteIds.every((id) => rolled.has(id)));
  }
  const row = achievementRows(flow.done()).find((entry) => entry.id === cuteWave);
  assert.ok(row?.done && row.note && row.unlocks.includes("10体"));
  const fromOldDex = createAchievements({ store: newFlow().store, records: recordsOf(emptyExpeditions(), [], third.dex), enabled: true });
  assert.equal(fromOldDex.equip(arena()).bossUnlock, 3);
  assert.deepEqual(fromOldDex.earned(), []);
});

test("大ボス2種類のうち同じ大ボスをもう一度倒しても第3弾は解放されない", () => {
  const { flow, dex } = twoBosses();
  flow.begin(false);
  const repeat = defeat(dex, "nagihara2");
  assert.equal(bossesCleared(repeat.dex), 2);
  const state = flow.check(repeat.state, bossesCleared(repeat.dex));
  assert.equal(state.bossUnlock, 2);
  assert.deepEqual(flow.earned(), []);
  assert.ok(!flow.done().includes(cuteWave));
  assert.deepEqual(eligible(3, state.bossUnlock, cuteIds), []);
});

function threeBosses() {
  const { flow, store, dex } = twoBosses();
  flow.begin(false);
  const third = defeat(dex, "sumikui2");
  return { flow, store, dex: third.dex, state: flow.check(third.state, bossesCleared(third.dex)) };
}

test("大ボス3種類の撃破では、第4弾10体は未発見の図鑑に並ぶが出現しない", () => {
  const { flow, dex, state } = threeBosses();
  assert.equal(state.bossUnlock, 3);
  for (const floor of [1, 2, 3, 4, 5]) assert.deepEqual(eligible(floor, state.bossUnlock, mysteriousIds), []);
  const listed = dexSections().flatMap((group) => group.species).filter((s) => mysteriousIds.includes(s.id));
  assert.equal(listed.length, 10);
  assert.ok(listed.every((s) => !hasSeen(dex, s.id)));
  assert.deepEqual(achievementRows(flow.done()).find((row) => row.id === mysteriousWave), {
    id: mysteriousWave, name: "四つの王冠と逆さの影", done: false, condition: "大ボスを4種類倒す",
  });
});

function fourBosses() {
  const { flow, store, dex } = threeBosses();
  flow.begin(false);
  const fourth = defeat(dex, "mergoa2");
  return { flow, store, dex: fourth.dex, state: flow.check(fourth.state, bossesCleared(fourth.dex)) };
}

test("大ボス4種類の撃破で実績が解放され、第4弾10体が2〜4階に出現する", () => {
  const { flow, store, dex, state } = fourBosses();
  assert.equal(state.bossUnlock, 4);
  assert.ok(store.load().done.includes(mysteriousWave));
  assert.deepEqual(flow.earned(), [mysteriousWave]);
  assert.equal(mysteriousIds.length, 10);
  assert.deepEqual(eligible(1, state.bossUnlock, mysteriousIds), []);
  assert.deepEqual(eligible(5, state.bossUnlock, mysteriousIds), []);
  const rng = createRng(31);
  for (const floor of [2, 3, 4]) {
    assert.deepEqual(eligible(floor, state.bossUnlock, mysteriousIds), mysteriousIds);
    const rolled = new Set(Array.from({ length: 600 }, () => pickSpecies(rng, floor, "mossCave", {}, dungeonById(), state.bossUnlock)));
    assert.ok(mysteriousIds.every((id) => rolled.has(id)));
  }
  const row = achievementRows(flow.done()).find((entry) => entry.id === mysteriousWave);
  assert.ok(row?.done && row.note && row.unlocks.includes("第4弾「ミステリアス系」の10体"));
  const fromOldDex = createAchievements({ store: newFlow().store, records: recordsOf(emptyExpeditions(), [], dex), enabled: true });
  assert.equal(fromOldDex.equip(arena()).bossUnlock, 4);
  assert.deepEqual(fromOldDex.earned(), []);
});

test("3種類を倒したあとで同じ大ボスを2回目に倒しても、第4弾は解放されない", () => {
  const { flow, store, dex } = threeBosses();
  flow.begin(false);
  const repeat = defeat(dex, "sumikui2");
  assert.equal(bossesCleared(repeat.dex), 3);
  const state = flow.check(repeat.state, bossesCleared(repeat.dex));
  assert.equal(state.bossUnlock, 3);
  assert.deepEqual(flow.earned(), []);
  assert.ok(!store.load().done.includes(mysteriousWave));
  assert.deepEqual(eligible(3, state.bossUnlock, mysteriousIds), []);
});

test("大ボス4種類の撃破では、第5弾10体は未発見の図鑑に並ぶが出現しない", () => {
  const { flow, dex, state } = fourBosses();
  for (const floor of [1, 2, 3, 4, 5]) assert.deepEqual(eligible(floor, state.bossUnlock, legendIds), []);
  const listed = dexSections().flatMap((group) => group.species).filter((s) => legendIds.includes(s.id));
  assert.deepEqual(listed.map((s) => s.id).sort(), legendIds);
  assert.ok(listed.every((s) => !hasSeen(dex, s.id)));
  assert.deepEqual(achievementRows(flow.done()).find((row) => row.id === legendWave), {
    id: legendWave, name: "五つの王冠と白金の伝承", done: false, condition: "大ボスを5種類倒す",
  });
});

test("大ボス5種類の撃破で実績が解放され、第5弾10体が2〜4階の出現候補に加わる", () => {
  const { flow, store, dex } = fourBosses();
  flow.begin(false);
  const fifth = defeat(dex, "mayuqueen");
  assert.equal(bossesCleared(fifth.dex), 5);
  const state = flow.check(fifth.state, bossesCleared(fifth.dex));
  assert.equal(state.bossUnlock, 5);
  assert.ok(store.load().done.includes(legendWave));
  assert.deepEqual(flow.earned(), [legendWave]);
  assert.deepEqual(eligible(1, state.bossUnlock, legendIds), []);
  assert.deepEqual(eligible(5, state.bossUnlock, legendIds), []);
  const rng = createRng(83);
  for (const floor of [2, 3, 4]) {
    assert.deepEqual(eligible(floor, state.bossUnlock, legendIds), legendIds);
    const rolled = new Set(Array.from({ length: 600 }, () => pickSpecies(rng, floor, "mossCave", {}, dungeonById(), state.bossUnlock)));
    assert.ok(legendIds.every((id) => rolled.has(id)));
  }
  const row = achievementRows(flow.done()).find((entry) => entry.id === legendWave);
  assert.ok(row?.done && row.note && row.unlocks.includes("第5弾「神話モチーフ・レジェンド系」の10体"));
  const fromOldDex = createAchievements({ store: newFlow().store, records: recordsOf(emptyExpeditions(), [], fifth.dex), enabled: true });
  assert.equal(fromOldDex.equip(arena()).bossUnlock, 5);
});

test("4種類を倒したあとで同じ大ボスを2回目に倒しても、第5弾は解放されない", () => {
  const { flow, store, dex } = fourBosses();
  flow.begin(false);
  const repeat = defeat(dex, "mergoa2");
  assert.equal(bossesCleared(repeat.dex), 4);
  const state = flow.check(repeat.state, bossesCleared(repeat.dex));
  assert.equal(state.bossUnlock, 4);
  assert.deepEqual(flow.earned(), []);
  assert.ok(!store.load().done.includes(legendWave));
  assert.deepEqual(eligible(3, state.bossUnlock, legendIds), []);
});
