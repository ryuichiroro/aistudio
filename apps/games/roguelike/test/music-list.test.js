// 曲の試聴ページの一覧（docs/MUSIC.md の「試聴」）: 全部の曲と昔の版が番号順に出ることと、絞り込み。
import { test } from "node:test";
import assert from "node:assert/strict";
import { MUSIC_CATALOG, OLD_MUSIC_CATALOG } from "../src/data/music-catalog.js";
import { MUSIC_ROWS, searchMusic } from "../src/ui/music-list.js";

/** @param {string} query */
const found = (query) => searchMusic(query).map(({ row }) => row.entry.id);

test("今の曲と昔の版が 1 回ずつ全部出て、番号の順（昔の版は古い順）に並ぶ", () => {
  const nos = MUSIC_ROWS.map((r) => r.entry.no);
  assert.deepEqual(nos, [...nos].sort((a, b) => a - b));
  assert.deepEqual(MUSIC_ROWS.map((r) => r.entry.id).sort(), MUSIC_CATALOG.map((e) => e.id).sort());
  assert.deepEqual(MUSIC_ROWS.flatMap((r) => r.olds.map((o) => o.id)).sort(), OLD_MUSIC_CATALOG.map((o) => o.id).sort());
  for (const { entry, olds } of MUSIC_ROWS) {
    assert.ok(olds.every((o) => o.of === entry.id && o.no === entry.no), entry.id);
    assert.deepEqual(olds.map((o) => o.old), olds.map((_, i) => i + 1), entry.id);
  }
  assert.deepEqual(searchMusic(" ").map(({ row }) => row), MUSIC_ROWS, "空なら全部");
});

test("どの曲も、番号でも曲名でも見つかる", () => {
  for (const { entry } of MUSIC_ROWS) {
    for (const query of [String(entry.no), entry.label]) assert.deepEqual(found(query), [entry.id], query);
    assert.ok(found(entry.title).includes(entry.id), entry.title);
  }
  assert.deepEqual(found("Ｎｏ．７"), ["ember"], "全角");
  assert.deepEqual(found("no. 7"), ["ember"]);
  assert.deepEqual(found("キバの"), [], "読みがなでは探さない");
  assert.ok(found("きらめき").includes("crystal"), "曲名の一部");
  assert.deepEqual(found("やし"), ["palmshade"], "ひらがなでもカタカナに当たる");
  assert.deepEqual(found("ない曲"), []);
});

test("昔の版だけが当たったら開き、今の曲が当たっただけなら開かない", () => {
  assert.ok(searchMusic("眠る遺跡").every(({ open }) => !open));
  assert.deepEqual(searchMusic("5 旧3").map(({ row, open }) => [row.entry.id, open]), [["ruins", true]]);
  const olds = searchMusic("旧");
  assert.deepEqual(olds.map(({ row }) => row), MUSIC_ROWS.filter((r) => r.olds.length));
  assert.ok(olds.every(({ open }) => open));
});
