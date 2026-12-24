// スマホの冒険中の配置（GD 246 章）: 盤面の枠を変えずに、文字・小さい地図・窓・ヒントを見やすくする。見え方の実寸はブラウザで確かめる
import { after, before, test } from "node:test";
import assert from "node:assert/strict";
import { El, installDom, removeDom } from "./fake-dom.js";
import { fromAscii } from "./helpers.js";
import { BOSS_BAR } from "../src/data/board-view.js";
import { FLOOR_LAYOUT } from "../src/data/dungeon.js";
import { MAP_VIEW } from "../src/data/map-view.js";
import { PANEL } from "../src/data/panel.js";
import { HERO_SKILLS, skillById } from "../src/data/skills.js";
import { LAYOUT, PHONE, SKILL_NAME, TOUCH } from "../src/data/view.js";
import { applyLayout, boardCell, layoutPlan, padButton, runCellPx } from "../src/ui/layout.js";
import { miniCellPx } from "../src/ui/map-view.js";
import { createSpot, placeWindow } from "../src/ui/menu-place.js";
import { clearOfHero } from "../src/ui/notes.js";
import { createOverlay } from "../src/ui/overlay.js";
import { skillLabel } from "../src/ui/skill-bar.js";

before(installDom);
after(removeDom);

/** 盤面の大きさ（DESIGN5B の前から同じ）と、画素比 1・2・3 の 1 マス（デバイスピクセル。LOOK1 で約 1.3 倍。GD 251 章） */
const PHONES = [
  { w: 390, h: 844, board: { width: 378, height: 453 }, cells: [48, 80, 128] },
  { w: 360, h: 640, board: { width: 348, height: 333 }, cells: [16, 64, 112] },
];

test("スマホ: 盤面の枠は変更前と同じ、1 マスは約 1.3 倍で、縦に並べた高さの合計が画面に収まる", () => {
  for (const { w, h, board, cells } of PHONES) {
    const p = layoutPlan(w, h), name = `${w}x${h}`;
    assert.deepEqual(p.board, board, name);
    assert.deepEqual([1, 2, 3].map((r) => boardCell(p.board, r, 1, p.tabs).cell), cells, name);
    assert.equal(p.skillHeight, PHONE.skillHeight);
    const side = TOUCH.toolbarHeight + p.skillHeight + p.panel + LAYOUT.gap * 2;
    assert.equal(side, p.side.height, `${name}: 情報欄の中が、はみ出しも余りもしない`);
    assert.ok(LAYOUT.gap * 3 + p.statusHeight + p.board.height + side <= h, name);
    assert.ok(padButton(p) >= 44 && padButton(p) * 3 + TOUCH.gap * 2 <= p.panel, `${name}: 8 方向パッドが入る`);
  }
});

test("PC: 並べ方とスキルのボタンの高さは変わらず、スマホ用の変数も付かない", () => {
  const p = layoutPlan(1366, 768);
  assert.deepEqual([runCellPx(1366, 768, 1), runCellPx(1920, 1080, 1)], [64, 96], "1 マスの大きさ");
  assert.deepEqual([p.tabs, p.skillHeight, p.board.width, p.board.height, p.side.width], [false, TOUCH.toolbarHeight, 1366 - LAYOUT.gap * 3 - LAYOUT.sideWidth, 768 - LAYOUT.gap * 2 - PANEL.heroLine - PANEL.statusLine, LAYOUT.sideWidth]);
  const names = (/** @type {number} */ w, /** @type {number} */ h) => {
    /** @type {Set<string>} */
    const set = new Set();
    const part = () => Object.assign(new El(), { style: { setProperty: (/** @type {string} */ n) => set.add(n), removeProperty: (/** @type {string} */ n) => set.delete(n) } });
    applyLayout(/** @type {any} */ ({ root: part(), main: part(), status: part(), board: part(), side: part() }), layoutPlan(w, h));
    return [...set].sort();
  };
  assert.deepEqual(names(1366, 768), ["--read-min", "--skill-char", "--skill-pad"]);
  for (const name of ["--small-text", "--skill-height", "--pad-button", "--mini-top"]) assert.ok(names(390, 844).includes(name), name);
});

