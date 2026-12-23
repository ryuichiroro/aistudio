// 画面デザインの共通の値（GD 211 章）
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { DESIGN_VARS, Z } from "../src/data/design.js";
import { THEME } from "../src/data/view.js";
import { trackFocusSource } from "../src/ui/design-vars.js";

const UI = new URL("../src/ui/", import.meta.url);
const read = (/** @type {string} */ file, base = UI) => readFileSync(new URL(file, base), "utf8");

/** 相対輝度（WCAG） @param {string} hex */
function luminance(hex) {
  const [r, g, b] = [1, 3, 5].map((i) => Number.parseInt(hex.slice(i, i + 2), 16) / 255).map((c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

test("読む文字の灰色は、窓と背景のどちらの上でも 4.5:1 以上", () => {
  for (const ground of [THEME.panel, THEME.background]) {
    const [high, low] = [luminance(THEME.muted), luminance(ground)].sort((a, b) => b - a);
    const ratio = (high + 0.05) / (low + 0.05);
    assert.ok(ratio >= 4.5, `${ground}: ${ratio.toFixed(2)}`);
  }
});

test("読む文字と使用不可の灰色は別の名前と色", () => {
  assert.ok(THEME.muted && THEME.disabled);
  assert.notEqual(THEME.muted, THEME.disabled);
});

test("重なり順の数字を src/ui と title.css に直書きしない", () => {
  const sources = [...readdirSync(UI).map((f) => ({ f, text: read(f) })), { f: "title.css", text: read("../../title.css") }];
  for (const { f, text } of sources) assert.doesNotMatch(text, /(zIndex["']?\s*[:=]\s*|z-index["']?\s*[:,]\s*)["'`]?-?\d/, f);
});

/** 名前を付ける前（DESIGN1 より前）の、部品ごとの重なり順。書いてある順 @type {Record<string, number[]>} */
const BEFORE = {
  "aim.js": [1], "allies.js": [1], "foot.js": [1], "log-view.js": [1], "map-view.js": [1, 1], "menu.js": [1], "nushi-notice.js": [1], "overlay.js": [1], "stairs.js": [1],
  "learn.js": [2], "level-choice.js": [2], "pause.js": [2], "popup.js": [2], "screens.js": [2],
  "dex.js": [3], "help.js": [3], "sound-panel.js": [3], "expeditions.js": [4], "name-entry.js": [4], "audio-debug.js": [99],
  "music-page.css": [1], "../../title.css": [6, 2],
};

test("重なり順の前後関係は、名前を付ける前と同じ", () => {
  /** @type {{ name: string, old: number, now: number }[]} */
  const layers = Object.entries(BEFORE).flatMap(([file, olds]) => {
    const names = [...read(file).matchAll(/zIndex: Z\.(\w+)|z-index: var\(--z-(\w+)\)/g)].map((m) => m[1] ?? m[2]);
    assert.equal(names.length, olds.length, file);
    return names.map((name, i) => ({ name: `${file} ${name}`, old: olds[i], now: Number(/** @type {Record<string, string>} */ (Z)[name]) }));
  });
  for (const a of layers) for (const b of layers) assert.equal(Math.sign(a.now - b.now), Math.sign(a.old - b.old), `${a.name} と ${b.name}`);
  const used = readdirSync(UI).filter((f) => /\bZ\.\w+|--z-/.test(read(f)));
  assert.deepEqual(used.filter((f) => !(f in BEFORE)), [], "新しく重ねる部品は、この表にも足す");
});

test("CSS が使う共通の変数は、すべて定義されている", () => {
  const css = ["../../title.css", "../../help.css", "../../index.html", "music-page.css"].map((f) => read(f)).join("\n");
  for (const [, name] of css.matchAll(/var\((--(?:z|text|space|color|focus)-\w+)/g)) assert.ok(name in DESIGN_VARS, name);
});

test("選択枠の印は、フォーカスが移ったときの操作で決まる", () => {
  /** @type {Record<string, (e: any) => void>} */
  const on = {};
  const html = { dataset: /** @type {DOMStringMap} */ ({}) };
  trackFocusSource(/** @type {any} */ ({ documentElement: html, addEventListener: (/** @type {string} */ type, /** @type {(e: any) => void} */ run) => { on[type] = run; } }));
  on.pointerdown({});
  on.focusin({});
  assert.equal(html.dataset.focus, "pointer");
  on.keydown({ altKey: true });
  on.focusin({});
  assert.equal(html.dataset.focus, "pointer", "修飾キーとの組み合わせは数えない");
  on.keydown({});
  assert.equal(html.dataset.focus, "pointer", "マウスで選んだものに、あとから枠を出さない");
  on.focusin({});
  assert.equal(html.dataset.focus, "key");
});
