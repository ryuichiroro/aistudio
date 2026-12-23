import assert from "node:assert/strict";
import { test } from "node:test";
import { newAchievements, openDungeons, recordsOf } from "../src/core/achievements.js";
import { allyOrderStatus, reorderAllies } from "../src/core/ally-order.js";
import { damageEnemy } from "../src/core/actions.js";
import { emptyDex } from "../src/core/dex.js";
import { emptyExpeditions } from "../src/core/expeditions.js";
import { createGame } from "../src/core/reduce.js";
import { createRng } from "@kit/rng";
import { fromAscii } from "./helpers.js";
import { ACHIEVEMENTS, ACHIEVEMENT_STORE, ACHIEVEMENT_TEXT, ALLY_ORDER_ID } from "../src/data/achievements.js";
import { dungeonById } from "../src/data/dungeons.js";
import { LEVEL, SAVE } from "../src/data/rules.js";
import { createAchievements, createAchievementStore } from "../src/input/achievements.js";
import { createEnding } from "../src/input/ending.js";
import { createRunSave } from "../src/input/run-save.js";
import { runAchievementSummary } from "../src/ui/achievements.js";

const none = { cleared: false, topAlly: false, topTeam: false, nushi: 0, fuse: 0, heroMax: false, allyMax: false };
const LOG = "実績『初踏破』を達成！ 強敵ダンジョンが解放された";

/** @param {string} [raw] 最初から入っている保存データ */
function memory(raw) {
  const data = new Map(raw === undefined ? [] : [[ACHIEVEMENT_STORE.key, raw]]);
  return { data, getItem: (/** @type {string} */ key) => data.get(key) ?? null, setItem: (/** @type {string} */ key, /** @type {string} */ value) => data.set(key, value) };
}

/** 大ボスを実際に倒してクリアした state（既定は仲間 1 体と一緒。ひとりのクリアは solo-clear.test.js） @param {import("../src/core/reduce.js").GameState} [state] */
function victory(state = fromAscii(["#####", "#@BM#", "#####"])) {
  const boss = state.monsters[0];
  Object.assign(boss, { species: "ooguro2", gate: 99 }); // 変身も HP の関門も済んだあと
  damageEnemy(state, createRng(1), boss, 9999, state.player);
  assert.equal(state.status, "cleared");
  return state;
}

test("仲間2人でクリアしても、持ち帰り候補を含めて隊列の指揮者を達成することはない", () => {
  const flow = createAchievements({ store: createAchievementStore(memory()), records: none, enabled: true });
  const cleared = victory(fromAscii(["######", "#@BMU#", "######"]));
  const [candidate] = fromAscii(["###", "#K#", "###"]).allies;
  flow.check({ ...cleared, bossMate: { ...candidate, id: 102 } });
  assert.equal(allyOrderStatus(flow.done(), 2), "locked");
  assert.ok(!flow.done().includes(ALLY_ORDER_ID));
});

test("仲間3人のうち1人のHPが0でクリアすると隊列の指揮者を達成しない", () => {
  const flow = createAchievements({ store: createAchievementStore(memory()), records: none, enabled: true });
  const run = fromAscii(["#######", "#@BMUK#", "#######"]);
  run.allies[2].hp = 0;
  const cleared = victory(run);
  cleared.allies[2].hp = 1;
  flow.check(cleared);
  assert.ok(!flow.done().includes(ALLY_ORDER_ID));
});

test("仲間3人が全員生存してクリアすると隊列の指揮者を達成して順番変更を解放する", () => {
  const flow = createAchievements({ store: createAchievementStore(memory()), records: none, enabled: true });
  const run = fromAscii(["#######", "#@BMUK#", "#######"]);
  run.allies[2].hp = 1;
  flow.check(run);
  assert.equal(allyOrderStatus(flow.done(), 3), "locked");
  flow.check(victory(run));
  assert.ok(flow.earned().includes(ALLY_ORDER_ID));
  assert.equal(allyOrderStatus(flow.done(), 3), "ready");
});

test("再読み込み後も仲間の並び順と隊列の指揮者による解放を維持する", () => {
  const storage = memory();
  const flow = createAchievements({ store: createAchievementStore(storage), records: none, enabled: true });
  flow.check(victory(fromAscii(["#######", "#@BMUK#", "#######"])));
  const run = fromAscii(["#######", "#@.MUK#", "#######"]);
  const [first, middle, last] = run.allies.map((a) => a.id);
  const ordered = reorderAllies(run, flow.done(), [last, middle, first]);
  createRunSave(true, storage).save(ordered, []);

  const { saved } = createRunSave(true, storage).load();
  assert.ok(saved);
  assert.deepEqual(saved.allies.map((a) => a.id), [last, middle, first]);
  const again = createAchievements({ store: createAchievementStore(storage), records: none, enabled: true });
  assert.equal(allyOrderStatus(again.done(), saved.allies.length, saved), "ready");
});

