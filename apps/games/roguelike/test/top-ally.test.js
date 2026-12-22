// 実績「至高の相棒」（GD 188 章）: SS の判定、途中での保存。出発時に 2 体まで選ぶ画面。
import assert from "node:assert/strict";
import { test } from "node:test";
import { recordsOf } from "../src/core/achievements.js";
import { hurtParty } from "../src/core/actions.js";
import { emptyDex } from "../src/core/dex.js";
import { clearEntry, emptyExpeditions, recordClear, startWithStock } from "../src/core/expeditions.js";
import { createGame, reduce } from "../src/core/reduce.js";
import { rankOf } from "../src/core/stats.js";
import { ACHIEVEMENT_STORE } from "../src/data/achievements.js";
import { EXPEDITIONS } from "../src/data/expeditions.js";
import { departChoice } from "../src/ui/expeditions.js";
import { createAchievements, createAchievementStore } from "../src/input/achievements.js";
import { createExpeditionFlow, createExpeditionStore } from "../src/input/expeditions.js";
import { achievementRows } from "../src/ui/achievements.js";
import { fromAscii } from "./helpers.js";

/** @typedef {import("../src/core/reduce.js").GameState} GameState */

const LOG = "実績『至高の相棒』を達成！ 仲間の極意を身につけた";
const none = { cleared: false, topAlly: false, topTeam: false, nushi: 0, fuse: 0, heroMax: false, allyMax: false };
const SS = { hp: 15, atk: 15, def: 15, spd: 15, luk: 15 };
const S = { ...SS, luk: 14 };
assert.deepEqual([rankOf(SS), rankOf(S)], ["SS", "S"]);

function memory(/** @type {[string, string][]} */ raw = []) {
  const data = new Map(raw);
  return { getItem: (/** @type {string} */ key) => data.get(key) ?? null, setItem: (/** @type {string} */ key, /** @type {string} */ value) => data.set(key, value) };
}

const open = (storage = memory(), records = none) => createAchievements({ store: createAchievementStore(storage), records, enabled: true });

/** 申し出を受けて仲間にした次の state @param {import("../src/core/stats.js").Stats} ivs */
function recruited(ivs) {
  const state = fromAscii(["#######", "#@....#", "#######"]);
  state.offer = { species: "karatoge", level: 1, ivs, shiny: false, x: 3, y: 1, skills: [] };
  const next = reduce(state, { type: "recruit", accept: true });
  assert.equal(next.allies.length, 1);
  return next;
}

/** @param {number} id @param {import("../src/core/stats.js").Stats} [ivs] */
const entry = (id, ivs = S) => ({ id, species: "karatoge", ivs, shiny: false, name: `仲間${id}` });

test("仲間にしたとき: SS なら達成してログに一度だけ出し、S では達成しない", () => {
  const flow = open();
  const low = recruited(S);
  assert.equal(flow.check(low).heroTitle, "見習いテイマー");
  assert.equal(flow.done().includes("topAlly"), false);
  const top = recruited(SS);
  const after = flow.check(top);
  assert.equal(after.log.at(-1), LOG);
  assert.equal(flow.done().includes("topAlly"), true);
  assert.equal(flow.check(after), after);
});

test("大ボスが SS で加わっても達成し、断れば達成しない", () => {
  const base = fromAscii(["#####", "#@..#", "#####"]);
  /** @type {GameState} */
  const state = { ...base, status: "cleared", bossOffer: { species: "karatoge", level: 1, ivs: SS, shiny: false, x: 1, y: 1, skills: [] } };
  const flow = open();
  flow.check(reduce(state, { type: "recruit", accept: false }));
  assert.equal(flow.done().includes("topAlly"), false);
  flow.check(reduce(state, { type: "recruit", accept: true }));
  assert.equal(flow.done().includes("topAlly"), true);
});

test("冒険中の合成で SS になったとき、その場で達成する。ストックから来た仲間でも同じ", () => {
  const state = fromAscii(["#######", "#@MK..#", "#######"]);
  Object.assign(state.allies[0], { ivs: { ...S }, stockId: 1 });
  state.allies[1].ivs = { ...SS };
  const flow = open();
  assert.equal(flow.check(state).log.includes(LOG), true, "SS の素材がいるだけでも達成");
  state.allies[1].ivs = { hp: 0, atk: 0, def: 0, spd: 0, luk: 15 };
  const fresh = open();
  assert.equal(fresh.check(state), state);
  const fused = reduce(state, { type: "fuse", base: state.allies[0].id, material: state.allies[1].id, plan: { iv: "luk", skill: null, forget: null } });
  assert.equal(fresh.check(fused).log.at(-1), LOG);
  assert.equal(fresh.done().includes("topAlly"), true);
});

test("クリア後の更新: ストックの個体値が SS になれば達成し、冒険中が SS でも更新後が S なら達成しない", () => {
  for (const [hp, slots] of /** @type {const} */ ([[12, 1], [13, 2]])) { // どちらも冒険中は SS。上限まで上げたあとの値で決まる
    const storage = memory();
    const store = createExpeditionStore(storage);
    const old = entry(1, { ...SS, hp });
    let state = startWithStock(createGame(8), old, "tank");
    state.allies[0].ivs = { ...SS };
    Object.assign(state, { adventureId: "run", status: "cleared" });
    const clear = clearEntry(state, 1, 1);
    assert.ok(clear);
    store.save(recordClear({ ...emptyExpeditions(), stock: [old], nextId: 2 }, clear));
    const achievements = open(storage);
    const flow = createExpeditionFlow({ store, state: () => state, redraw() {}, enabled: true, onStock: (stock) => { state = achievements.checkStock(state, stock); } });
    flow.cleared(1);
    flow.open("register");
    flow.pickRegistration(state.allies[0].id);
    assert.deepEqual(store.load().stock[0].ivs, { ...SS, hp: hp + 2 });
    assert.equal(achievements.done().includes("topAlly"), slots === 2);
    assert.equal(state.log.includes(LOG), slots === 2);
  }
});

