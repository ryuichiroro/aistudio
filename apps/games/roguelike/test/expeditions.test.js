import { test } from "node:test";
import assert from "node:assert/strict";
import { createRng } from "@kit/rng";
import { createStore } from "@kit/storage";
import { createGame } from "../src/core/reduce.js";
import { answerOffer } from "../src/core/allies.js";
import { hurtParty } from "../src/core/actions.js";
import { retry } from "../src/core/checkpoint.js";
import { emptyDex, isDex } from "../src/core/dex.js";
import { fusedAlly } from "../src/core/fuse.js";
import { bringBack } from "../src/core/revive.js";
import { initialSkills } from "../src/core/skills.js";
import { isSavedGame, resumeChoices } from "../src/core/save.js";
import { bossesCleared, clearEntry, emptyExpeditions, isExpeditions, recordClear, registerStock, startWithStock, stockAlly, stockIvs, stockRegistration, updatedIvs } from "../src/core/expeditions.js";
import { createExpeditionFlow, createExpeditionStore } from "../src/input/expeditions.js";
import { DEX_STORE } from "../src/data/dex.js";
import { EXPEDITIONS, EXPEDITION_TEXT } from "../src/data/expeditions.js";
import { SAVE } from "../src/data/rules.js";
import { fromAscii } from "./helpers.js";

const ivs = { hp: 8, atk: 9, def: 10, spd: 11, luk: 12 };

/** @param {string} [id] */
function victory(id = "victory") {
  const state = fromAscii(["#######", "#@....#", "#######"]);
  state.offer = { species: "karatoge", level: 7, ivs, shiny: true, nushi: true, title: 2, name: "こがね", x: 3, y: 1, skills: [{ id: "venom", cd: 0 }] };
  answerOffer(state, true);
  state.adventureId = id;
  state.status = "cleared";
  state.events = [{ kind: "defeat", at: state.player, id: 99, boss: true, species: "ooguro2" }];
  return state;
}

/** @param {import("../src/core/reduce.js").GameState} state */
function recorded(state) {
  return recordClear(emptyExpeditions(), assertClear(state));
}

/** @param {import("../src/core/reduce.js").GameState} state */
function assertClear(state) {
  const entry = clearEntry(state, 123, 42);
  assert.ok(entry);
  return entry;
}

function memory() {
  const data = new Map();
  return { getItem: (/** @type {string} */ key) => data.get(key) ?? null, setItem: (/** @type {string} */ key, /** @type {string} */ value) => data.set(key, value) };
}

test("強化合成・復活を経ても、名前と姿と加入時の個体値でLv1の仲間を作り直す", () => {
  const state = victory();
  const ally = state.allies[0];
  const material = { ...ally, ivs: { ...ivs, atk: 15 }, skills: [{ id: "pounce", cd: 0 }] };
  const fused = fusedAlly(ally, material, { iv: "atk", skill: "pounce", forget: null });
  assert.equal(fused.ivs.atk, 15);
  assert.deepEqual(fused.joinedIvs, ivs);
  const beforeRevival = { ...state, allyPick: null, allies: [] };
  const returned = bringBack(beforeRevival, fused, 0.5);
  assert.ok(returned);
  assert.deepEqual(returned.joinedIvs, ivs);
  assert.equal(returned.name, "こがね");
  returned.exp = 900;
  returned.level = 12;
  returned.role = "tank";
  returned.equipment.weapon = "club";
  returned.skills = [{ id: "pounce", cd: 3, plus: 2 }];

  const profile = registerStock(recorded(beforeRevival), beforeRevival, returned.id);
  assert.deepEqual(profile.stock[0], { id: 1, species: "karatoge", ivs, shiny: true, nushi: true, title: 2, name: "こがね" });
  const start = createGame(42);
  const next = startWithStock(start, profile.stock[0], "support");
  assert.equal(start.allies.length, 0);
  assert.equal(next.allies.length, 1);
  const [mate] = next.allies;
  assert.equal(mate.id, start.nextId);
  assert.equal(next.nextId, start.nextId + 1);
  assert.deepEqual([mate.level, mate.exp, mate.role, mate.fuse], [1, 0, "support", undefined]);
  assert.ok(Object.values(mate.equipment).every((item) => item === null));
  assert.deepEqual(mate.skills, initialSkills(createRng(profile.stock[0].id), mate.species, 1));
  assert.deepEqual([mate.ivs, mate.shiny, mate.nushi, mate.title, mate.name], [ivs, true, true, 2, "こがね"]);
  assert.equal(startWithStock(next, profile.stock[0], "tank"), next, "1体同行済みなら追加しない");
  assert.ok(isSavedGame(JSON.parse(JSON.stringify(next))));
});