test("スキルの名前は、12px で 2 行までに全部入る", () => {
  assert.ok(PHONE.text >= 12);
  assert.equal(skillLabel("甲羅がため"), "甲羅\u200bがため");
  for (const { w, h } of PHONES) {
    const inner = (layoutPlan(w, h).side.width - TOUCH.gap * (HERO_SKILLS.max - 1)) / HERO_SKILLS.max - PHONE.edge;
    const fits = Math.floor(inner / PHONE.text);
    for (const { id } of HERO_SKILLS.learn) {
      const { name } = skillById(id);
      /** @type {number[]} */
      const lines = [0];
      for (const part of skillLabel(name).split("\u200b")) {
        assert.ok(part.length <= fits, `${w}: ${name}`);
        if (lines[lines.length - 1] + part.length > fits) lines.push(0);
        lines[lines.length - 1] += part.length;
      }
      assert.ok(lines.length <= 2, `${w}: ${name}`);
    }
  }
  assert.ok(PHONE.text * (1.15 * 2 + 1) <= PHONE.skillHeight - 9, "待ちターンと 2 行の名前が、上下の縁の内側に入る");
  assert.equal(SKILL_NAME.chars, 5);
});

test("小さい地図: どの階・画素比でも変更前より小さくならず、盤面の幅の 40% 以内。PC は同じ", () => {
  for (const { w, h, board } of PHONES) for (const { width, height } of FLOOR_LAYOUT) for (const ratio of [1, 2, 3]) {
    const name = `${w}x${h} ${width}x${height} @${ratio}`;
    const old = miniCellPx(board.width, width, ratio, false), css = miniCellPx(board.width, width, ratio, true);
    assert.ok(css >= old, `${name}: 小さくしない`);
    assert.ok(Number.isInteger(Math.round(css * ratio * 1e6) / 1e6), `${name}: 端末の px の整数`);
    assert.ok(css * width <= board.width * MAP_VIEW.phoneWidthRatio || (ratio === 1 && css === 1), `${name}: 40% 以内`);
    // 真ん中の主人公と周り 8 マス。大ボスの HP バー（最後の階だけ）が出ていても隠さない。低い 360×640 だけは、右上のマスの角に半マスまでかかる（GD 251 章）
    const bar = width === FLOOR_LAYOUT[FLOOR_LAYOUT.length - 1].width ? BOSS_BAR.height : 0;
    const reach = (boardCell(layoutPlan(w, h).board, ratio, 1, true).cell / ratio) * 1.5;
    const bottom = MAP_VIEW.phoneTop + bar + css * height + MAP_VIEW.framePx, left = board.width - 4 - css * width - MAP_VIEW.framePx;
    assert.ok(bottom <= board.height / 2 - reach || left >= board.width / 2 + reach - (h < 700 ? reach / 3 : 0), `${name}: 主人公の周りを隠さない`);
  }
  assert.deepEqual([miniCellPx(378, 72, 3, true) * 72, miniCellPx(378, 72, 3, true) * 42], [144, 84]);
  assert.deepEqual([72, 85, 96, 108, 120].map((c) => miniCellPx(674, c, 1.35, false)), [2, 2, 2, 1, 1]);
});

/** @typedef {import("../src/ui/menu-place.js").Rect} Rect */
/** @param {Rect} a @param {Rect} b */
const overlap = (a, b) => Math.max(0, Math.min(a.left + a.width, b.left + b.width) - Math.max(a.left, b.left)) * Math.max(0, Math.min(a.top + a.height, b.top + b.height) - Math.max(a.top, b.top));