test("クリアで初踏破を達成してログに出し、二度は知らせない。再読み込みしても達成済みのまま", () => {
  const storage = memory();
  const flow = createAchievements({ store: createAchievementStore(storage), records: none, enabled: true });
  assert.deepEqual(flow.dungeons().map((d) => d.id), ["normal"]);
  const cleared = victory();
  const after = flow.check(cleared);
  assert.equal(after.log.at(-1), LOG);
  assert.ok(!cleared.log.includes(LOG), "渡した state は変えない");
  assert.deepEqual(flow.dungeons().map((d) => d.id), ["normal", "hard"]);
  assert.equal(flow.check(cleared), cleared);
  const again = createAchievements({ store: createAchievementStore(storage), records: none, enabled: true });
  assert.equal(again.check(cleared), cleared);
  assert.equal(again.dungeons().length, 2);
  assert.notEqual(ACHIEVEMENT_STORE.key, SAVE.key);
});

test("達成した瞬間に 1 度だけ知らせる。起動時に満たしていた分は知らせない", () => {
  /** @type {string[][]} */
  const told = [];
  const onEarned = (/** @type {readonly string[]} */ ids) => { told.push([...ids]); };
  const flow = createAchievements({ store: createAchievementStore(memory()), records: none, enabled: true, onEarned });
  const cleared = victory();
  flow.check(flow.check(cleared));
  assert.deepEqual(told, [["firstClear"]]);
  createAchievements({ store: createAchievementStore(memory()), records: { ...none, cleared: true }, enabled: true, onEarned }).check(cleared);
  assert.equal(told.length, 1);
});

test("ゲームオーバーや、大ボス以外の撃破では達成しない", () => {
  const flow = createAchievements({ store: createAchievementStore(memory()), records: none, enabled: true });
  /** @type {import("../src/core/reduce.js").GameState} */
  const dead = { ...createGame(1), status: "dead", events: [{ kind: "defeat", at: { x: 1, y: 1 }, id: 3, boss: false }] };
  assert.equal(flow.check(dead), dead);
  assert.equal(flow.dungeons().length, 1);
});

test("既存の踏破記録（クリア記録・ハイスコア・図鑑のどれか）があれば、知らせずに達成済みになる", () => {
  const clear = { run: "a", at: 1, boss: null, level: 5, turns: 10, time: null, seed: 1, party: [], equipment: [] };
  const score = { score: 1, floor: 5, level: 5, kills: 1, recruits: 0, cleared: true, seed: 1 };
  assert.deepEqual(newAchievements([], recordsOf(emptyExpeditions(), [{ ...score, cleared: false }], emptyDex()), []), ["secondFloor", "lastFloor"]);
  for (const records of [
    recordsOf({ ...emptyExpeditions(), clears: [clear] }, [], emptyDex()),
    recordsOf(emptyExpeditions(), [score], emptyDex()),
    recordsOf(emptyExpeditions(), [], { ...emptyDex(), bosses: { ooguro2: { met: 1, defeated: 1, bestTurns: 5 } } }),
  ]) {
    const expected = records.bossKinds ? ["secondFloor", "lastFloor", "firstClear", "bossMonsters1"] : ["secondFloor", "lastFloor", "firstClear"];
    assert.deepEqual(newAchievements([], records, []), expected);
    assert.deepEqual(newAchievements([], records, expected), []);
    const flow = createAchievements({ store: createAchievementStore(memory()), records, enabled: true });
    assert.equal(flow.dungeons().length, 2);
    const cleared = victory();
    const equipped = flow.equip(cleared);
    assert.equal(equipped.bossUnlock, records.bossKinds || undefined);
    assert.equal(flow.check(equipped), equipped);
  }
});

test("壊れた保存データでも落ちず、記録から達成状態を作り直す。知らない id は無視する", () => {
  for (const raw of ["{", "null", "[]", '{"v":1}', '{"v":1,"data":null}', '{"v":1,"data":{"done":3}}', '{"v":1,"data":{"done":[1]}}']) {
    assert.equal(createAchievements({ store: createAchievementStore(memory(raw)), records: none, enabled: true }).dungeons().length, 1, raw);
    assert.equal(createAchievements({ store: createAchievementStore(memory(raw)), records: { ...none, cleared: true }, enabled: true }).dungeons().length, 2, raw);
  }
  assert.equal(openDungeons(["unknown"]).length, 1);
});

test("開発用の冒険では達成も保存もしない", () => {
  const storage = memory();
  const flow = createAchievements({ store: createAchievementStore(storage), records: { ...none, cleared: true }, enabled: false });
  const cleared = victory();
  assert.equal(flow.check(cleared), cleared);
  assert.equal(storage.data.size, 0);
});