function fullStock() {
  let data = emptyExpeditions();
  for (let i = 0; i < EXPEDITIONS.stockLimit; i++) {
    const state = victory(`run-${i}`);
    data = registerStock(recordClear(data, assertClear(state)), state, state.allies[0].id);
  }
  return data;
}

test("同じクリアで登録できるのは1体。満員なら入れ替えの確定でだけ内容を変える", () => {
  const data = fullStock();
  const state = victory("eleventh");
  const finished = recordClear(data, assertClear(state));
  assert.equal(recordClear(finished, assertClear(state)), finished, "同じ冒険の記録を二重に足さない");
  assert.equal(registerStock(finished, state, state.allies[0].id), finished);
  assert.equal(registerStock(finished, state, state.allies[0].id, -1), finished);
  const replaced = registerStock(finished, state, state.allies[0].id, data.stock[1].id);
  assert.equal(replaced.stock.length, EXPEDITIONS.stockLimit);
  assert.deepEqual(replaced.stock.map((entry) => entry.id), [1, 3, 4, 5, 6, 7, 8, 9, 10, 11]);
  assert.ok(isExpeditions(replaced));
  assert.equal(registerStock(replaced, state, state.allies[0].id, data.stock[0].id), replaced);
});

test("持ち出して育てた仲間が倒れても、保存済みストックには手を加えない", () => {
  const state = victory();
  const data = registerStock(recorded(state), state, state.allies[0].id);
  const store = createExpeditionStore(memory());
  assert.equal(store.save(data), true);
  const start = startWithStock(createGame(8), store.load().stock[0], "tank");
  const ally = start.allies[0];
  ally.ivs.atk = 15;
  ally.skills[0].plus = 2;
  hurtParty(start, ally, ally.hp + 1);
  assert.equal(start.allies.length, 0);
  assert.deepEqual(store.load(), data);
  assert.deepEqual(startWithStock(createGame(9), store.load().stock[0], "attacker").allies[0].ivs, ivs);
});

test("ストック由来の仲間は、どの個体値も上がっていなければ選べず、見送ってもLv1と個体値を保つ", () => {
  const first = victory();
  const [recruit] = first.allies;
  assert.equal(stockRegistration([], recruit).kind, "available");
  const data = registerStock(recorded(first), first, recruit.id);
  const store = createExpeditionStore(memory());
  assert.equal(store.save(data), true);
  const [entry] = store.load().stock;
  const state = startWithStock(createGame(8), entry, "tank");
  const [ally] = state.allies;
  assert.equal(ally.stockId, entry.id);
  assert.equal(stockRegistration([entry], ally).kind, "alreadyStocked");
  ally.level = 12;
  ally.ivs.def -= 1;
  assert.equal(stockRegistration([entry], ally).kind, "alreadyStocked");
  state.adventureId = "with-stock";
  state.status = "cleared";

  const flow = createExpeditionFlow({ store, state: () => state, redraw() {}, enabled: true });
  flow.cleared(20);
  const cleared = store.load();
  assert.equal(registerStock(cleared, state, ally.id), cleared);
  assert.equal(flow.view().canRegister, true, "全員が登録不可でも候補画面を開ける");
  flow.open("register");
  flow.pickRegistration(ally.id);
  assert.equal(flow.view().panel?.kind, "register");
  flow.skipRegistration();
  assert.equal(flow.isOpen(), false);
  const saved = store.load();
  assert.deepEqual(saved, cleared);
  assert.deepEqual(saved.stock, data.stock);
  const storedAlly = stockAlly(saved.stock[0]);
  assert.deepEqual([storedAlly.level, storedAlly.ivs], [1, ivs]);
});

