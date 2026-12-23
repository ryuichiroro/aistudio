import { test } from "node:test";
import assert from "node:assert/strict";
import { titleMenuLayout } from "../src/ui/title-menu.js";
import { createTitleWindow, titleWindowPane } from "../src/ui/title-window.js";

/** パネルの移動と属性だけを扱うテスト用の DOM。実際の寸法はブラウザで確認する。 */
class TestNode {
  /** @type {TestNode | null} */
  parent = null;
  /** @type {TestNode[]} */
  children = [];
  /** @type {Record<string, string>} */
  dataset = {};
  /** @type {Map<string, string>} */
  attributes = new Map();
  style = { setProperty() {} };
  hidden = false;
  /** @param {TestNode} node @param {number} at */
  insert(node, at) {
    if (node.parent) node.parent.children.splice(node.parent.children.indexOf(node), 1);
    this.children.splice(at, 0, node);
    node.parent = this;
  }
  /** @param {TestNode} node */
  append(node) { this.insert(node, this.children.length); }
  /** @param {TestNode} node */
  before(node) { this.parent?.insert(node, this.parent.children.indexOf(this)); }
  /** @param {TestNode} node */
  after(node) { this.parent?.insert(node, this.parent.children.indexOf(this) + 1); }
  /** @param {string} key @param {string} value */
  setAttribute(key, value) { this.attributes.set(key, value); }
  /** @param {string} key */
  removeAttribute(key) { this.attributes.delete(key); }
  /** @param {string} key */
  hasAttribute(key) { return this.attributes.has(key); }
  addEventListener() {}
  focus() {}
}

test("タイトルから開く8画面は、すべてタイトルの幕の中に 1 つずつ置く", () => {
  const doc = /** @type {Document} */ (/** @type {unknown} */ ({
    createElement: () => new TestNode(), createComment: () => new TestNode(), activeElement: null,
  }));
  const root = new TestNode();
  const shared = createTitleWindow(doc);
  const panes = {
    name: new TestNode(), sound: new TestNode(), help: new TestNode(), dex: new TestNode(), expeditions: new TestNode(),
  };
  for (const key of /** @type {const} */ (["name", "sound", "help", "dex", "expeditions"])) {
    root.append(panes[key]);
    shared.register(key, /** @type {HTMLElement} */ (/** @type {unknown} */ (panes[key])));
  }
  const overlay = /** @type {TestNode} */ (/** @type {unknown} */ (shared.element));
  const normal = { started: false, naming: null, help: null, soundOpen: false, dexOpen: false };
  const screens = /** @type {const} */ ([
    ["name", { ...normal, naming: /** @type {const} */ ("first") }, false],
    ["expeditions", normal, true], // ストック
    ["expeditions", normal, true], // 実績
    ["sound", { ...normal, soundOpen: true }, false],
    ["help", { ...normal, help: 0 }, false],
    ["dex", { ...normal, dexOpen: true }, false],
    ["expeditions", normal, true], // 記録
    ["expeditions", normal, true], // クレジット
  ]);
  for (const [expected, view, expedition] of screens) {
    const selected = titleWindowPane(view, expedition);
    assert.equal(selected, expected);
    assert.ok(selected);
    shared.show(selected);
    assert.equal(overlay.hidden, false);
    assert.equal(overlay.children[0].children[0], panes[selected]);
    shared.show(null);
    assert.equal(panes[selected].parent, root);
  }
});

test("低い画面でもメニューの全行が画面に収まるよう縮む", () => {
  for (const compact of [false, true]) {
    for (const count of [4, 5]) {
      const rows = compact ? 3 : count;
      const large = titleMenuLayout(900, compact, count);
      assert.ok(large.row >= 44);
      for (const height of [320, 390, 480, 600]) {
        const fit = titleMenuLayout(height, compact, count);
        assert.ok(fit.row > 0 && fit.font <= large.font);
        assert.equal(fit.height, fit.primary + fit.row * (rows - 1) + fit.gap * (rows - 1) + fit.padding * 2 + 2);
        assert.ok(fit.height <= Math.floor(height * (compact ? 0.52 : 0.71)));
      }
    }
  }
});
