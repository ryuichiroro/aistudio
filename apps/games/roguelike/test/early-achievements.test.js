import assert from "node:assert/strict";
import { test } from "node:test";
import { createRng } from "@kit/rng";
import { recordsOf, withPerks } from "../src/core/achievements.js";
import { damageEnemy, enemyAttack, hurtParty } from "../src/core/actions.js";
import { emptyDex } from "../src/core/dex.js";
import { emptyExpeditions, startWithStock } from "../src/core/expeditions.js";
import { scoreEntry } from "../src/core/highscores.js";
import { createGame, reduce } from "../src/core/reduce.js";
import { bringBack } from "../src/core/revive.js";
import { ACHIEVEMENTS, ACHIEVEMENT_STORE } from "../src/data/achievements.js";
import { createAchievements, createAchievementStore } from "../src/input/achievements.js";
import { createEnding } from "../src/input/ending.js";
import { createRunSave } from "../src/input/run-save.js";
import { achievementRows, runAchievementSummary } from "../src/ui/achievements.js";
import { fromAscii, onOpenStairs } from "./helpers.js";

const ids = ["firstRecruit", "firstGuard", "secondFloor", "fullParty", "allySupport"];
const ivs = { hp: 0, atk: 0, def: 0, spd: 0, luk: 0 };
const offer = { species: "karatoge", level: 1, ivs, shiny: false, x: 4, y: 1, skills: [] };
const emptyRecords = () => recordsOf(emptyExpeditions(), [], emptyDex());

function memory() {
  const data = new Map();
  return { getItem: (key) => data.get(key) ?? null, setItem: (key, value) => data.set(key, value) };
}

function assertEarned(before, after, id) {
  const store = createAchievementStore(memory());
  const notices = [];
  const flow = createAchievements({ store, records: emptyRecords(), enabled: true, onEarned: (fresh) => notices.push(...fresh) });
  flow.check(before);
  assert.ok(!flow.done().includes(id));
  const reached = flow.check(after);
  const achievement = ACHIEVEMENTS.find((a) => a.id === id);
  assert.ok(reached.log.includes(achievement.log));
  assert.ok(store.load().done.includes(id));
  assert.equal(flow.check(reached), reached);
  flow.check({ ...reached, events: [], status: "dead" });
  assert.equal(notices.filter((known) => known === id).length, 1);
  assert.ok(store.load().done.includes(id), "ゲームオーバーになっても残る");
  assert.ok(runAchievementSummary(flow.earned()).some((row) => row.name === achievement.name));
}

function kill(state, monster) {
  damageEnemy(state, createRng(1), monster, 9999, state.player);
  return state;
}

test("申し出を受けた瞬間に最初の仲間の実績。同行だけや断ったときは未達成", () => {
  const base = fromAscii(["########", "#@.....#", "#......#", "########"]);
  const traveling = startWithStock(base, { ...offer, id: 1, name: "" }, "attacker");
  const pending = { ...traveling, offer };
  assert.equal(traveling.allies.length, 1);
  assertEarned(reduce(pending, { type: "recruit", accept: false }), reduce(pending, { type: "recruit", accept: true }), "firstRecruit");
});

test("1階の封印を守る敵だけが対象で、分裂すると最後の1体で達成する", () => {
  const room = { x: 3, y: 1, w: 3, h: 1 };
  const guard = () => {
    const s = fromAscii(["#########", "#@mmmmm.#", "#########"]);
    for (const m of s.monsters.slice(3)) m.home = room;
    s.monsters[1].nushi = true;
    s.monsters[2].lair = room;
    return s;
  };
  const before = guard();
  for (const m of before.monsters.slice(0, 4)) kill(before, m);
  assert.equal(before.monsters.length, 1);
  const after = structuredClone(before);
  kill(after, after.monsters[0]);
  assert.equal(after.monsters.length, 0);
  assertEarned(before, after, "firstGuard");
  const secondFloor = { ...guard(), floor: 2 };
  for (const m of [...secondFloor.monsters]) kill(secondFloor, m);
  const flow = createAchievements({ store: createAchievementStore(memory()), records: emptyRecords(), enabled: true });
  flow.check(secondFloor);
  assert.ok(!flow.done().includes("firstGuard"));
});

test("階段に立っているだけでは未達成で、降りて2階に着くと達成する", () => {
  const before = onOpenStairs(createGame(7));
  const after = reduce(before, { type: "descend" });
  assert.equal(after.floor, 2);
  assertEarned(before, after, "secondFloor");
});

test("連れて帰った仲間だけでは2体。3体目を冒険中に迎えると達成する", () => {
  const base = fromAscii(["########", "#@.....#", "#......#", "########"]);
  const one = startWithStock(base, { ...offer, id: 1, name: "" }, "attacker", 2);
  const two = startWithStock(one, { ...offer, id: 2, name: "" }, "tank", 2);
  assert.equal(two.allies.length, 2);
  const after = reduce({ ...two, offer }, { type: "recruit", accept: true });
  assert.equal(after.allies.length, 3);
  assertEarned(two, after, "fullParty");
});

test("同じ手で復活して3体がそろい、その手に1体倒れた場合も達成する", () => {
  const two = fromAscii(["########", "#@MU...#", "#......#", "########"]);
  const after = structuredClone(two);
  const returning = fromAscii(["#####", "#@K.#", "#####"]).allies[0];
  returning.id = 200;
  assert.ok(bringBack(after, returning, 1));
  hurtParty(after, after.allies[1], 9999);
  assert.equal(after.allies.length, 2);
  assertEarned(two, after, "fullParty");
});

