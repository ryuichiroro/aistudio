// 実績の効果の ON / OFF（GD 199 章）。
import { test } from "node:test";
import assert from "node:assert/strict";
import { ACHIEVEMENTS, ACHIEVEMENT_STORE } from "../src/data/achievements.js";
import { createAchievements, createAchievementStore } from "../src/input/achievements.js";
import { fromAscii } from "./helpers.js";

const none = { cleared: false, topAlly: false, topTeam: false, nushi: 0, fuse: 0, heroMax: false, allyMax: false };
const ALL = ACHIEVEMENTS.map((a) => a.id);

/** @param {object} saved 保存されている達成状態 */
function memory(saved) {
  const data = new Map([[ACHIEVEMENT_STORE.key, JSON.stringify({ v: ACHIEVEMENT_STORE.version, data: saved })]]);
  return { getItem: (/** @type {string} */ key) => data.get(key) ?? null, setItem: (/** @type {string} */ key, /** @type {string} */ value) => data.set(key, value) };
}
/** @param {ReturnType<typeof memory>} storage */
const open = (storage, enabled = true) => createAchievements({ store: createAchievementStore(storage), records: none, enabled });
const party = () => fromAscii(["#####", "#@M.#", "#####"]);
/** 今効いている効果 @param {ReturnType<typeof createAchievements>} flow @param {import("../src/core/reduce.js").GameState} [state] */
const effects = (flow, state = party()) => {
  const s = flow.equip(state);
  return { rate: s.allyRate ?? 1, mastery: s.allies[0].mastery ?? 1, fuse: s.fuseUp, slots: flow.departSlots(), level: flow.stockLevel() };
};

test("はじめはすべて ON。パッシブを 1 つずつ外せて、読み込み直しても残り、戻せる", () => {
  const storage = memory({ done: ALL });
  const full = effects(open(storage));
  assert.deepEqual(full, { rate: 1.1, mastery: 1.1, fuse: 2, slots: 2, level: 3 });
  for (const [id, change] of /** @type {const} */ ([["topAlly", { rate: 1, mastery: 1 }], ["fuseMaster", { fuse: 1 }], ["fuseExpert", { fuse: 1 }], ["topTeam", { slots: 1 }], ["allyMax", { level: 1 }]])) {
    const flow = open(storage);
    assert.equal(flow.toggle(id), true);
    assert.deepEqual(effects(open(storage)), { ...full, ...change }, id);
    assert.deepEqual(effects(flow, flow.equip(party())), { ...full, ...change });
    assert.deepEqual(flow.done(), ALL, "達成は消えない");
    assert.equal(flow.toggle(id), true);
    assert.deepEqual(effects(open(storage)), full);
  }
});

test("すでに極意が効いている冒険の続きでも、外すと仲間から外れる", () => {
  const flow = open(memory({ done: ALL }));
  const running = flow.equip(party());
  flow.toggle("topAlly");
  assert.deepEqual([effects(flow, running).rate, effects(flow, running).mastery], [1, 1]);
  assert.equal(flow.check(flow.equip(running)).allyRate, undefined, "ターンが進んでも戻らない");
});

test("ダンジョン・称号・未達成のものは選べない。開発用の冒険では変えられない", () => {
  const flow = open(memory({ done: ["firstClear", "heroMax", "topAlly"] }));
  for (const id of ["firstClear", "heroMax", "topTeam", "unknown"]) assert.equal(flow.toggle(id), false, id);
  assert.deepEqual(flow.off(), []);
  assert.equal(open(memory({ done: ALL }), false).toggle("topAlly"), false);
});

test("ぬしの数などで保存し直しても OFF は残り、壊れた off は無視して達成を失わない", () => {
  const storage = memory({ done: ["topAlly"], off: ["topAlly"] });
  const state = party();
  open(storage).check({ ...state, events: [{ kind: "recruit", at: { x: 1, y: 1 }, nushi: true }] });
  assert.deepEqual(open(storage).off(), ["topAlly"]);
  for (const off of [3, null, "topAlly", [1]]) {
    const flow = open(memory({ done: ["topAlly", "firstClear"], off }));
    assert.deepEqual([flow.done(), flow.off()], [["topAlly", "firstClear"], []]);
  }
  const odd = open(memory({ done: ["firstClear"], off: ["firstClear"] }));
  assert.equal(odd.dungeons().length, 2, "ダンジョンは OFF にならない");
});