test("申し出・空腹・ぬしの窓: 主人公が四隅でも画面に収まり、置ける所があれば重ならない。なければ重なりがいちばん小さい", () => {
  for (const { w, h, board, cells } of PHONES) {
    const cell = cells[2] / 3, area = { left: 6, top: 47, ...board }, screen = { left: 0, top: 0, width: w, height: h };
    const right = area.left + board.width - cell, bottom = area.top + board.height - cell;
    for (const [left, top] of [[area.left, area.top], [right, area.top], [area.left, bottom], [right, bottom], [(area.left + right) / 2, (area.top + bottom) / 2]]) {
      const hero = { left, top, width: cell, height: cell };
      for (const size of [{ width: w * 0.94, height: 191 }, { width: w * 0.94, height: 254 }, { width: 362, height: 178 }, { width: w * 0.94, height: h * 0.9 }]) {
        if (size.width > w) continue;
        const at = { ...placeWindow(size, { areas: [area, screen], hero, allies: [] }), ...size }, name = `${w} (${left},${top}) ${size.height}`;
        assert.ok(at.left >= 0 && at.top >= 0 && at.left + at.width <= w && at.top + at.height <= h, `${name}: 画面に収まる`);
        let least = Infinity;
        for (let x = 0; x + size.width <= w; x += 2) for (let y = 0; y + size.height <= h; y += 2) least = Math.min(least, overlap({ left: x, top: y, ...size }, hero));
        assert.ok(overlap(at, hero) <= least + 0.01, `${name}: 重なり ${overlap(at, hero)} > ${least}`);
      }
    }
  }
});

test("窓の位置: 範囲がなければ（PC）CSS の位置のまま。スマホから PC の並びに変わったら戻す", () => {
  const element = /** @type {any} */ (Object.assign(new El(), { offsetWidth: 100, offsetHeight: 50 }));
  /** @type {import("../src/ui/menu-place.js").WindowSpace | null} */
  let space = null;
  const spot = createSpot(element, () => space);
  spot("a");
  assert.equal(element.style.transform, undefined);
  space = { areas: [{ left: 0, top: 0, width: 300, height: 300 }], hero: { left: 140, top: 140, width: 20, height: 20 }, allies: [] };
  spot("a");
  assert.equal(element.style.transform, "none");
  assert.match(element.style.left, /px$/);
  space = null;
  spot("a");
  assert.deepEqual([element.style.left, element.style.top, element.style.transform], ["", "", ""]);
});

test("ヒントは、下に積むと主人公の周り 8 マスに届くときだけ、別の所へ移す", () => {
  assert.equal(clearOfHero(453, 42 + 65, 32), true, "390×844 は 3 行でも届かない");
  assert.equal(clearOfHero(333, 42 + 65, 80 / 3), true, "360×640 も 3 行まで届かない");
  assert.equal(clearOfHero(333, 42 + 65 + 60, 80 / 3), false, "ぬしの気配の札も重なったとき");
});

test("スマホのステータス: 能力ポイントは残りの数と「振る」の 1 行で、押すと振る欄が開く", () => {
  const doc = /** @type {any} */ (document.documentElement);
  doc.clientWidth = 390;
  /** @type {any[]} */
  const sent = [];
  const overlay = createOverlay((cmd) => sent.push(cmd), /** @type {any} */ ({ attach() {}, hide() {} }));
  const s = fromAscii(["#####", "#@..#", "#####"]);
  s.player.level = 4;
  const view = (/** @type {object | undefined} */ plan) => /** @type {any} */ ({ sheet: { target: "player", confirming: null, plan }, compare: null, equipPick: null, givePick: null });
  const allot = () => /** @type {any} */ (/** @type {any} */ (overlay.element).all().find((/** @type {El} */ el) => el.dataset.allot !== undefined));
  overlay.update(s, view(undefined));
  assert.equal(allot().dataset.allot, "row");
  assert.match(allot().textContent, /残り 3.*振る/);
  allot().querySelector().click();
  assert.deepEqual(sent, [{ type: "allotPlan", plan: {} }]);
  overlay.update(s, view({}));
  assert.equal(allot().dataset.allot, "");
  doc.clientWidth = 1280;
  overlay.update(s, view(undefined));
  assert.equal(allot().dataset.allot, "", "PC は、はじめから振る欄が出ている");
});
