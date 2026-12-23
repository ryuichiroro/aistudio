// タイトル画面の調整ログ（GD 89 章）。
import { test } from "node:test";
import assert from "node:assert/strict";
import { CHANGELOG } from "../src/data/changelog.js";
import { changelogDays, createChangelog } from "../src/ui/changelog.js";
import { installDom, removeDom } from "./fake-dom.js";

test("調整ログ: 日時の形がそろい、新しい順に並ぶ", () => {
  for (const e of CHANGELOG) {
    assert.match(e.at, /^\d{4}-\d{2}-\d{2} \d{2}:\d{2}$/, e.text);
    assert.ok(e.text.length > 0);
  }
  const times = CHANGELOG.map((e) => e.at);
  assert.deepEqual(times, [...times].sort().reverse());
});

test("調整ログ: 日付ごとにまとめ、時刻を付ける", () => {
  assert.deepEqual(changelogDays([{ at: "2026-12-13 07:26", text: "い" }, { at: "2026-12-13 00:05", text: "ろ" }, { at: "2026-12-12 20:04", text: "は" }]), [
    { day: "12月13日", rows: [{ time: "07:26", text: "い" }, { time: "00:05", text: "ろ" }] },
    { day: "12月12日", rows: [{ time: "20:04", text: "は" }] },
  ]);
});

test("ログの欄で、タイトル画面へのスクロールを止めない", (t) => {
  installDom();
  t.after(removeDom);
  const list = /** @type {HTMLElement} */ (createChangelog().children[1]);
  assert.equal(list.style.overflowY, "auto");
  assert.equal(list.style.overscrollBehavior, undefined, "contain だと、送る中身がない 3 件の表示でも画面が動かない");
});