test("同じ列にいても敵が攻撃しただけでは足りず、味方越しの攻撃で援護を達成する", () => {
  const before = fromAscii(["########", "#M@m...#", "########"]);
  const enemy = structuredClone(before);
  enemyAttack(enemy, createRng(1), enemy.monsters[0], enemy.player);
  assert.ok(enemy.events.some((e) => e.kind === "attack"));
  const after = reduce(before, { type: "wait" });
  assert.ok(after.events.some((e) => e.kind === "attack" && e.allySupport));
  assertEarned(enemy, after, "allySupport");
});

test("起動時は確実な旧記録だけを復元し、通知や今回の実績には混ぜない", () => {
  const storage = memory();
  storage.setItem(ACHIEVEMENT_STORE.key, JSON.stringify({ v: 1, data: { done: ["firstClear"] } }));
  const old = reduce(onOpenStairs(createGame(7)), { type: "descend" });
  old.recruits = 1;
  const saver = createRunSave(true, storage);
  saver.save(old, []);
  const { saved, runIds } = saver.load();
  assert.deepEqual([saved.floor, saved.seed, saved.recruits, runIds], [2, 7, 1, []]);
  const dex = { ...emptyDex(), bosses: { wakaremochi: { met: 1, defeated: 1, bestTurns: 10 } } };
  const archived = { run: "old", at: 1, boss: null, level: 3, turns: 120, time: null, seed: 12,
    party: ["モコリ", "ツノウサ", "カラトゲ"].map((name) => ({ name, equipment: [] })), equipment: [] };
  const store = createAchievementStore(storage);
  const records = recordsOf({ ...emptyExpeditions(), clears: [archived] }, [], dex, saved);
  const flow = createAchievements({ store, records, enabled: true, runIds, onEarned: () => assert.fail("読み込みで通知しない") });
  assert.deepEqual(flow.done(), ["firstClear", ...ids.slice(0, 4), "lastFloor"]);
  assert.deepEqual(store.load().done, flow.done());
  assert.deepEqual(flow.earned(), []);
  assert.deepEqual(flow.equip(saved).log, saved.log);
  assert.equal(flow.equip(saved).heroTitle, "深層の探索者");
  assert.equal(withPerks(saved, [...flow.done(), "heroMax"]).heroTitle, "極めし者");

  const uncertain = createAchievements({ store: createAchievementStore(memory()), enabled: true,
    records: recordsOf(emptyExpeditions(), [{ ...scoreEntry(old), recruits: 0 }], { ...emptyDex(), bosses: { yobigane: { met: 2, defeated: 1, bestTurns: 3 } } }) });
  assert.deepEqual(uncertain.done(), ["secondFloor"], "到着や2階の中ボスだけでは1階の撃破も加入も分からない");
});

test("実績画面の先頭5件は未達成でも条件が見え、倒れたあとの画面に今回の称号が出る", () => {
  const rows = achievementRows([]).slice(0, 5);
  assert.deepEqual(rows.map((row) => row.id), ids);
  assert.ok(rows.every((row) => !row.done && row.condition));
  const store = createAchievementStore(memory());
  const flow = createAchievements({ store, records: emptyRecords(), enabled: true });
  const base = fromAscii(["########", "#@.....#", "########"]);
  let state = flow.check(reduce({ ...base, offer }, { type: "recruit", accept: true }));
  state = reduce(state, { type: "allyPick", index: 0 });
  state = flow.check(reduce({ ...state, player: { ...state.player, hp: 1, satiety: 0 } }, { type: "wait" }));
  assert.equal(state.status, "dead");
  const view = { retry: false, runTime: null, highScores: [], lastRank: -1 };
  const end = createEnding({ view, state: () => state, setState: (s) => { state = s; }, redraw() {}, save() {},
    clock: { seconds: () => 10, finish: () => 10 }, scores: null, earned: flow.earned });
  end.ended();
  end.confirm(() => assert.fail("実績があればタイトルに戻る前に表示する"));
  assert.equal(view.achievementSummaryOpen, true);
  assert.deepEqual(view.achievementSummary, [{ name: "はじめての仲間", reward: "【称号】主人公に称号『見習いテイマー』が付く", title: { id: "firstRecruit", title: "見習いテイマー" } }]);
  assert.ok(store.load().done.includes("firstRecruit"));
});

test("先に実績を達成済みでも同じシードと操作なら戦闘、階、乱数は同じ", () => {
  function play(initial, actions, done) {
    const store = createAchievementStore(memory());
    store.save({ done });
    const flow = createAchievements({ store, records: emptyRecords(), enabled: true });
    let state = flow.equip(initial);
    return actions.map((action) => {
      const next = reduce(state, action);
      if (next !== state) state = flow.check(next);
      const { heroTitle: _, log: __, logged: ___, ...mechanics } = state;
      return mechanics;
    });
  }
  const battle = fromAscii(["########", "#M@m...#", "########"], { rngState: 87 });
  const fight = [{ type: "wait" }, { type: "attack", dir: "e" }, { type: "wait" }];
  const plain = play(battle, fight, []);
  assert.ok(plain[0].events.some((e) => e.kind === "attack" && e.allySupport));
  assert.deepEqual(play(battle, fight, ids), plain);
  const stairs = onOpenStairs(createGame(87));
  const descend = [{ type: "descend" }, { type: "wait" }];
  const floors = play(stairs, descend, []);
  assert.equal(floors[0].floor, 2);
  assert.deepEqual(play(stairs, descend, ids), floors);
});
