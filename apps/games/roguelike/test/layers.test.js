import assert from "node:assert/strict";
import { test } from "node:test";
import { createLayers } from "../src/ui/layers.js";

/** フォーカスと inert だけを扱うテスト用の DOM。実際の Tab の動きはブラウザで確認する */
class El {
  /** @type {El | null} */ parentElement = null;
  /** @type {El[]} */ children = [];
  /** @type {Record<string, string>} */ dataset = {};
  /** @type {Map<string, string>} */ attributes = new Map();
  inert = false;
  hidden = false;
  /** @param {{ activeElement: El | null, body: El }} doc @param {string} tagName @param {string} [textContent] */
  constructor(doc, tagName, textContent = "") { this.doc = doc; this.tagName = tagName; this.textContent = textContent; }
  /** @param {El[]} nodes */
  append(...nodes) { for (const n of nodes) { n.parentElement = this; this.children.push(n); } return this; }
  /** @param {El[]} nodes */
  replaceChildren(...nodes) {
    for (const n of this.children) { if (n.contains(this.doc.activeElement)) this.doc.activeElement = this.doc.body; n.parentElement = null; }
    this.children = [];
    this.append(...nodes);
  }
  /** @returns {El[]} */
  up() { return [this, ...(this.parentElement?.up() ?? [])]; }
  get isConnected() { return this.up().includes(this.doc.body); }
  /** @param {El | null} other */
  contains(other) { return other?.up().includes(this) ?? false; }
  /** @param {string} selector data-menu だけを使う */
  closest(selector) { return this.up().find((e) => selector === "[data-menu]" && "menu" in e.dataset) ?? null; }
  /** @returns {El[]} */
  all() { return this.children.flatMap((c) => [c, ...c.all()]); }
  querySelectorAll() { return this.all().filter((e) => e.tagName === "BUTTON"); }
  /** @param {string} k */
  getAttribute(k) { return this.attributes.get(k) ?? null; }
  /** @param {string} k */
  hasAttribute(k) { return this.attributes.has(k); }
  /** @param {string} k @param {string} v */
  setAttribute(k, v) { this.attributes.set(k, v); }
  /** @param {string} k */
  removeAttribute(k) { this.attributes.delete(k); }
  /** @param {number} v */
  set tabIndex(v) { this.setAttribute("tabindex", String(v)); }
  getClientRects() { return this.selectable ? [{}] : []; }
  matches() { return false; }
  get selectable() { return this.isConnected && !this.up().some((e) => e.inert || e.hidden); }
  focus() { if (this.selectable && (this.tagName === "BUTTON" || this.hasAttribute("tabindex"))) this.doc.activeElement = this; }
  blur() { if (this.doc.activeElement === this) this.doc.activeElement = this.doc.body; }
}
// instanceof HTMLElement を通すため
Object.assign(globalThis, { HTMLElement: El });

/** 冒険中の画面と、窓 2 つ・知らせの欄 */
function setup() {
  /** @type {Record<string, (e: any) => void>} */
  const on = {};
  const doc = /** @type {any} */ ({ activeElement: null, addEventListener: (/** @type {string} */ type, /** @type {(e: any) => void} */ run) => { on[type] = run; } });
  const el = (/** @type {string} */ tag, text = "") => new El(doc, tag, text);
  doc.body = doc.activeElement = el("BODY");
  doc.documentElement = el("HTML");
  const root = el("DIV");
  const [side, sheet, confirm, notice] = [el("DIV"), el("DIV"), el("DIV"), el("DIV")];
  notice.setAttribute("role", "status");
  const [first, open, ask, yes, no] = ["図鑑", "ステータス", "お別れ", "はい", "いいえ"].map((t) => el("BUTTON", t));
  side.append(first, open);
  sheet.append(ask);
  confirm.append(yes, no);
  sheet.hidden = confirm.hidden = true;
  doc.body.append(root.append(side, sheet, confirm, notice));
  const layers = createLayers(/** @type {any} */ (root), doc);
  /** @param {{ id: string, element: El, soft?: boolean, base?: boolean }[]} list */
  const show = (list, change = () => {}) => {
    layers.remember();
    for (const e of [sheet, confirm]) e.hidden = !list.some((l) => l.element === e);
    change();
    layers.update(/** @type {any} */ (list));
  };
  return { doc, on, el, show, side, sheet, confirm, notice, first, open, ask, yes, no };
}

test("窓を開くと背後は選べなくなり、閉じると元に戻って、開く前の部品に戻る", () => {
  const t = setup();
  t.open.focus();
  t.show([{ id: "sheet", element: t.sheet }]);
  assert.deepEqual([t.side.inert, t.sheet.inert, t.notice.inert], [true, false, false], "知らせの欄は読み上げを残す");
  assert.equal(t.doc.activeElement, t.sheet);
  t.show([]);
  assert.deepEqual([t.side.inert, t.sheet.inert, t.confirm.inert], [false, false, false]);
  assert.equal(t.doc.activeElement, t.open);
});

