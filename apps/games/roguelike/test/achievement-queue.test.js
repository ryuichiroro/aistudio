// 達成バナー（GD 197 章）: 順番・待つ条件・閉じるまで残ることと、起動時の達成では出ないこと。キーとの組み合わせは cheer-close.test.js。
import assert from "node:assert/strict";
import { test } from "node:test";
import { NO_CHEER, addCheers, cheerFirst, cheerPending, closeCheer, omenShown, stepCheers } from "../src/ui/achievement-queue.js";
import { createAchievements, createAchievementStore } from "../src/input/achievements.js";
import { cheerRow } from "../src/ui/achievements.js";
import { ACHIEVEMENTS } from "../src/data/achievements.js";
import { fromAscii } from "./helpers.js";

const OPEN = { blocked: false, ended: false }, WINDOW = { blocked: true, ended: false };
const memory = () => { /** @type {Map<string, string>} */ const m = new Map(); return { getItem: (/** @type {string} */ k) => m.get(k) ?? null, setItem: (/** @type {string} */ k, /** @type {string} */ v) => void m.set(k, v) }; };
const none = { cleared: false, topAlly: false, topTeam: false, nushi: 0, fuse: 0, heroMax: false, allyMax: false };

/** 100ms ずつ進め、出た順の id を集める @param {import("../src/ui/achievement-queue.js").CheerState} s @param {number} ms */
function run(s, ms, view = OPEN) {
  /** @type {string[]} */
  const shown = [];
  for (let t = 0; t < ms; t += 100) {
    const next = stepCheers(s, view, 100);
    if (next.active && next.active.id !== s.active?.id) shown.push(next.active.id);
    s = next;
  }
  return { s, shown };
}

test("時間がたっても消えず、閉じると次が 1 件ずつ出る。閉じたものは二度と出ない", () => {
  const one = run(addCheers(NO_CHEER, ["a"]), 600000);
  assert.deepEqual([one.shown, one.s.active?.id], [["a"], "a"]);
  const s = run(addCheers(NO_CHEER, ["a", "b"]), 600000);
  assert.deepEqual([s.shown, s.s.queue], [["a"], ["b"]], "重ねない");
  assert.deepEqual(addCheers(s.s, ["a", "b", "c"]).queue, ["b", "c"], "出している・待っている id は足さない");
  const second = closeCheer(s.s);
  assert.deepEqual([second.active?.id, second.queue], ["b", []]);
  assert.deepEqual(run(second, 600000).shown, []);
  assert.deepEqual(run(closeCheer(second), 600000), { s: NO_CHEER, shown: [] });
});

test("窓が開いている間は出ず、閉じると出る。途中で開いても同じ 1 件のまま。冒険の終わりには捨てる", () => {
  const wait = run(addCheers(NO_CHEER, ["a"]), 20000, WINDOW);
  assert.deepEqual(wait.shown, []);
  const open = run(wait.s, 100);
  assert.deepEqual(open.shown, ["a"]);
  assert.deepEqual(run(open.s, 20000, WINDOW), { s: open.s, shown: [] });
  assert.deepEqual(stepCheers(addCheers(open.s, ["b"]), { blocked: true, ended: true }, 100), NO_CHEER);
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
