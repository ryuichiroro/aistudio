// PC の冒険中の見やすさ（GD 238 章）: 敵のメニューの位置、ログの行数、状態異常の文、数字の高さ、スキル名の折り返し。
import { test } from "node:test";
import assert from "node:assert/strict";
import { FX } from "../src/data/fx.js";
import { EFFECTS, EFFECT_MARK } from "../src/data/effects.js";
import { FOE_BAR } from "../src/data/board-view.js";
import { HERO_SKILLS, skillById } from "../src/data/skills.js";
import { SPRITE_SIZE } from "../src/data/sprites/index.js";
import { LOG_LINES, SKILL_NAME } from "../src/data/view.js";
import { PANEL } from "../src/data/panel.js";
import { effectBriefs } from "../src/ui/effects.js";
import { placeMenu } from "../src/ui/menu-place.js";
import { logLines } from "../src/ui/panel.js";
import { phrases } from "../src/ui/phrase.js";
import { fromAscii } from "./helpers.js";

/** @typedef {import("../src/ui/menu-place.js").Rect} Rect */
/** @param {Rect} a @param {Rect} b */
const hits = (a, b) => a.left < b.left + b.width && b.left < a.left + a.width && a.top < b.top + b.height && b.top < a.top + a.height;

test("敵のメニューは、四隅でも盤面の中に収まり、主人公と敵に重ならない", () => {
  for (const [w, h, cell] of [[942, 667, 64], [937, 555, 53], [674, 516, 47]]) {
    const area = { left: 6, top: 44, width: w, height: h };
    const [cols, rows] = [Math.floor(w / cell), Math.floor(h / cell)];
    const at = (/** @type {number} */ x, /** @type {number} */ y, n = 1) => ({ left: area.left + x * cell, top: area.top + y * cell, width: cell * n, height: cell * n });
    for (const size of [{ width: 160, height: 125 }, { width: 256, height: 250 }]) for (const n of [1, 3]) {
      for (let x = 0; x <= cols - n; x++) for (let y = 0; y <= rows - n; y++) {
        for (const [dx, dy] of [[-1, -1], [0, -1], [n, -1], [n, 0], [n, n], [0, n], [-1, n], [-1, 0]]) {
          if (x + dx < 0 || y + dy < 0 || x + dx >= cols || y + dy >= rows) continue;
          const keep = [at(x, y, n), at(x + dx, y + dy)];
          const p = placeMenu(size, { area, keep });
          const menu = { ...p, ...size };
          const name = JSON.stringify({ w, size, n, x, y, dx, dy, p });
          assert.ok(menu.left >= area.left && menu.top >= area.top && menu.left + size.width <= area.left + w && menu.top + size.height <= area.top + h, `はみ出す ${name}`);
          // いちばん狭い盤面で、3 マス四方の大ボスといちばん大きいメニューのときだけは、どこに置いても隠れることがある
          if (!(w === 674 && n === 3 && size.width === 256)) assert.ok(!keep.some((k) => hits(menu, k)), `重なる ${name}`);
          assert.deepEqual(placeMenu(size, { area, keep }, p.side), p, "中身が変わらなければ動かない");
        }
      }
    }
  }
});

test("ログの行数: 余った高さをもらい、足りなければ決まった行数まで縮む", () => {
  assert.equal(logLines(600, 62, 48), Math.floor(490 / PANEL.statusLine));
  assert.equal(logLines(400, 240, 171), LOG_LINES);
  for (let items = 40; items < 260; items += 7) assert.ok(logLines(500, items, 100) * PANEL.statusLine + items + 100 <= Math.max(500, LOG_LINES * PANEL.statusLine + items + 100));
});

test("すべての状態異常に、名前と短い効果と説明がある。残りターンも出す", () => {
  for (const [id, e] of Object.entries(EFFECTS)) for (const text of [e.name, e.brief(2), e.tip(2)]) assert.ok(text.length > 0 && !/undefined|NaN/.test(text), id);
  const s = fromAscii(["#####", "#@m.#", "#####"]);
  Object.assign(s.monsters[0].ail, { poison: 4, bind: 3 });
  const lines = effectBriefs(s, s.monsters[0]);
  assert.equal(lines.length, 2);
  assert.match(lines[0], /^毒（残り 4 ターン）: 毎ターン \d+ ダメージ$/);
  assert.equal(lines[1], "足止め（残り 3 ターン）: 移動できない");
});

test("ダメージの数字は、出てから消えるまで、頭上の効果の印と足元の HP バーに重ならない", () => {
  const half = (FX.popup.fontCells * 0.75 + 1 / 12) / 2; // 数字の高さは文字の大きさの 3/4 ほど、縁は 1/12 マス
  const marks = (EFFECT_MARK.top + EFFECT_MARK.size + 0.5) / SPRITE_SIZE;
  const bar = 1 - (FOE_BAR.height + 0.5) / SPRITE_SIZE;
  const start = 0.5 + FX.popup.from;
  assert.ok(start + half <= bar && start - FX.popup.rise - half >= marks, `${marks} < ${start - FX.popup.rise - half} … ${start + half} < ${bar}`);
});

test("主人公のスキル名は、1 行に入るか、語の切れ目で 2 行に分かれる（1 文字だけ残らない）", () => {
  for (const { id } of HERO_SKILLS.learn) {
    const { name } = skillById(id);
    if (name.length <= SKILL_NAME.chars) continue;
    const parts = phrases(name).split("\u200b");
    assert.ok(parts.length === 2 && parts.every((p) => p.length >= 2 && p.length <= SKILL_NAME.chars), name);
  }
});