test("途中で達成したその場で保存し、仲間もろとも倒れても達成済みが残る", () => {
  const storage = memory();
  const flow = open(storage);
  const state = flow.check(recruited(SS));
  assert.equal(open(storage).done().includes("topAlly"), true, "冒険の途中でも保存されている");
  hurtParty(state, state.allies[0], 9999);
  flow.check({ ...state, status: "dead" });
  assert.equal(state.allies.length, 0);
  assert.equal(open(storage).done().includes("topAlly"), true);
});

test("加わったそのターンに倒れた SS の仲間でも達成する", () => {
  const state = recruited(SS);
  hurtParty(state, state.allies[0], 9999);
  assert.equal(state.allies.length, 0);
  const flow = open();
  flow.check(state);
  assert.equal(flow.done().includes("topAlly"), true);
});

test("ストックに SS がいれば読み込み時に達成済み。S だけ・壊れた保存データでは達成せず、落ちない", () => {
  const records = (/** @type {ReturnType<typeof memory>} */ storage) => recordsOf(createExpeditionStore(storage).load(), [], emptyDex());
  for (const [ivs, slots] of /** @type {const} */ ([[S, 1], [SS, 2]])) {
    const storage = memory();
    createExpeditionStore(storage).save({ ...emptyExpeditions(), stock: [entry(1, ivs)], nextId: 2 });
    assert.equal(open(storage, records(storage)).done().includes("topAlly"), slots === 2);
  }
  for (const raw of ["{", "null", '{"v":1,"data":null}', '{"v":1,"data":{"done":3}}', '{"v":1,"data":{"stock":[{"id":1}],"clears":[],"nextId":2}}']) {
    const storage = memory([[EXPEDITIONS.key, raw], [ACHIEVEMENT_STORE.key, raw]]);
    assert.equal(open(storage, records(storage)).done().includes("topAlly"), false, raw);
  }
});

/** 出発の画面を、ストック count 体・枠 slots で開く @param {number} slots @param {number} [count] */
function departure(slots, count = 3) {
  const store = createExpeditionStore(memory());
  store.save({ ...emptyExpeditions(), stock: Array.from({ length: count }, (_, i) => entry(i + 1)), nextId: count + 1 });
  /** @type {{ state: GameState | null }} */
  const started = { state: null };
  const flow = createExpeditionFlow({ store, state: () => createGame(1), redraw() {}, enabled: true, slots: () => slots });
  flow.beforeNew((prepare) => { const fresh = createGame(16); started.state = prepare ? prepare(fresh) : fresh; return started.state !== null; });
  return { flow, started, stockIds: () => started.state?.allies.map((a) => a.stockId) };
}

test("未達成は 1 体、達成後は 2 体まで選んでから出発する", () => {
  const one = departure(1);
  one.flow.pickDeparture(1);
  one.flow.depart("tank");
  one.flow.pickDeparture(2);
  assert.equal(one.flow.view().panel?.kind, "departure", "枠が埋まったら選べない");
  one.flow.depart();
  assert.deepEqual(one.stockIds(), [1]);

  const two = departure(2);
  two.flow.pickDeparture(1);
  two.flow.depart("tank");
  assert.equal(two.started.state, null);
  assert.equal(two.flow.view().panel?.kind, "departure");
  two.flow.pickDeparture(3);
  two.flow.depart("support");
  two.flow.depart();
  assert.deepEqual(two.stockIds(), [1, 3]);
  const [a, b] = /** @type {GameState} */ (two.started.state).allies;
  assert.deepEqual([a.role, b.role], ["tank", "support"]);
  assert.notEqual(a.id, b.id);
  assert.ok(a.x !== b.x || a.y !== b.y);
  assert.equal(startWithStock(/** @type {GameState} */ (two.started.state), entry(2), "tank", 2), two.started.state, "3 体目は加わらない");
});

test("達成後でも 1 体やひとりで出発でき、戻ると最後に決めた仲間を外す", () => {
  const { flow, stockIds } = departure(2);
  flow.pickDeparture(1);
  flow.depart("tank");
  flow.close();
  assert.deepEqual([flow.view().panel?.kind, flow.view().party], ["departure", []]);
  flow.pickDeparture(2);
  flow.depart("tank");
  flow.depart();
  assert.deepEqual(stockIds(), [2]);
  const alone = departure(2);
  alone.flow.depart();
  assert.deepEqual(alone.stockIds(), []);
  const single = departure(2, 1);
  single.flow.pickDeparture(1);
  single.flow.depart("tank");
  single.flow.depart();
  assert.deepEqual(single.stockIds(), [1]);
});

test("選んだ仲間のボタンが選択中の表示になる", () => {
  const { flow } = departure(1);
  const label = (/** @type {number} */ id) => departChoice(flow.view().party, flow.view().slots, id).label;
  assert.equal(label(1), "連れて行く");
  flow.pickDeparture(1);
  flow.depart("tank");
  assert.deepEqual([label(1), label(2)], ["選択中 ✓（もう一度で外す）", "連れて行く"]);
  flow.pickDeparture(1);
  assert.equal(label(1), "連れて行く");
});

test("実績画面: 達成後だけ解放内容を出す", () => {
  const row = (/** @type {string[]} */ done) => JSON.stringify(achievementRows(done).find((r) => r.id === "topAlly"));
  assert.ok(row(["topAlly"]).includes("仲間の極意"));
  assert.ok(!row([]).includes("極意"));
});
