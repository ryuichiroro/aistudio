// ボタンの共通の部品（GD 212 章）。押せる範囲の実寸はブラウザで確認する
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { BUTTON, DESIGN_VARS } from "../src/data/design.js";
import { PHONE_QUERY } from "../src/data/panel.js";
import { THEME } from "../src/data/view.js";
import { createButton, setCurrent, setDisabled, setLine } from "../src/ui/button.js";
import { contrast } from "./contrast.js";

const UI = new URL("../src/ui/", import.meta.url);
const css = readFileSync(new URL("../buttons.css", import.meta.url), "utf8");

/** buttons.css の中だけで使う変数と、倍率（ui/ui-scale.js） */
const OWN_VARS = new Set(["--px", "--face", "--light", "--shade", "--floor", "--line", "--edge", "--bottom", "--edge-bottom"]);

/** ボタンの作成に要る分だけの DOM */
class TestElement {
  className = "";
  type = "";
  /** @type {Record<string, string>} */
  dataset = {};
  /** @type {Map<string, string>} */
  attributes = new Map();
  /** @type {((e: any) => void)[]} */
  clicks = [];
  setAttribute(/** @type {string} */ key, /** @type {string} */ value) { this.attributes.set(key, value); }
  getAttribute(/** @type {string} */ key) { return this.attributes.get(key) ?? null; }
  addEventListener(/** @type {string} */ _type, /** @type {(e: any) => void} */ run) { this.clicks.push(run); }
  click() { for (const run of this.clicks) run({}); }
}
const doc = /** @type {any} */ ({ createElement: () => new TestElement() });
/** @param {() => void} onClick @param {object} options @returns {any} */
const make = (onClick, options) => createButton("", onClick, { ...options, doc });

test("5 種類のボタンが、種類の見た目・押したときの動作・使用不可の状態を持つ", () => {
  for (const kind of ["normal", "decide", "danger", "cancel", "small"]) {
    let pressed = 0;
    const b = make(() => { pressed++; }, { kind });
    assert.equal(b.type, "button");
    assert.deepEqual(b.className.split(" "), ["btn", `btn-${kind}`]);
    b.click();
    assert.equal(pressed, 1, kind);
    setDisabled(b, true);
    b.click();
    assert.equal(pressed, 1, `${kind}: 使用不可の間は動かない`);
    assert.equal(b.getAttribute("aria-disabled"), "true");
    setDisabled(b, false);
    b.click();
    assert.equal(pressed, 2, `${kind}: 戻すとまた押せる`);
    assert.equal(make(() => {}, { kind, disabled: true }).getAttribute("aria-disabled"), "true");
  }
  assert.equal(make(() => {}, {}).className, "btn btn-normal", "省くと通常");
});

test("選択中・切り替え・音の指定が付く", () => {
  const b = make(() => {}, { current: true, pressed: false, sound: "cancel", layout: "row" });
  assert.deepEqual([b.dataset.current, b.getAttribute("aria-pressed"), b.dataset.choiceSound], ["true", "false", "cancel"]);
  assert.equal(b.className, "btn btn-normal btn-row");
  setCurrent(b, false);
  assert.equal(b.dataset.current, "false");
});

test("種類ごとの見た目が buttons.css にあり、色は共通の値だけを使う", () => {
  /** @param {string} selector */
  const rule = (selector) => css.split("\n").find((l) => l.startsWith(`${selector} {`)) ?? "";
  for (const kind of ["decide", "danger"]) assert.match(rule(`.btn-${kind}`), new RegExp(`--face: var\\(--btn-${kind}-face\\).*color: var\\(--btn-${kind}-text\\)`));
  assert.match(rule(".btn-small"), /font-size: var\(--text-xs\)/);
  assert.ok(css.includes(`@media ${PHONE_QUERY}`), "指で操作する端末の条件は PHONE_QUERY と同じ");
  for (const [, name] of css.matchAll(/var\((--[\w-]+)/g)) assert.ok(OWN_VARS.has(name) || name in DESIGN_VARS, name);
  assert.doesNotMatch(css, /#[0-9a-f]{3,8}\b/i, "色を直書きしない");
});

test("5 種類のボタンの文字は、面の色に対して 4.5:1 以上。面に重ねる説明と印の文字も同じ", () => {
  const { normal, decide, danger, cancel, pressed } = BUTTON;
  const texts = { normal: normal.text, small: normal.text, "通常の説明": BUTTON.note, "悪い変化": BUTTON.warn, "選択中": THEME.accent, "良い変化": THEME.success };
  for (const [name, text] of Object.entries(texts)) assert.ok(contrast(text, normal.face) >= 4.5, `${name}: ${contrast(text, normal.face).toFixed(2)}`);
  for (const [name, b] of Object.entries({ decide, danger, cancel, pressed })) assert.ok(contrast(b.text, b.face) >= 4.5, `${name}: ${contrast(b.text, b.face).toFixed(2)}`);
});

test("線の色を変えても、なくしても、ほかの見た目は触らない", () => {
  /** @type {Record<string, string>} */
  const style = {};
  const b = /** @type {any} */ ({ style: { setProperty: (/** @type {string} */ k, /** @type {string} */ v) => { style[k] = v; }, removeProperty: (/** @type {string} */ k) => { delete style[k]; } } });
  setLine(b, "#fff");
  assert.deepEqual(style, { "--btn-line": "#fff" });
  setLine(b, null);
  assert.deepEqual(style, {});
});

/** 共通の部品を使わない所と理由 @type {Record<string, string>} */
const OWN_BUTTONS = {
  "button.js": "共通の部品そのもの",
  "title-screen.js": "ロゴの下の名前と称号と、画面の下のクレジット。見た目は title.css で決める（大きいボタンは共通の部品）",
  "changelog.js": "調整ログの「もっと見る」。文の中のリンクの見た目",
  "hero-preview.js": "開発用ページ（sprites.html?hero）だけで使う",
  "music-page.js": "開発用ページ（sprites.html?music）だけで使う",
};
/** ボタンの役割を持つ、カード・絵・欄 @type {Record<string, string>} */
const ROLE_BUTTONS = {
  "allies.js": "仲間のカード", "ally-order.js": "順番を並べる間の仲間のカード", "ally-phone.js": "スマホの仲間のカード", "dex-parts.js": "図鑑のカード", "inventory.js": "持ち物のマス", "map-view.js": "ミニマップと地図の絵", "passive-table.js": "パッシブの行（説明の全文を出す）", "status-bar.js": "名前と HP の表示",
};

test("src/ui のボタンは共通の部品で作る。例外は理由付きの一覧だけ", () => {
  const files = readdirSync(UI).filter((f) => f.endsWith(".js")).map((f) => ({ f, text: readFileSync(new URL(f, UI), "utf8") }));
  const using = (/** @type {RegExp} */ pattern) => files.filter(({ text }) => pattern.test(text)).map(({ f }) => f).sort();
  assert.deepEqual(using(/(createElement|\belement)\(\s*["'`]button["'`]|<button/), Object.keys(OWN_BUTTONS).sort());
  assert.deepEqual(using(/["'`]role["'`],\s*["'`]button["'`]|role=\\?["']button/), Object.keys(ROLE_BUTTONS).sort());
  for (const f of using(/createButton\(/)) if (f !== "button.js") assert.match(files.find((x) => x.f === f)?.text ?? "", /from "\.\/button\.js"/, f);
});
