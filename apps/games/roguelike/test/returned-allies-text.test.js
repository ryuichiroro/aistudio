import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { test } from "node:test";
import { ACHIEVEMENTS, ACHIEVEMENT_TEXT } from "../src/data/achievements.js";
import { BOSS_RECRUIT_TEXT } from "../src/data/boss-recruit.js";
import { CHANGELOG } from "../src/data/changelog.js";
import { EXPEDITION_TEXT as T } from "../src/data/expeditions.js";
import { GUIDE_PAGES } from "../src/data/guide.js";
import { adventureLogText } from "../src/data/strings.ja.js";

test("仲間の画面や遊び方・実績・ログの表示文言に旧称が残らない", () => {
  const previousLogs = [
    "実績『至高の絆』を達成！ ストックから2体連れて行けるようになった",
    "実績『育ての親』を達成！ ストックの仲間が Lv3 から始まるようになった",
    "ネホリを、ストックに残す仲間の候補に加えた。",
  ];
  const text = [
    T, T.stockCount(2, 10), T.registerHint(1), T.cardAction("ステータスを見る", "ネホリ"), T.replace("ネホリ", "ハリコロ"), T.departHint(2),
    GUIDE_PAGES, BOSS_RECRUIT_TEXT, BOSS_RECRUIT_TEXT.accept("ネホリ"),
    ACHIEVEMENTS,
    ACHIEVEMENT_TEXT.departSlots(2), ACHIEVEMENT_TEXT.stockLevel(3), CHANGELOG,
    ...previousLogs.map(adventureLogText),
  ];
  assert.doesNotMatch(JSON.stringify(text), /ストック/u);
  assert.match(ACHIEVEMENTS.find(({ id }) => id === "fullParty").condition, /連れて帰った仲間も含む/u);
  assert.equal(T.openStock, "仲間");
  assert.equal(T.stockCount(2, 10), "連れて帰った仲間 2 / 10 体");
});

/** コメントを除いたソース。文字列の中の // は残す @param {string} source */
const withoutComments = (source) => source.replace(/("(?:\\.|[^"\\\n])*"|'(?:\\.|[^'\\\n])*'|`(?:\\.|[^`\\])*`)|\/\*[\s\S]*?\*\/|\/\/.*$/gm, (_, text) => text ?? "");

test("src/data の画面に出る文に「ストック」を使わない（コメント・更新履歴・古いログの読み替えは除く）", () => {
  assert.equal(withoutComments('a("//ストック"); // ストック\n/* ストック */b'), 'a("//ストック"); \nb');
  const root = new URL("../src/data/", import.meta.url);
  const files = readdirSync(root, { recursive: true, encoding: "utf8" }).filter((f) => f.endsWith(".js") && !/^changelog/.test(f));
  assert.ok(files.length > 50);
  const found = files.filter((f) => {
    const source = readFileSync(new URL(f.replaceAll("\\", "/"), root), "utf8").replaceAll("\r\n", "\n");
    return withoutComments(source.replace(adventureLogText.toString().replaceAll("\r\n", "\n"), "")).includes("ストック");
  });
  assert.deepEqual(found, []);
});