test("クリア画面から帰る前に、連れて帰る仲間を選ばせる。断るか選ぶかしたら、もう開かない", () => {
  const state = victory("ask");
  const flow = createExpeditionFlow({ store: createExpeditionStore(memory()), state: () => state, redraw() {}, enabled: true });
  flow.cleared(20);
  assert.equal(flow.askRegistration(), true);
  assert.equal(flow.isRegistering(), true);
  flow.close();
  assert.equal(flow.askRegistration(), true, "Esc で閉じただけなら、もう一度開く");
  flow.skipRegistration();
  assert.equal(flow.askRegistration(), false, "断ったら帰れる");
  flow.cleared(20);
  assert.equal(flow.askRegistration(), true);
  flow.pickRegistration(state.allies[0].id);
  assert.equal(flow.isOpen(), false);
  assert.equal(flow.askRegistration(), false, "連れて帰ったら帰れる");
});

test("更新で上がるのは能力ごとに上限まで。上限より小さい伸びはその分だけ、下がった能力は元のまま", () => {
  assert.equal(EXPEDITIONS.ivGain, 2);
  const stored = { hp: 5, atk: 5, def: 5, spd: 5, luk: 14 };
  const before = { ...stored };
  assert.deepEqual(updatedIvs(stored, { hp: 15, atk: 7, def: 6, spd: 1, luk: 15 }), { hp: 7, atk: 7, def: 6, spd: 5, luk: 15 });
  assert.deepEqual(stored, before, "渡した値は変えない");
  assert.deepEqual(updatedIvs(stored, { hp: 0, atk: 0, def: 0, spd: 0, luk: 0 }), stored);
});

test("個体値が上がったストック由来の仲間は、満員でも同じ枠の個体値だけを更新できる", () => {
  const data = fullStock();
  const [entry] = data.stock;
  const store = createExpeditionStore(memory());
  assert.equal(store.save(data), true);
  const state = startWithStock(createGame(8), entry, "tank");
  const [ally] = state.allies;
  ally.ivs = { ...ivs, atk: 15, def: 0 };
  const improved = { ...ivs, atk: Math.min(15, ivs.atk + EXPEDITIONS.ivGain) };
  ally.level = 12;
  ally.name = "冒険中の名前";
  state.adventureId = "updated-stock";
  state.status = "cleared";
  assert.deepEqual(stockRegistration(data.stock, ally), { kind: "update", id: entry.id, ivs: improved });
  assert.equal(stockRegistration(data.stock.slice(1), ally).kind, "alreadyStocked", "元の枠がなければ新規登録しない");

  const flow = createExpeditionFlow({ store, state: () => state, redraw() {}, enabled: true });
  flow.cleared(20);
  const cleared = store.load();
  assert.equal(registerStock(cleared, state, ally.id, data.stock[1].id), cleared);
  flow.open("register");
  flow.pickRegistration(ally.id);
  assert.equal(flow.isOpen(), false);
  assert.equal(flow.view().clearNotice, EXPEDITION_TEXT.updated);
  assert.equal(flow.view().canRegister, false);
  const saved = store.load();
  assert.deepEqual(saved.stock, [{ ...entry, ivs: improved }, ...data.stock.slice(1)]);
  assert.equal(saved.nextId, data.nextId);
  assert.deepEqual([stockAlly(saved.stock[0]).level, saved.stock[0].ivs], [1, improved]);
});

