import { test } from "node:test";
import assert from "node:assert/strict";
import { ivStars, playerSheet, allySheet, compareSheet } from "../src/ui/sheet-text.js";
import { fromAscii } from "./helpers.js";

test("個体値の ★ は floor(個体値 / 3) 個、全部で 5 個", () => {
  assert.equal(ivStars(0), "☆☆☆☆☆");
  assert.equal(ivStars(8), "★★☆☆☆");
  assert.equal(ivStars(15), "★★★★★");
});

test("ステータス画面: 自分は満腹度と冒険の記録、仲間は個体値、どちらも装備欄（なし）", () => {
  const s = fromAscii(["#####", "#@M.#", "#####"], { ivs: 9 });
  const me = playerSheet(s).lines.join("\n");
  assert.match(me, /満腹度/);
  assert.match(me, /倒した数 0/);
  assert.match(me, /武器 なし/);
  const ally = allySheet(s.allies[0]);
  assert.equal(ally.title, "モコリ");
  assert.match(ally.lines.join("\n"), /★★★☆☆  9/);
  assert.match(ally.lines.join("\n"), /武器 なし/);
  assert.match(compareSheet(s.allies[0]).lines.join("\n"), /ランク/);
});