test("実績の id は重ならない", () => {
  assert.equal(new Set(ACHIEVEMENTS.map((a) => a.id)).size, ACHIEVEMENTS.length);
});

/** @param {import("../src/core/reduce.js").GameState} initial @param {ReturnType<typeof createAchievements>} achievements @param {ReturnType<typeof createRunSave>} [saves] */
function endFlow(initial, achievements, saves) {
  let state = initial;
  let titleVisits = 0;
  /** @type {Parameters<typeof createEnding>[0]["view"]} */
  const view = { retry: false, runTime: null, highScores: [], lastRank: -1 };
  const end = createEnding({
    view, state: () => state, setState: (next) => { state = next; }, save: (next) => saves?.save(next, achievements.earned()), redraw: () => {},
    clock: { seconds: () => 10, finish: () => 12 }, scores: null, earned: achievements.earned,
  });
  return { view, end, state: () => state, confirm: () => end.confirm(() => { titleVisits++; }), titleVisits: () => titleVisits };
}

test("クリア結果のあとに今回の実績だけを出し、閉じるとタイトルへ戻る", () => {
  const store = createAchievementStore(memory());
  const achievements = createAchievements({ store, records: none, enabled: true });
  const previous = createGame(1);
  achievements.check({ ...previous, player: { ...previous.player, level: LEVEL.maxLevel } });
  achievements.begin(false);
  const cleared = achievements.check(victory());
  assert.deepEqual(store.load().done, ["heroMax", "firstClear"]);
  const flow = endFlow(cleared, achievements);
  flow.end.ended();
  assert.equal(flow.view.runTime, 12);
  assert.ok(!flow.view.achievementSummaryOpen);
  flow.confirm();
  assert.equal(flow.view.achievementSummaryOpen, true);
  assert.deepEqual(flow.view.achievementSummary, [{ name: "初踏破", reward: `【ダンジョン解放】${ACHIEVEMENT_TEXT.dungeon(dungeonById("hard").name, dungeonById("hard").note)}` }]);
  assert.equal(flow.titleVisits(), 0);
  flow.confirm();
  assert.equal(flow.titleVisits(), 1);
  achievements.begin(false);
  assert.deepEqual(achievements.earned(), []);
});

test("今回の実績が 0 件ならクリア結果・ゲームオーバーから直接タイトルへ戻る", () => {
  const achievements = createAchievements({ store: createAchievementStore(memory()), records: { ...none, cleared: true }, enabled: true });
  assert.equal(runAchievementSummary([]), null);
  for (const state of [victory(), { ...createGame(1), status: /** @type {const} */ ("dead") }]) {
    const flow = endFlow(achievements.check(state), achievements);
    flow.end.ended();
    flow.confirm();
    assert.ok(!flow.view.achievementSummaryOpen);
    assert.equal(flow.titleVisits(), 1);
  }
});

test("道しるべより後に獲得した実績も、続きから再開してゲームオーバーになると表示される", () => {
  const storage = memory();
  const store = createAchievementStore(storage);
  const saves = createRunSave(true, storage);
  const achievements = createAchievements({ store, records: none, enabled: true });
  const { checkpoint: _, ...checkpoint } = createGame(1);
  const state = achievements.check({
    ...checkpoint, checkpoint, status: "dead", player: { ...checkpoint.player, level: LEVEL.maxLevel },
  });
  const first = endFlow(state, achievements, saves);
  first.end.ended();
  assert.equal(first.view.retry, true);
  first.confirm();
  assert.equal(first.state().status, "playing");
  assert.ok(first.state().player.level < LEVEL.maxLevel);
  const { saved, runIds } = createRunSave(true, storage).load();
  assert.ok(saved);
  assert.deepEqual(runIds, ["heroMax"]);
  const resumed = createAchievements({ store, records: none, enabled: true, runIds });
  resumed.begin(true);
  const flow = endFlow({ ...saved, status: "dead" }, resumed);
  flow.end.ended();
  flow.confirm();
  assert.equal(flow.view.achievementSummaryOpen, true);
  assert.deepEqual(flow.view.achievementSummary, [{ name: "極めし者", reward: "【称号】主人公に称号『極めし者』が付く", title: { id: "heroMax", title: "極めし者" } }]);
});

test("獲得した実績を複数表示し、未知の id や同じ実績が重複していても行を増やさない", () => {
  assert.deepEqual(runAchievementSummary(["heroMax", "firstClear", "firstClear", "unknown"]), [
    { name: "初踏破", reward: `【ダンジョン解放】${ACHIEVEMENT_TEXT.dungeon(dungeonById("hard").name, dungeonById("hard").note)}` },
    { name: "極めし者", reward: "【称号】主人公に称号『極めし者』が付く", title: { id: "heroMax", title: "極めし者" } },
  ]);
});
