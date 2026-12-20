// ゲーム名とサブタイトル（GD 1 章）。正本は src/data/strings.ja.js の GAME_NAME と GAME_SUBTITLE。
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { GAME_NAME, GAME_SUBTITLE, PAGE_TITLE, TITLE_TEXT } from "../src/data/strings.ja.js";
import { subtitleParts } from "../src/ui/title-screen.js";

/** @param {string} path このファイルからの相対パス */
const read = (path) => readFileSync(new URL(path, import.meta.url), "utf8");

test("ゲーム名は日本語・英語・略称が決めたとおりで、タイトル画面も同じ名前を使う", () => {
  assert.deepEqual({ ...GAME_NAME }, { ja: "ダンジョンパレード", en: "Dungeon Parade", short: "ダンパレ" });
  assert.equal(TITLE_TEXT.name, GAME_NAME.ja);
});

test("サブタイトルは日本語・英語が決めたとおりで、「、」の後で 2 つに分かれる", () => {
  assert.deepEqual({ ...GAME_SUBTITLE }, {
    ja: "仲間モンスターと連携して挑む、ターン制ローグライク",
    en: "A turn-based roguelike where you dive with your monster allies",
  });
  assert.equal(TITLE_TEXT.subtitle, GAME_SUBTITLE.ja);
  assert.deepEqual(subtitleParts(GAME_SUBTITLE.ja), ["仲間モンスターと連携して挑む、", "ターン制ローグライク"]);
});

test("タブ・アプリ一覧・README・仕様書の名前とサブタイトルが正本とそろう", () => {
  assert.ok(read("../index.html").includes(`<title>${PAGE_TITLE}</title>`));
  assert.ok(read("../index.html").includes(`<meta name="description" content="${GAME_SUBTITLE.ja}">`));
  assert.equal(JSON.parse(read("../package.json")).displayName, GAME_NAME.ja);
  assert.equal(JSON.parse(read("../package.json")).description, GAME_SUBTITLE.ja);
  for (const page of ["../../../../index.html", "../../../../README.md", "../GAME-DESIGN.md"]) assert.ok(read(page).includes(GAME_SUBTITLE.ja), page);
  assert.ok(read("../../../../index.html").includes(`roguelike/">${GAME_NAME.ja}</a>`));
  assert.ok(read("../../../../README.md").includes(`- ${GAME_NAME.ja}: `));
  assert.ok(read("../GAME-DESIGN.md").includes(`「${GAME_NAME.ja}」（英語: ${GAME_NAME.en}、略称: ${GAME_NAME.short}）`));
});
