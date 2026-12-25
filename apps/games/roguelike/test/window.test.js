// 窓の共通の枠・タブ・小さな選択の窓の位置（GD 243 章）。見え方の実寸はブラウザで確認する
import { after, before, test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { fromAscii } from "./helpers.js";
import { El, installDom, removeDom, seen } from "./fake-dom.js";
import { ICON_PALETTE, UI_ICONS } from "../src/data/ui-icons.js";
import { TOOLBAR } from "../src/data/keys.js";
import { WINDOW } from "../src/data/design.js";
import { THEME } from "../src/data/view.js";
import { placeWindow } from "../src/ui/menu-place.js";
import { footOptions } from "../src/input/foot.js";
import { createFootDialog } from "../src/ui/foot.js";
import { createTabs, nextTab } from "../src/ui/tabs.js";
import { createMenuFrame, createWindow } from "../src/ui/window.js";

before(installDom);
after(removeDom);

const read = (/** @type {string} */ path) => readFileSync(new URL(path, import.meta.url), "utf8");
const UI = new URL("../src/ui/", import.meta.url);
const uiFiles = readdirSync(UI).filter((f) => f.endsWith(".js"));
/** @typedef {import("../src/ui/menu-place.js").Rect} Rect */
const fake = (/** @type {unknown} */ el) => /** @type {El} */ (/** @type {any} */ (el));

/** 共通の枠を使う窓。足したらここにも書く */
const FRAMED = [
  "aim.js", "dex.js", "end-screen.js", "expeditions.js", "foot.js", "help.js", "hunger-guide.js", "learn.js", "level-choice.js", "map-warp.js", "menu.js",
  "name-entry.js", "nushi-notice.js", "offer.js", "overlay.js", "pause.js", "popup.js", "sound-panel.js", "stairs.js", "title-asks.js",
];

test("窓はすべて共通の枠から作り、名前も枠が付ける", () => {
  const users = uiFiles.filter((f) => f !== "window.js" && /createWindow\(|createMenuFrame\(/.test(readFileSync(new URL(f, UI), "utf8")));
  assert.deepEqual(users.sort(), FRAMED);
  // 自分で data-dialog を付けてよいのは、窓を載せる幕と、枠がメニューの案内だけ
  const named = uiFiles.filter((f) => f !== "window.js" && /dataset\.dialog\s*=[^=]/.test(readFileSync(new URL(f, UI), "utf8")));
  assert.deepEqual(named.sort(), ["aim.js", "expeditions.js", "title-window.js"]);
});

test("枠の色は、ふつう・注意・小さなメニューの 3 種類だけ", () => {
  assert.deepEqual([WINDOW.normal, WINDOW.alert, WINDOW.menu], [THEME.accent, THEME.danger, THEME.muted]);
  const css = read("../windows.css").replace(/\/\*[\s\S]*?\*\//g, "");
  const lines = [...css.matchAll(/border(?:-color)?:\s*([^;]+);/g)].map((m) => m[1]);
  assert.deepEqual(lines, ["1px solid var(--win-normal)", "var(--win-alert)", "var(--win-menu)"]);
  // ほかの CSS は、窓の枠（.win そのもの）の線を変えない
  for (const file of ["title.css", "help.css", "achievements.css", "buttons.css", "ending.css"]) {
    for (const [, name, body] of read(`../${file}`).matchAll(/([^{}]*)\{([^{}]*)\}/g)) {
      if (/\.win(?![-\w])[^\s>]*\s*(,|$)/.test(name.trim())) assert.doesNotMatch(body, /border/, `${file}: ${name.trim()}`);
    }
  }
  // 窓の部品も、枠の線を直に書かない（申し出は、出た瞬間だけ光ってふつうの枠に戻る）
  for (const file of FRAMED.filter((f) => f !== "offer.js")) assert.doesNotMatch(readFileSync(new URL(file, UI), "utf8"), /\belement\.style[^\n]*border(?!Radius)/, file);
});

test("右上のボタンは、押すと閉じる操作を 1 回呼び、「閉じる」「戻る」を切り替えられる", () => {
  let closed = 0, outside = 0;
  const parent = new El();
  const win = createWindow("test", { onClose: () => { closed++; } });
  parent.append(fake(win.element));
  parent.addEventListener("click", () => { outside++; });
  assert.equal(win.element.style.display, "none");
  win.show(true);
  assert.equal(win.element.style.display, "flex");
  fake(win.close).click();
  assert.deepEqual([closed, outside], [1, 0], "外へは伝えない");
  assert.match(win.close?.className ?? "", /btn-cancel/);
  assert.match(fake(win.close).textContent, /^閉じる/);
  win.closeAs("back");
  assert.match(fake(win.close).textContent, /^戻る/);
  win.closeAs(null);
  assert.equal(win.close?.style.display, "none");
  assert.equal(createWindow("test", {}).close, null, "onClose がなければ出さない");
  assert.equal(createMenuFrame({ zIndex: "1" }).dataset.line, "menu");
});

test("下のボタンは、決める・ほか・取り消せない操作・やめるの順に並ぶ", () => {
  const win = createWindow("test", {});
  const button = (/** @type {string} */ kind) => Object.assign(new El(), { className: `btn btn-${kind}` });
  win.actions(/** @type {any} */ ([button("cancel"), button("danger"), button("normal"), button("decide")]));
  assert.deepEqual(fake(win.foot).children.map((b) => /** @type {any} */ (b).className), ["btn btn-decide", "btn btn-normal", "btn btn-danger", "btn btn-cancel"]);
});

test("タブは、左右で隣へ動き、端で止まる。上下では動かない", () => {
  const ids = ["a", "b", "c"];
  assert.deepEqual([nextTab(ids, "a", "e"), nextTab(ids, "b", "w"), nextTab(ids, "a", "w"), nextTab(ids, "c", "e")], ["b", "a", "a", "c"]);
  assert.deepEqual([nextTab(ids, "a", "n"), nextTab(ids, "a", "s"), nextTab(ids, "a", "ne")], [null, null, null]);
});

test("タブは、クリックと移動キーで同じ見た目と読み上げの選択状態になる", () => {
  let now = "a";
  const ids = ["a", "b", "c"];
  const panel = new El();
  const tabs = createTabs(ids.map((id) => ({ id, label: id })), { label: "試し", panel: /** @type {any} */ (panel), onPick: (id) => { now = id; tabs.set(id); } });
  const state = () => ids.map((id) => { const b = fake(tabs.buttons.get(id)); return [b.dataset.current === "true", b.getAttribute("aria-selected") === "true", /** @type {any} */ (b).tabIndex === 0]; });
  const only = (/** @type {string} */ id) => ids.map((x) => [x === id, x === id, x === id]);
  tabs.set("a");
  assert.deepEqual(state(), only("a"));
  fake(tabs.buttons.get("c")).click();
  assert.equal(now, "c");
  assert.deepEqual(state(), only("c"));
  tabs.set(nextTab(ids, "c", "w") ?? "c");
  assert.deepEqual(state(), only("b"));
  assert.equal(panel.getAttribute("role"), "tabpanel");
  assert.equal(panel.getAttribute("aria-labelledby"), tabs.buttons.get("b")?.id);
});

const hidden = (/** @type {Rect} */ a, /** @type {Rect} */ b) => a.left < b.left + b.width && b.left < a.left + a.width && a.top < b.top + b.height && b.top < a.top + a.height;
const CELL = 48;
const cell = (/** @type {number} */ x, /** @type {number} */ y) => ({ left: x * CELL, top: 60 + y * CELL, width: CELL, height: CELL });

test("足元・加護・階段の窓は、四隅でも通路でも画面に収まり、主人公に重ならず、置ける所があれば隣の仲間も隠さない", () => {
  for (const [w, h, cols, rows] of [[1366, 768, 18, 13], [390, 844, 8, 8]]) {
    const board = { left: 0, top: 60, width: cols * CELL, height: rows * CELL }, screen = { left: 0, top: 0, width: w, height: h };
    for (const size of [{ width: 230, height: 90 }, { width: 290, height: 280 }, { width: 366, height: 300 }]) {
      for (let x = 0; x < cols; x++) for (let y = 0; y < rows; y++) {
        for (const around of [[[1, 0], [-1, 0], [0, 1]], [[1, 0], [-1, 0]], [[0, 1], [0, -1]], [[1, 1], [-1, -1], [1, -1]]]) { // 部屋と、横・縦の通路
          const hero = cell(x, y), allies = around.map(([dx, dy]) => [x + dx, y + dy]).filter(([ax, ay]) => ax >= 0 && ay >= 0 && ax < cols && ay < rows).map(([ax, ay]) => cell(ax, ay));
          const at = { ...placeWindow(size, { areas: [board, screen], hero, allies }), ...size };
          const where = `${w} ${size.width}×${size.height} (${x},${y})`;
          assert.ok(at.left >= 0 && at.top >= 0 && at.left + size.width <= w && at.top + size.height <= h, `${where}: 画面に収まる`);
          assert.ok(!hidden(at, hero), `${where}: 主人公を隠さない`);
          if (!allies.some((a) => hidden(at, a))) continue;
          // 隠したなら、画面のどこ（4px おき）にも置けないこと
          for (let left = 0; left + size.width <= w; left += 4) for (let top = 0; top + size.height <= h; top += 4) {
            assert.ok([hero, ...allies].some((k) => hidden({ left, top, ...size }, k)), `${where}: (${left},${top}) なら隠さずに置ける`);
          }
        }
      }
    }
  }
});

test("どこに置いても重なるときは、主人公を優先する。開いている間は、隠し方が増えなければ動かさない", () => {
  const area = { left: 0, top: 0, width: 200, height: 100 }, size = { width: 140, height: 100 };
  const hero = { left: 150, top: 40, width: 20, height: 20 }, ally = { left: 40, top: 40, width: 20, height: 20 };
  const at = placeWindow(size, { areas: [area], hero, allies: [ally] });
  assert.ok(!hidden({ ...at, ...size }, hero));
  const small = { width: 40, height: 20 };
  const stay = { left: 3, top: 77 };
  assert.deepEqual(placeWindow(small, { areas: [area], hero, allies: [ally] }, stay), stay);
  assert.notDeepEqual(placeWindow(small, { areas: [area], hero, allies: [ally] }, { left: 145, top: 40 }), { left: 145, top: 40 }, "主人公に重なるようになったら動かす");
});

test("ボタンの印は、どれも同じ大きさで 2 色までのドット絵", () => {
  for (const { icon } of Object.values(TOOLBAR)) assert.ok(UI_ICONS[icon], icon);
  for (const [name, rows] of Object.entries(UI_ICONS)) {
    assert.equal(rows.length, 12, name);
    for (const row of rows) assert.match(row, /^[.#+]{12}$/, name);
  }
  assert.equal(Object.values(ICON_PALETTE).filter(Boolean).length, 2);
});

test("足元の窓のボタンは、番号キーと同じ順に並ぶ（「拾わない」は「今後表示しない」の前）", () => {
  const s = fromAscii(["#####", "#@..#", "#####"], { rooms: [{ x: 1, y: 1, w: 3, h: 1 }] });
  s.items = [{ x: s.player.x, y: s.player.y, kind: "herb" }];
  const foot = /** @type {const} */ ({ step: "menu", cursor: 0, asked: true, offerAuto: true });
  const dialog = createFootDialog({ onChoose() {}, space: () => null });
  dialog.update(s, foot);
  const labels = fake(dialog.element).querySelectorAll().map((b) => b.textContent);
  assert.deepEqual(labels.map((l) => l.replace(/^\d+\. /, "")), footOptions(s, foot).map((o) => o.label));
  assert.ok(labels.findIndex((l) => l.includes("拾わない")) < labels.findIndex((l) => l.includes("今後表示しない")));
});

test("足元の確認: 「拾わない」は「使う」と同じ見た目。「今後表示しない」は最後の小さいボタンで、補足と読み上げの名前が付く。ほかの窓の「やめる」は変えない", () => {
  const s = fromAscii(["#####", "#@..#", "#####"], { rooms: [{ x: 1, y: 1, w: 3, h: 1 }] });
  s.items = [{ x: s.player.x, y: s.player.y, kind: "herb" }];
  const chosen = /** @type {number[]} */ ([]);
  const buttons = (/** @type {import("../src/input/foot.js").FootView} */ foot) => {
    const dialog = createFootDialog({ onChoose: (i) => { chosen.push(i); }, space: () => null });
    dialog.update(s, foot);
    return { all: /** @type {any[]} */ (fake(dialog.element).querySelectorAll()), text: fake(dialog.element).textContent };
  };
  const { all, text } = buttons({ step: "menu", cursor: 0, asked: true, offerAuto: true });
  const [, use, leave, never] = all;
  assert.equal(all.length, 4);
  assert.match(leave.textContent, /拾わない/);
  assert.equal(leave.className, use.className);
  assert.equal(leave.getAttribute("aria-disabled"), null);
  assert.deepEqual(all.map((b) => b.dataset.current), ["true", undefined, undefined, undefined], "最初は「拾う」");
  assert.match(never.textContent, /今後表示しない$/);
  assert.equal(never.className, "btn btn-small");
  assert.match(never.getAttribute("aria-label"), /今後表示しない.*自動で拾う/);
  assert.match(seen(text), /自動で拾う・設定で戻せる/);
  leave.click();
  never.click();
  assert.deepEqual(chosen, [2, 3]);
  assert.equal(buttons({ step: "menu", cursor: 2, asked: true }).all[2].dataset.current, "true");
  for (const foot of /** @type {const} */ ([{ step: "menu", cursor: 0 }, { step: "swap", cursor: 0, asked: true }])) assert.match(buttons(foot).all.at(-1).className, /btn-cancel/);
});