test("復帰で冒険IDを保ち、旧データは図鑑と途中セーブを独立に読み直せる", () => {
  const storage = memory();
  const state = createGame(12);
  const saved = createStore({ ...SAVE, defaults: null, storage, validate: (v) => v === null || isSavedGame(v) });
  const dex = createStore({ ...DEX_STORE, defaults: emptyDex(), storage, validate: isDex });
  assert.equal(saved.save(state), true);
  const oldDex = { ...emptyDex(), bosses: { ooguro2: { met: 1, defeated: 1, bestTurns: 5 } } };
  assert.equal(dex.save(oldDex), true);
  const dropped = createExpeditionStore(storage);
  assert.deepEqual(dropped.load(), emptyExpeditions());
  assert.deepEqual(saved.load(), state);
  assert.deepEqual(dex.load(), oldDex);
  assert.equal(bossesCleared(oldDex), 1);
  assert.equal(assertClear(victory()).boss, "ooguro");
  const result = retry({ ...state, adventureId: "kept", status: "dead", checkpoint: state });
  assert.equal(result.adventureId, "kept");
  const ally = victory().allies[0];
  delete ally.joinedIvs;
  assert.deepEqual(stockIvs(ally), ivs);
  assert.equal(stockRegistration([], ally).kind, "available", "出自の印がない旧個体も登録できる");
  assert.equal(stockIvs({ ...ally, fuse: 1 }), null, "旧版の合成済み個体の加入時の値は推測しない");
  const legacy = { ...state, allies: [ally], lost: [{ ...ally, fuse: 1 }] };
  assert.ok(isSavedGame(JSON.parse(JSON.stringify(legacy))));
  resumeChoices(legacy);
  assert.deepEqual(stockIvs({ ...legacy.allies[0], fuse: 1, ivs: { ...ivs, atk: 15 } }), ivs);
  assert.equal(legacy.lost[0].joinedIvs, undefined);
});

test("クリア結果の確定、見送り、出発前のクラス選びが画面の操作を通って保存・開始につながる", () => {
  const state = victory();
  const store = createExpeditionStore(memory());
  const sounds = [];
  const flow = createExpeditionFlow({ store, state: () => state, redraw() {}, enabled: true, select: sound => sounds.push(sound) });
  flow.cleared(20);
  flow.cleared(20);
  flow.open("register");
  flow.skipRegistration();
  assert.deepEqual(sounds.splice(0), ["open", "cancel"]);
  assert.equal(store.load().clears.length, 1);
  assert.equal(store.load().stock.length, 0);
  flow.open("register");
  flow.pickRegistration(state.allies[0].id);
  assert.deepEqual(sounds.splice(0), ["open", "join"]);
  assert.equal(store.load().stock.length, 1);
  assert.equal(flow.view().canRegister, false);
  /** @type {import("../src/core/reduce.js").GameState | null} */
  let started = null;
  assert.equal(flow.beforeNew((prepare) => { const fresh = createGame(16); started = prepare ? prepare(fresh) : fresh; return started !== null; }), true);
  flow.pickDeparture(store.load().stock[0].id);
  assert.equal(started, null);
  flow.input({ type: "slot", index: 99 });
  assert.deepEqual(sounds.splice(0), ["blocked"]);
  flow.input({ type: "slot", index: 2 });
  assert.deepEqual(sounds.splice(0), ["classPick"]);
  flow.depart();
  assert.deepEqual(sounds.splice(0), [], "出発の音は title が鳴らす");
  assert.equal(/** @type {import("../src/core/reduce.js").GameState | null} */ (started)?.allies[0].role, "support");
  flow.open("stock");
  flow.inspect(store.load().stock[0].id);
  flow.askFarewell();
  flow.close();
  assert.deepEqual(sounds.splice(0), ["open", "open", "open", "cancel"]);
  assert.equal(store.load().stock.length, 1);
  flow.askFarewell();
  flow.input({ type: "confirm" });
  assert.deepEqual(sounds.splice(0), ["open", "farewell"]);
  assert.equal(store.load().stock.length, 0);
  assert.equal(store.load().clears.length, 1);
});
