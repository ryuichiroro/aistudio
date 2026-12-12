// 画面の表示の整理（GD 37 章）: キーの表示の切り替えと、中身の量で盤面の拡大率が変わらないこと。
import test from "node:test";
import assert from "node:assert/strict";
import { keyHintsVisible, watchKeyHints } from "../src/input/key-hints.js";
import { keyParts, plainText } from "../src/ui/key-text.js";
import { createControlSettingsStore, loadControlSettings, nextKeyHints } from "../src/ui/control-settings.js";
import { applyLayout, initLayout, layoutPlan } from "../src/ui/layout.js";
import { fitScale } from "../src/ui/camera.js";
import { footTitle } from "../src/input/foot.js";
import { createPanel } from "../src/ui/panel.js";
import { createInventory } from "../src/ui/inventory.js";
import { createGame } from "../src/core/reduce.js";
import { BOARD_VIEW, CONTROL_SETTINGS, TEXT, TOUCH } from "../src/data/view.js";
import { PLAY_TEXT } from "../src/data/play-text.js";
import { GUIDE_PAGES, GUIDE_TEXT } from "../src/data/guide.js";
import { KEY_HINTS, PANEL } from "../src/data/panel.js";
import { KEY_BINDINGS } from "../src/data/keys.js";
import { INVENTORY_MAX } from "../src/data/rules.js";
import { ITEMS } from "../src/data/items.js";

/** 画面の大きさとデバイスピクセル比: スマホ縦・横、タブレット、PC */
const SCREENS = [[360, 640, 3], [375, 667, 2], [390, 844, 3], [412, 915, 2.6], [667, 375, 2], [844, 390, 3], [768, 1024, 2], [1280, 720, 1], [1920, 1080, 1]];

/** @param {number} w @param {number} h @param {number} ratio 盤面の px からその画面の拡大率（board.js と同じ計算） */
const scaleOf = (w, h, ratio) => fitScale(Math.floor(w * ratio), Math.floor(h * ratio), 16, BOARD_VIEW.minCells, (BOARD_VIEW.maxCellPx * ratio) / 16);

test("キーの表示: 自動はキーボードのときだけ。常に表示・表示しないは操作によらない。スマホでは常に隠す", () => {
  for (const [setting, byKeyboard, shown] of /** @type {const} */ ([["auto", true, true], ["auto", false, false], ["always", false, true], ["always", true, true], ["never", true, false], ["never", false, false]])) {
    assert.equal(keyHintsVisible(setting, byKeyboard, false), shown, `${setting} ${byKeyboard}`);
    assert.equal(keyHintsVisible(setting, byKeyboard, true), false, `スマホ ${setting} ${byKeyboard}`);
  }
});

test("キーの表示: キーを押すと出て、マウスかタップで隠れる。変わったときだけ知らせる", () => {
  const target = new EventTarget();
  let changes = 0;
  /** @type {import("../src/data/panel.js").KeyHints} */
  let setting = "auto";
  const hints = watchKeyHints({ target, phone: false, setting: () => setting, onChange: () => { changes++; } });
  const key = (extra = {}) => target.dispatchEvent(Object.assign(new Event("keydown"), extra));
  const tap = () => target.dispatchEvent(new Event("pointerdown"));
  assert.equal(hints.visible(), false, "最初は隠す");
  key({ ctrlKey: true });
  assert.equal(hints.visible(), false, "ブラウザのショートカットでは出さない");
  key(); key();
  assert.deepEqual([hints.visible(), changes], [true, 1]);
  tap(); tap();
  assert.deepEqual([hints.visible(), changes], [false, 2]);
  setting = "always";
  assert.equal(hints.visible(), true);
  key(); tap();
  assert.equal(changes, 2, "常に表示では変わらない");
});

test("キーの表示の文言: 隠すとキーの部分だけが消え、印は残らない", () => {
  assert.deepEqual(keyParts("{A|B}で開始"), [{ text: "A", when: "on" }, { text: "B", when: "off" }, { text: "で開始", when: "always" }]);
  const both = (/** @type {string} */ t) => [plainText(t, true), plainText(t, false)];
  assert.deepEqual(both(TEXT.inventoryItem("1", "薬草")), ["1 薬草", "薬草"]);
  assert.deepEqual(both(TEXT.inventoryTitle(3, 12)), ["持ち物 3/12（I）", "持ち物 3/12"]);
  assert.deepEqual(both(TEXT.alliesTitle(1, 3)), ["仲間 1/3（P）", "仲間 1/3"]);
  assert.deepEqual(both(TEXT.stairsGo), ["進む（Enter）", "進む"]);
  for (const [, text] of GUIDE_PAGES.flatMap((p) => p.items)) assert.doesNotMatch(plainText(text, false), /[{}]|（[A-Z]）|スペース/);
  for (const table of [TEXT, PLAY_TEXT, GUIDE_TEXT]) for (const [name, text] of Object.entries(table)) {
    if (typeof text !== "string" || name === "askHint") continue; // askHint は footTitle が印の中に入れる（下で確かめる）
    assert.doesNotMatch(plainText(text, true), /[{}]/, name);
    assert.doesNotMatch(plainText(text, false), /[{}]|Enter|Esc|番号キー|移動キー/, name);
  }
});

