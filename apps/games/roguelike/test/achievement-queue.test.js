// 達成バナー（GD 197 章）: 順番・待つ条件・残り時間と、起動時の達成では出ないこと。
import assert from "node:assert/strict";
import { test } from "node:test";
import { NO_CHEER, addCheers, cheerFirst, cheerPending, closeCheer, omenShown, stepCheers } from "../src/ui/achievement-queue.js";
import { createAchievements, createAchievementStore } from "../src/input/achievements.js";
import { cheerRow } from "../src/ui/achievements.js";
import { ACHIEVEMENTS, ACHIEVEMENT_CHEER } from "../src/data/achievements.js";
import { reduce } from "../src/core/reduce.js";
import { fromAscii } from "./helpers.js";

const SHOW = ACHIEVEMENT_CHEER.showMs, OPEN = { blocked: false, ended: false }, WINDOW = { blocked: true, ended: false };
const memory = () => { /** @type {Map<string, string>} */ const m = new Map(); return { getItem: (/** @type {string} */ k) => m.get(k) ?? null, setItem: (/** @type {string} */ k, /** @type {string} */ v) => void m.set(k, v) }; };
const none = { cleared: false, topAlly: false, topTeam: false, nushi: 0, fuse: 0, heroMax: false, allyMax: false };

/** 100ms ずつ進め、出た順の id を集める @param {import("../src/ui/achievement-queue.js").CheerState} s @param {number} ms */
function run(s, ms, view = OPEN) {
  /** @type {string[]} */
  const shown = [];
  for (let t = 0; t < ms; t += 100) {
    const next = stepCheers(s, view, 100, SHOW);
    if (next.active && next.active.id !== s.active?.id) shown.push(next.active.id);
    s = next;
  }
  return { s, shown };
}

test("1 つの達成は 1 回だけ、2 つ同時なら順番に 2 回出て、約 3 秒で消える", () => {
  assert.equal(SHOW, 3000);
  const one = run(addCheers(NO_CHEER, ["a"]), 10000);
  assert.deepEqual([one.shown, one.s], [["a"], NO_CHEER]);
  const s = addCheers(NO_CHEER, ["a", "b"]);
  assert.deepEqual(run(s, SHOW).shown, ["a"], "重ねない");
  assert.deepEqual(run(s, 10000).shown, ["a", "b"]);
  const first = run(s, 100).s;
  assert.deepEqual(addCheers(first, ["a", "b", "c"]).queue, ["b", "c"], "出している・待っている id は足さない");
  assert.deepEqual(run(closeCheer(first), 100).shown, ["b"], "押して閉じると次が出る");
});

test("窓が開いている間は出ず、閉じると出る。途中で開いたら残り時間が止まる。冒険の終わりには捨てる", () => {
  const wait = run(addCheers(NO_CHEER, ["a"]), 20000, WINDOW);
  assert.deepEqual(wait.shown, []);
  assert.deepEqual(run(wait.s, 100).shown, ["a"]);
  const half = run(wait.s, SHOW / 2).s;
  const paused = run(half, 20000, WINDOW);
  assert.deepEqual([paused.s, paused.shown], [half, []]);
  assert.deepEqual(run(paused.s, 10000).shown, [], "閉じても出し直さない");
  assert.deepEqual(stepCheers(addCheers(half, ["b"]), { blocked: true, ended: true }, 100, SHOW), NO_CHEER);
});

test("起動時に記録から達成済みになった実績では知らせず、冒険中の達成だけを知らせる", () => {
  /** @type {string[]} */
  const told = [];
  const make = (/** @type {typeof none} */ records) => createAchievements({ store: createAchievementStore(memory()), records, enabled: true, onEarned: (ids) => told.push(...ids) });
  assert.ok(make({ ...none, cleared: true }).done().includes("firstClear"));
  assert.deepEqual(told, []);
  const a = make(none);
  const state = fromAscii(["####", "#@.#", "####"]);
  const joined = { ...state, events: /** @type {typeof state.events} */ ([{ kind: "recruit", at: { x: 2, y: 1 }, id: 9 }]) };
  a.check(joined);
  a.check(joined);
  assert.deepEqual(told, ["firstRecruit"], "同じ実績は 1 回だけ知らせる");
});

test("バナーの順番待ちはゲームの state に触れず、同じ操作の結果は変わらない", () => {
  const start = fromAscii(["#####", "#@..#", "#####"]), before = JSON.stringify(start);
  const plain = reduce(start, { type: "move", dir: "e" });
  let s = addCheers(NO_CHEER, ["a", "b"]);
  s = stepCheers(s, OPEN, 100, SHOW);
  assert.ok(s.active);
  assert.deepEqual(reduce(start, { type: "move", dir: "e" }), plain);
  assert.equal(JSON.stringify(start), before);
});

test("クラスの解放: バナーが残っている間だけ選択を待たせる。ふつうのクラス選びやスキルの選択は待たせない", () => {
  const s = fromAscii(["######", "#@M..#", "######"]);
  const at = (/** @type {any} */ allyPick) => ({ ...s, allyPick });
  const unlock = at({ who: s.allies[0].id, kind: "class", unlock: true });
  let cheers = addCheers(NO_CHEER, ["firstRecruit", "fullParty"]);
  assert.equal(cheerFirst(unlock, cheerPending(cheers)), true);
  cheers = closeCheer(run(cheers, 100).s);
  assert.equal(cheerFirst(unlock, cheerPending(cheers)), true, "次の 1 件が残っている");
  cheers = closeCheer(run(cheers, 100).s);
  assert.equal(cheerFirst(unlock, cheerPending(cheers)), false);
  assert.equal(cheerFirst(at({ who: s.allies[0].id, kind: "class" }), true), false);
  assert.equal(cheerFirst(at({ who: s.allies[0].id, kind: "skill", options: [] }), true), false);
  assert.equal(cheerFirst({ ...unlock, status: "dead" }, true), false);
});

test("敵の予告が出ている間は待つ", () => {
  const s = fromAscii(["#####", "#@.m#", "#####"]);
  assert.equal(omenShown(s), false);
  s.monsters[0].omen = { cells: [{ x: 2, y: 1 }], turn: s.turn };
  assert.equal(omenShown(s), true);
});

test("すべての実績が、名前と同じ形のごほうびを持ってバナーに出る", () => {
  for (const a of ACHIEVEMENTS) {
    const row = cheerRow(a.id);
    assert.equal(row?.name, a.name);
    assert.ok(row?.reward || row?.title, a.id);
    if (row?.reward) assert.match(row.reward, /^【.+】./, a.id);
    assert.ok((row?.reward ?? "").length <= 60, `${a.id}: 盤面を隠す長さ`);
  }
});
