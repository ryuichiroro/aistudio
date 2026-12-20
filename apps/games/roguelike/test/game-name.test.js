// ゲーム名（GD 1 章）。正本は src/data/strings.ja.js の GAME_NAME。
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { GAME_NAME, TITLE_TEXT } from "../src/data/strings.ja.js";

/** @param {string} path このファイルからの相対パス */
const read = (path) => readFileSync(new URL(path, import.meta.url), "utf8");

test("ゲーム名は日本語・英語・略称が決めたとおりで、タイトル画面も同じ名前を使う", () => {
  assert.deepEqual({ ...GAME_NAME }, { ja: "ダンジョンパレード", en: "Dungeon Parade", short: "ダンパレ" });
  assert.equal(TITLE_TEXT.name, GAME_NAME.ja);
});

test("タブ・アプリ一覧・README・仕様書の名前が正本とそろう", () => {
  assert.ok(read("../index.html").includes(`<title>${GAME_NAME.ja}</title>`));
  assert.equal(JSON.parse(read("../package.json")).displayName, GAME_NAME.ja);
  assert.ok(read("../../../../index.html").includes(`roguelike/">${GAME_NAME.ja}</a>`));
  assert.ok(read("../../../../README.md").includes(`- ${GAME_NAME.ja}: `));
  assert.ok(read("../GAME-DESIGN.md").includes(`「${GAME_NAME.ja}」（英語: ${GAME_NAME.en}、略称: ${GAME_NAME.short}）`));
});
