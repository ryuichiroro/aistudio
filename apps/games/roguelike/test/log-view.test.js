// ログの見せ方（GD 228 章）: 直前の行動で増えた行、同じ文のまとめ、入りきらないときに残す行。
import assert from "node:assert/strict";
import { afterEach, beforeEach, test } from "node:test";
import { logCount, pushLog } from "../src/core/log.js";
import { createGame, reduce } from "../src/core/reduce.js";
import { isSavedGame } from "../src/core/save.js";
import { ALLY_DANGER_TEXT } from "../src/data/ally-danger.js";
import { LOG_TEXT } from "../src/data/log-view.js";
import { LORD_TEXT } from "../src/data/lords.js";
import { MESSAGES } from "../src/data/messages.js";
import { createLogView, freshCount, latestRows, logRows } from "../src/ui/log-view.js";
import { El, installDom, removeDom } from "./fake-dom.js";
import { fromAscii } from "./helpers.js";

beforeEach(installDom);
afterEach(removeDom);

const start = () => fromAscii(["#####", "#@..#", "#####"]);
/** 1 ターン進め、lines をログに足した次の state @param {any} s @param {string[]} lines @param {number} [turns] */
const after = (s, lines, turns = 1) => {
  const next = { ...s, turn: s.turn + turns, log: [...s.log] };
  for (const l of lines) pushLog(next, l);
  return next;
};

test("直前の行動で増えた行だけが新しい。50 行を超えて古い行が捨てられても、同じ文ばかりでもずれない", () => {
  let s = start(), fresh = freshCount(null, s, 0);
  for (let i = 0; i < 40; i++) {
    const lines = Array.from({ length: i % 4 }, () => "同じ文");
    const next = after(s, lines);
    fresh = freshCount(s, next, fresh);
    assert.equal(fresh, lines.length, `${i} 回目`);
    s = next;
  }
  assert.equal(s.log.length, 50);
  assert.equal(logCount(s), 60 + logCount(start()));
  const many = after(s, Array.from({ length: 70 }, (_, i) => `${i}`));
  assert.equal(freshCount(s, many, 0), 50, "残っている行より多くは数えない");
});

test("ターンもログも進まない描き直しでは前のまま。続きから・やり直しでは最後の 1 行だけ", () => {
  const s = after(start(), ["a", "b", "c"]);
  assert.equal(freshCount(s, { ...s }, 3), 3);
  assert.equal(freshCount(null, s, 0), 1);
  assert.equal(freshCount(after(s, ["d"], 5), s, 1), 1);
  assert.equal(freshCount(s, { ...s, seed: s.seed + 1 }, 3), 1);
});

test("通算の数のない途中セーブもそのまま読め、次の行動から正しく数える", () => {
  const { logged: _, ...old } = createGame(3);
  assert.ok(isSavedGame(old));
  assert.equal(logCount(old), old.log.length);
  const next = after(old, ["x", "y"]);
  assert.equal(freshCount(old, next, 0), 2);
  assert.ok(isSavedGame(next));
  assert.equal(isSavedGame({ ...next, logged: "1" }), false);
});

test("自動プレイ（quiet）ではログも数も増えない", () => {
  const s = { ...createGame(3), quiet: true };
  const next = reduce(s, { type: "wait" });
  assert.deepEqual([next.log, next.logged], [s.log, s.logged]);
});

test("同じ文が 3 回続くと 1 行と「×3」。間に別の文が入るとまとまらない。もとのログは変えない", () => {
  const log = ["前", "同じ", "同じ", "同じ", "別", "同じ"];
  const copy = [...log];
  assert.deepEqual(logRows(log, 3).map((r) => [r.text, r.count, r.fresh]), [["前", 1, false], ["同じ", 3, true], ["別", 1, true], ["同じ", 1, true]]);
  assert.deepEqual(log, copy);
  assert.equal(LOG_TEXT.times(3), "×3");
  assert.deepEqual(logRows(["同じ", "同じ"], 1).map((r) => [r.count, r.fresh]), [[2, true]], "前の行と続いたら、新しい行としてまとめる");
});

test("入りきらないときは、倒れた・危ない・倒したの知らせを残し、「ほか N 行」と数える", () => {
  const down = MESSAGES.allyDown("モコリ", null), danger = ALLY_DANGER_TEXT.log("モコリ", 3, 20), defeat = MESSAGES.defeat("ツノウサ");
  const ranks = logRows([down, MESSAGES.playerDown("あなた"), danger, LORD_TEXT.warn("何者か", 3), defeat, "ふつう"], 6).map((r) => r.rank);
  assert.deepEqual(ranks, [3, 3, 2, 2, 1, 0]);
  const pick = (/** @type {string[]} */ log, max = 2) => { const v = latestRows(logRows(log, log.length), max); return [v.rows.map((r) => r.text), v.more]; };
  assert.deepEqual(pick([defeat, "1", "2", "3", "4", "5"]), [[defeat, "5"], 4]);
  assert.deepEqual(pick([danger, "1", defeat, "2", down, "3"]), [[danger, down], 4]);
  assert.deepEqual(pick(["1", "2"]), [["1", "2"], 0]);
  assert.deepEqual(latestRows(logRows(["古い", "1"], 1), 2).rows.map((r) => r.fresh), [false, true], "余っていれば前の行も薄く残す");
});

test("最新のログは 2 行と「ほか 4 行」。全部のログには全部の行が残る", () => {
  const log = new El(), latest = new El();
  Object.assign(log, { clientHeight: 0, scrollHeight: 0, scrollTop: 0 });
  const view = createLogView(/** @type {any} */ (log), /** @type {any} */ (latest));
  const s = start();
  view.update(s);
  view.update(after(s, ["1", "2", "3", "4", "5", "6"]));
  assert.equal(latest.children.length, 2);
  assert.match(latest.textContent, /^56ほか 4 行$/);
  assert.deepEqual(log.children.slice(-6).map((e) => [e.textContent, e.dataset.fresh]), ["1", "2", "3", "4", "5", "6"].map((t) => [t, "true"]));
});
