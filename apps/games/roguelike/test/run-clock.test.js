// ダンジョン時間（GD 56 章）: 数え方、席を外した時間、続きから、記録と表示。
import { test } from "node:test";
import assert from "node:assert/strict";
import { createRunClock } from "../src/input/run-clock.js";
import { END_TEXT } from "../src/data/ending.js";
import { addHighScore, isHighScoreList, scoreEntry } from "../src/core/highscores.js";
import { TEXT } from "../src/data/view.js";
import { RUN_CLOCK } from "../src/data/rules.js";
import { fromAscii } from "./helpers.js";

/** 手で進める時計と保存先 */
function setup() {
  /** @type {Record<string, string>} */
  const data = {};
  const t = { at: 500 };
  const storage = { getItem: (/** @type {string} */ k) => data[k] ?? null, setItem: (/** @type {string} */ k, /** @type {string} */ v) => { data[k] = v; } };
  return { t, data, make: (persist = true) => createRunClock({ persist, now: () => t.at, storage }) };
}

test("操作の間の時間を足す。1 分より空いた分と、始める前・終わった後は数えない", () => {
  const { t, make } = setup();
  const c = make();
  t.at += 30000;
  c.tick();
  c.begin(7, false);
  for (let i = 0; i < 10; i++) { t.at += 4000; c.tick(); }
  t.at += 3600000;
  c.tick();
  t.at += 2500;
  assert.equal(c.finish(), 40 + RUN_CLOCK.idleMs / 1000 + 2);
  t.at += 5000;
  assert.equal(c.finish(), null, "終わったあとは数えない");
});

test("閉じて続きから始めると、時間も続きから。別の冒険や古い冒険の続きは測れない", () => {
  const { t, make } = setup();
  const a = make();
  a.begin(7, false);
  t.at += 20000;
  a.tick();
  t.at = 100; // 開き直すと時計は 0 から
  const b = make();
  b.begin(7, true);
  t.at += 5000;
  assert.equal(b.finish(), 25);
  const c = make();
  c.begin(7, true);
  t.at += 5000;
  assert.equal(c.finish(), null, "終わった冒険の時間は残らない");
  const d = make();
  d.begin(8, false);
  d.tick();
  const e = make();
  e.begin(9, true);
  assert.equal(e.finish(), null, "シードが違う");
});

test("保存しない設定では何も書かない", () => {
  const { t, data, make } = setup();
  const c = make(false);
  c.begin(1, false);
  t.at += 3000;
  assert.equal(c.finish(), 3);
  assert.deepEqual(data, {});
});

test("倒れてもクリアしても記録に入り、終了画面とハイスコアに出る。時間のない前の記録も使える", () => {
  const s = fromAscii(["###", "#@#", "###"]);
  for (const status of /** @type {const} */ (["dead", "cleared"])) {
    const entry = scoreEntry({ ...s, status }, 754);
    assert.equal(entry.time, 754);
    assert.match(TEXT.highScoreRow(0, entry), /  12:34/);
  }
  const old = scoreEntry(s);
  assert.ok(!("time" in old));
  assert.ok(!TEXT.highScoreRow(0, old).includes(":"));
  assert.ok(isHighScoreList(addHighScore([old], scoreEntry(s, 5)).list));
  assert.ok(!isHighScoreList([{ ...old, time: "5" }]));
  const stats = { floor: 1, level: 1, turn: 1, kills: 0, recruits: 0 };
  assert.deepEqual(END_TEXT.stats({ ...stats, time: TEXT.playTime(3723) })[3], ["ダンジョン時間", "1:02:03"]);
  assert.deepEqual(END_TEXT.stats({ ...stats, time: TEXT.playTime(9) })[3], ["ダンジョン時間", "0:09"]);
  assert.ok(!END_TEXT.stats({ ...stats, time: null }).join().includes("ダンジョン時間"));
});

test("プレイ時間の表示: 操作がなくても進み、席を外すと 1 分で止まる。見るだけでは記録を変えない（GD 65 章）", () => {
  const { t, make } = setup();
  const c = make();
  assert.equal(c.seconds(), null);
  c.begin(7, false);
  t.at += 12500;
  assert.equal(c.seconds(), 12);
  assert.equal(c.seconds(), 12);
  t.at += 3600000;
  assert.equal(c.seconds(), RUN_CLOCK.idleMs / 1000);
  assert.equal(c.finish(), RUN_CLOCK.idleMs / 1000);
  assert.equal(c.seconds(), null);
  assert.equal(TEXT.playTime(754), "12:34");
});

test("タイトルに戻っている間は時間を数えず、続きからで足していく（保存しないときも。GD 90 章）", () => {
  for (const persist of [true, false]) {
    let at = 0;
    /** @type {Map<string, string>} */
    const kept = new Map();
    const c = createRunClock({ persist, now: () => at, storage: { getItem: (k) => kept.get(k) ?? null, setItem: (k, v) => { kept.set(k, v); } } });
    c.begin(5, false);
    at = 3000;
    c.pause();
    assert.equal(c.seconds(), null);
    at = 9000;
    c.tick();
    c.begin(5, true);
    at = 11000;
    assert.equal(c.finish(), 5, String(persist));
  }
});