test("キーの表示: 足元の確認の見出しは、隠すとアイテムの名前だけになる", () => {
  const s = createGame(1);
  const on = { ...s, items: [{ kind: "herb", x: s.player.x, y: s.player.y }] };
  for (const foot of /** @type {const} */ ([{ step: "menu", cursor: 0, asked: true }, { step: "menu", cursor: 0 }])) {
    const title = footTitle(/** @type {any} */ (on), foot);
    assert.match(plainText(title, true), /番号キー/);
    assert.doesNotMatch(plainText(title, false), /\n|番号キー|Enter|[{}]/);
  }
});

test("キーの表示: 設定は 3 つを順に切り替わり、保存される。持ち物の番号キーの割り当ては残っている", () => {
  assert.deepEqual([...KEY_HINTS, KEY_HINTS[0]].slice(1), KEY_HINTS.map(nextKeyHints));
  assert.equal(CONTROL_SETTINGS.defaults.keyHints, "auto");
  /** @type {Map<string, string>} */
  const kept = new Map();
  const store = createControlSettingsStore({ getItem: (k) => kept.get(k) ?? null, setItem: (k, v) => { kept.set(k, v); } });
  store.save({ ...CONTROL_SETTINGS.defaults, keyHints: "never" });
  assert.equal(loadControlSettings(store).keyHints, "never");
  const slots = Object.values(KEY_BINDINGS).flatMap((a) => (a.type === "slot" ? [a.index] : []));
  assert.deepEqual([...new Set(slots)].sort((a, b) => a - b), Array.from({ length: INVENTORY_MAX }, (_, i) => i));
});

test("並べ方: どの画面でも盤面とパネルが表示領域に収まり、縦長では盤面が半分以上", () => {
  for (const [w, h] of SCREENS) {
    const p = layoutPlan(w, h);
    const name = `${w}x${h}`;
    assert.ok(p.board.width > 0 && p.board.height > 0, name);
    if (p.wide) assert.ok(p.board.width + p.side.width <= w && p.board.height + p.statusHeight <= h, name);
    else {
      assert.ok(p.board.width <= w && p.side.width <= w && p.board.height + p.statusHeight + p.side.height <= h, name);
      assert.ok(p.board.height >= h * 0.5, `${name} 盤面 ${p.board.height}`);
    }
  }
  assert.ok(PANEL.panelMin >= TOUCH.buttonSize * 3 + TOUCH.gap * 2, "8 方向パッドが情報欄に収まる");
});

/** style と中身だけを持つ、最小の要素（実際の大きさはブラウザで確かめる） */
class FakeElement {
  constructor() {
    this.style = /** @type {Record<string, any>} */ ({ setProperty() {} });
    this.dataset = /** @type {Record<string, string>} */ ({});
    this.children = /** @type {unknown[]} */ ([]);
  }
  addEventListener() {}
  append(/** @type {unknown[]} */ ...c) { this.children.push(...c); }
  replaceChildren(/** @type {unknown[]} */ ...c) { this.children = c; }
  getContext() { return { fillRect() {}, clearRect() {}, drawImage() {}, putImageData() {}, createImageData: (/** @type {number} */ w, /** @type {number} */ h) => ({ data: new Uint8ClampedArray(w * h * 4) }) }; }
}

test("持ち物が 0 個から 12 個に増え、ログが伸びても、盤面の大きさと拡大率は変わらない", (t) => {
  const make = () => /** @type {any} */ (new FakeElement());
  const g = /** @type {any} */ (globalThis);
  const before = g.document;
  g.document = { createElement: make, createTextNode: (/** @type {string} */ text) => text, documentElement: make(), body: make() };
  t.after(() => { g.document = before; });
  for (const [w, h, ratio] of SCREENS) {
    const parts = { root: make(), main: make(), status: make(), board: make(), side: make() };
    const inventory = createInventory(/** @type {any} */ ({ attach() {}, hide() {} }), () => {});
    const panel = createPanel({ items: inventory.element, allies: make(), pad: make() });
    initLayout(parts);
    const state = createGame(1);
    const seen = new Set();
    for (let n = 0; n <= INVENTORY_MAX; n++) {
      const now = { ...state, inventory: ITEMS.slice(0, n).map((i) => i.id), log: Array.from({ length: n * 4 }, () => "とても長いログの行".repeat(5)) };
      const plan = layoutPlan(w, h);
      applyLayout(parts, plan);
      panel.setTabs(plan.tabs);
      panel.update(now, { items: false, allies: false });
      inventory.update(now, false, !plan.tabs);
      assert.equal(/** @type {any} */ (inventory.element).children[1].children.length, Math.max(1, n), "持ち物欄の中身は増えている");
      for (const el of [parts.main, parts.board, parts.side]) assert.equal(el.style.flex, "none", "中身で伸び縮みしない");
      const px = (/** @type {string} */ v) => { assert.match(v, /^\d+px$/); return parseInt(v, 10); };
      const [bw, bh] = [px(parts.board.style.width), px(parts.board.style.height)];
      seen.add(JSON.stringify([bw, bh, scaleOf(bw, bh, ratio), parts.side.style.height]));
      for (const el of [inventory.element, panel.element]) assert.notEqual(el.style.overflowY ?? el.style.overflow, undefined, "枠の中でスクロールするか切る");
    }
    assert.equal(seen.size, 1, `${w}x${h}: ${[...seen]}`);
  }
});