test("窓を 2 つ重ねると、いちばん上だけを選べる。順に閉じても、いちどに閉じても正しく戻る", () => {
  const t = setup();
  const [sheet, confirm] = [{ id: "sheet", element: t.sheet }, { id: "confirm", element: t.confirm }];
  t.open.focus();
  t.show([sheet]);
  t.ask.focus();
  t.show([sheet, confirm]);
  assert.deepEqual([t.side.inert, t.sheet.inert, t.confirm.inert], [true, true, false]);
  t.show([sheet]);
  assert.deepEqual([t.side.inert, t.sheet.inert, t.confirm.inert], [true, false, true]);
  assert.equal(t.doc.activeElement, t.ask);
  t.show([sheet, confirm]);
  t.yes.focus();
  t.show([]);
  assert.equal(t.side.inert, false);
  assert.equal(t.doc.activeElement, t.open);
});

test("同じ窓の中身が確認に替わっても、やめると、作り直された同じボタンに戻る", () => {
  const t = setup();
  t.open.focus();
  t.show([{ id: "sheet", element: t.sheet }]);
  t.ask.focus();
  t.show([{ id: "sheet:confirm", element: t.sheet }], () => t.sheet.replaceChildren(t.el("BUTTON", "別れる")));
  const again = t.el("BUTTON", "お別れ");
  t.show([{ id: "sheet", element: t.sheet }], () => t.sheet.replaceChildren(t.el("BUTTON", "食べる"), again));
  assert.equal(t.doc.activeElement, again);
  t.show([]);
  assert.equal(t.doc.activeElement, t.open);
});

test("開く前の部品が消えていても、エラーにならず、何も選ばない", () => {
  const t = setup();
  t.open.focus();
  t.show([{ id: "sheet", element: t.sheet }]);
  t.show([], () => t.side.replaceChildren(t.first));
  assert.equal(t.doc.activeElement, t.doc.body);
  assert.equal(t.side.inert, false);
});

test("小さなメニューから開いた窓を閉じると、メニューを開く前の部品に戻る", () => {
  const t = setup();
  const menu = t.el("DIV");
  menu.dataset.menu = "popup";
  const item = t.el("BUTTON", "装備する");
  t.side.append(menu.append(item));
  t.open.focus();
  t.on.focusin({ target: t.open });
  item.focus();
  t.show([{ id: "sheet", element: t.sheet }], () => { menu.hidden = true; });
  t.show([]);
  assert.equal(t.doc.activeElement, t.open);
});

test("背後をマウスで使える窓は、読み上げから隠すだけにして、Tab は窓の中を一周する", () => {
  const t = setup();
  t.open.focus();
  t.show([{ id: "offer", element: t.confirm, soft: true }]);
  assert.deepEqual([t.side.inert, t.side.getAttribute("aria-hidden")], [false, "true"]);
  const tab = (shiftKey = false) => { let stopped = false; t.on.keydown({ key: "Tab", shiftKey, preventDefault: () => { stopped = true; } }); return stopped; };
  t.no.focus();
  assert.ok(tab());
  assert.equal(t.doc.activeElement, t.yes);
  assert.ok(!tab(), "途中はブラウザに任せる");
  assert.ok(tab(true));
  assert.equal(t.doc.activeElement, t.no);
  t.show([]);
  assert.equal(t.side.getAttribute("aria-hidden"), null);
  assert.equal(t.doc.activeElement, t.open);
});

test("閉じたあとの Enter で同じ窓が開かないように、マウスで開いた窓と終了の画面では、押したボタンへ戻さない", () => {
  /** @param {"pointerdown" | "keydown"} by @param {"always" | "never"} [back] */
  const closeOver = (by, back) => {
    const t = setup();
    const home = back ? [{ id: "screens", element: t.side, base: true, back }] : [];
    t.show(home);
    t.open.focus();
    t.on[by]({ key: "Enter" });
    t.show([...home, { id: "sheet", element: t.sheet }]);
    t.show(home);
    return t.doc.activeElement === t.open ? "ボタン" : t.doc.activeElement === t.side ? "画面" : "なし";
  };
  assert.deepEqual([closeOver("pointerdown"), closeOver("keydown")], ["なし", "ボタン"], "冒険中");
  assert.deepEqual([closeOver("pointerdown", "never"), closeOver("keydown", "never")], ["画面", "画面"], "終了の画面（連れて帰らずに戻る）");
  assert.deepEqual([closeOver("pointerdown", "always"), closeOver("keydown", "always")], ["ボタン", "ボタン"], "タイトルのメニュー");
});
