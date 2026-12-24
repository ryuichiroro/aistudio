// 小さい地図（GD 253 章）: スマホはログの右端に、主人公の周りだけ。PC は盤面の右上に、階の全体。
import { after, before, test } from "node:test";
import assert from "node:assert/strict";
import { El, installDom, removeDom } from "./fake-dom.js";
import { createGame } from "../src/core/reduce.js";
import { MAP_VIEW } from "../src/data/map-view.js";
import { PANEL } from "../src/data/panel.js";
import { LAYOUT } from "../src/data/view.js";
import { applyLayout, layoutPlan } from "../src/ui/layout.js";
import { createMapViews, drawMap, miniCellPx } from "../src/ui/map-view.js";
import { createPanel } from "../src/ui/panel.js";

before(installDom);
after(removeDom);

const SCREENS = [[390, 844], [360, 640]];
const px = (/** @type {string} */ text) => Number.parseFloat(text);

/** 塗った四角を控える canvas */
function recorder() {
  /** @type {{ color: string, x: number, y: number, w: number, h: number }[]} */
  const rects = [];
  const ctx = { fillStyle: "", clearRect() { rects.length = 0; }, fillRect(/** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ w, /** @type {number} */ h) { rects.push({ color: ctx.fillStyle, x, y, w, h }); } };
  return { canvas: /** @type {any} */ (Object.assign(new El(), { width: 0, height: 0, getContext: () => ctx })), rects };
}

/** 盤面と地図の部品を、この大きさの画面で作る @param {number} w @param {number} h */
function views(w, h) {
  const plan = layoutPlan(w, h);
  const board = Object.assign(new El(), { clientWidth: plan.board.width, clientHeight: plan.board.height });
  /** @type {string[]} */
  const sent = [];
  const maps = createMapViews(/** @type {any} */ (board), { onOpen: () => sent.push("open"), onClose: () => sent.push("close"), onWarp: () => sent.push("warp") });
  const mini = /** @type {any} */ (board.children.find((el) => el.dataset.map === "mini"));
  return { plan, maps, mini, sent };
}

test("スマホ: 主人公が階の四隅にいても、地図の真ん中に映る", () => {
  const s = createGame(7), { width, height } = s.map;
  for (const [w, h] of SCREENS) for (const ratio of [1, 2, 3]) {
    const cell = Math.round(miniCellPx(layoutPlan(w, h).board.width, width, ratio, true) * ratio);
    const frame = { width: MAP_VIEW.phoneSize.width * ratio, height: MAP_VIEW.phoneSize.height * ratio };
    for (const [x, y] of [[0, 0], [width - 1, 0], [0, height - 1], [width - 1, height - 1], [Math.floor(width / 2), Math.floor(height / 2)]]) {
      const { canvas, rects } = recorder(), name = `${w}@${ratio} (${x},${y})`;
      const state = { ...s, player: { ...s.player, x, y }, seen: s.seen.map((_, i) => (i === y * width + x ? 1 : 0)) };
      drawMap(canvas, state, cell, false, frame);
      assert.deepEqual([canvas.width, canvas.height], [frame.width, frame.height], name);
      const near = (/** @type {{ x: number, y: number, w: number, h: number }} */ r) => Math.abs(r.x + r.w / 2 - frame.width / 2) <= 1 && Math.abs(r.y + r.h / 2 - frame.height / 2) <= 1;
      assert.ok(near(rects[0]) && rects[0].w === cell, `${name}: 主人公のマス ${JSON.stringify(rects[0])}`);
      assert.ok(rects.slice(-8).some(near), `${name}: 自分の印（いちばん手前）`);
    }
  }
});

test("スマホ: 地図は白い枠ごとログの帯に収まり、盤面の見える所・ログの文・ボタンに重ならない", () => {
  for (const [w, h] of SCREENS) {
    const { plan, maps, mini } = views(w, h), name = `${w}x${h}`;
    /** @type {Record<string, string>} */
    const vars = {};
    const part = () => Object.assign(new El(), { style: { setProperty: (/** @type {string} */ n, /** @type {string} */ v) => { vars[n] = v; }, removeProperty() {} } });
    applyLayout(/** @type {any} */ ({ root: part(), main: part(), status: part(), board: part(), side: part() }), plan);
    maps.update(createGame(7), false, true);
    const { framePx } = MAP_VIEW;
    assert.deepEqual([px(mini.style.width), px(mini.style.height), mini.style.top], [64, 38, ""], name);
    const lineHeight = LAYOUT.fontSize * 1.35, strip = Math.max(PANEL.overlayLines * lineHeight, px(vars["--log-min"])) + 4; // 上下の余白 2px ずつ
    assert.ok(strip - (PANEL.overlayLines * lineHeight + 4) < 0.5, `${name}: ログの帯は 2 行のまま`);
    assert.ok(px(mini.style.bottom) >= framePx, `${name}: 下のボタンへはみ出さない`);
    assert.ok(px(mini.style.bottom) + px(mini.style.height) + framePx <= strip, `${name}: 帯より上の盤面へはみ出さない`);
    assert.ok(px(mini.style.right) >= framePx && px(mini.style.right) + px(mini.style.width) + framePx < px(vars["--log-room"]), `${name}: ログの文は地図の手前まで`);
  }
});

test("ログのタブを開いていても、帯の場所は残る。PC では帯を出さない", () => {
  const panel = createPanel(/** @type {any} */ ({ items: new El(), allies: new El(), pad: new El(), onTab() {} }));
  const { style } = /** @type {any} */ (panel.latest);
  assert.equal(style.display, "none", "PC");
  assert.match(style.padding, /var\(--log-room, 6px\)/);
  panel.setTabs(true);
  assert.deepEqual([style.display, style.visibility], ["block", "visible"]);
  /** @type {any} */ (panel.element).all().find((/** @type {El} */ el) => el.dataset.tab === "log").click();
  assert.deepEqual([style.display, style.visibility], ["block", "hidden"]);
});

test("押すと大きい地図を開く操作だけを送り、state は変わらない。大きい地図は階の全体", () => {
  const { maps, mini, sent } = views(390, 844);
  const s = createGame(7), before = JSON.stringify(s);
  maps.update(s, false, true);
  mini.click();
  assert.deepEqual(sent, ["open"]);
  maps.update(s, true, true);
  assert.deepEqual([mini.style.display, maps.element.style.display], ["none", "flex"]);
  const canvas = /** @type {any} */ (new El());
  drawMap(canvas, s, 3, true);
  assert.deepEqual([canvas.width, canvas.height], [s.map.width * 3, s.map.height * 3]);
  assert.equal(JSON.stringify(s), before);
});

test("PC: 地図は変更前と同じ場所・大きさで、階の全体を映す。スマホの並びから戻っても同じ", () => {
  const { maps, mini, plan } = views(1366, 768);
  const s = createGame(7);
  for (const phoneFirst of [false, true]) {
    if (phoneFirst) maps.update(s, false, true);
    maps.update(s, false);
    const css = miniCellPx(plan.board.width, s.map.width, 1, false);
    assert.deepEqual([mini.style.right, mini.style.bottom, mini.style.width, mini.style.height], ["4px", "", `${s.map.width * css}px`, `${s.map.height * css}px`]);
    assert.match(mini.style.top, /^calc\(4px \+ var\(--.+, 0px\)\)$/);
    assert.deepEqual([mini.width, mini.height], [s.map.width * css, s.map.height * css]);
  }
});
