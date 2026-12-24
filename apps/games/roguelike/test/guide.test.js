// 遊び方の画面（GD 49・230 章）: めくり方と、章の中身。画面の動きは help.test.js
import { test } from "node:test";
import assert from "node:assert/strict";
import { guideStep, isGuideSeen } from "../src/input/guide.js";
import { GUIDE_PAGES } from "../src/data/guide.js";
import { CONTROLS, keyName } from "../src/data/guide-controls.js";
import { ATTACK_BUMP_TIP, PC_TIPS } from "../src/data/tips.js";
import { RECRUIT } from "../src/data/rules.js";
import { KEY_BINDINGS, SKILL_KEY_LABELS, TOOLBAR } from "../src/data/keys.js";

const last = GUIDE_PAGES.length - 1;

test("左右でめくり、端で止まる。Enter は次へ進み、最後の章で閉じる。Esc と H はいつでも閉じる", () => {
  assert.equal(guideStep(0, { type: "move", dir: "e" }), 1);
  assert.equal(guideStep(1, { type: "move", dir: "w" }), 0);
  assert.equal(guideStep(0, { type: "move", dir: "w" }), 0);
  assert.equal(guideStep(last, { type: "move", dir: "e" }), last);
  assert.equal(guideStep(2, { type: "move", dir: "n" }), 2);
  assert.equal(guideStep(0, { type: "confirm" }), 1);
  assert.equal(guideStep(last, { type: "confirm" }), null);
  for (const type of /** @type {const} */ (["close", "help"])) assert.equal(guideStep(1, { type }), null);
  assert.equal(guideStep(0, { type: "slot", index: 3 }), 3);
  assert.equal(guideStep(0, { type: "slot", index: 8 }), 0, "ない章には移らない");
  assert.equal(guideStep(1, { type: "wait" }), 1);
});

test("章は題と説明を持ち、最後は操作の一覧。見返すためのボタンが常に出ている", () => {
  for (const p of GUIDE_PAGES.slice(0, -1)) assert.ok(p.title && p.items.length >= 3, p.title);
  for (const { title, lines } of GUIDE_PAGES.flatMap((p) => p.items)) {
    assert.ok(title.trim() && lines.length > 0, title);
    for (const l of lines) assert.ok(typeof l === "string" ? l.trim() : l.name.trim() && l.text.trim(), title);
  }
  assert.equal(GUIDE_PAGES[last].items.length, 0);
  assert.ok(TOOLBAR.some((b) => b.input.type === "help" && b.label === "遊び方"));
  assert.ok(TOOLBAR.some((b) => b.input.type === "dex" && b.label === "記録"));
});

test("見たかの保存値の形", () => {
  assert.ok(isGuideSeen({ seen: true }));
  for (const bad of [null, {}, { seen: 1 }, "seen"]) assert.ok(!isGuideSeen(bad));
});

const DIRS = { n: { type: "move", dir: "n" }, w: { type: "move", dir: "w" }, s: { type: "move", dir: "s" }, e: { type: "move", dir: "e" }, nw: { type: "move", dir: "nw" }, ne: { type: "move", dir: "ne" }, sw: { type: "move", dir: "sw" }, se: { type: "move", dir: "se" } };
const STRAIGHT = [DIRS.n, DIRS.w, DIRS.s, DIRS.e], DIAGONAL = [DIRS.nw, DIRS.ne, DIRS.sw, DIRS.se];
const slots = (/** @type {number} */ from, /** @type {number} */ to) => Array.from({ length: to - from }, (_, i) => ({ type: "slot", index: from + i }));

/** 操作名 → 載せたキーに割り当てられているはずの操作（書いてある順） @type {Readonly<Record<string, readonly object[]>>} */
const EXPECTED = {
  "移動": [...STRAIGHT, ...STRAIGHT, DIRS.n, DIRS.w, DIRS.s, DIRS.e],
  "斜めに移動": [...DIAGONAL, ...DIAGONAL],
  "攻撃": [{ type: "attack" }],
  "足踏み": [{ type: "wait" }, { type: "wait" }],
  "階段を降りる": [{ type: "confirm" }],
  "向きだけ変える": [{ type: "turn" }],
  "スキル 1〜6": SKILL_KEY_LABELS.map((_, slot) => ({ type: "skill", slot })),
  "持ち物を使う": [{ type: "inventory" }, ...slots(0, 12)],
  "足元": [{ type: "foot" }],
  "作戦（全員）": [{ type: "tactic", id: null }],
  "作戦（1 体）": [{ type: "allies" }, ...slots(0, RECRUIT.maxAllies)],
  "全体マップ": [{ type: "map" }],
  "ステータス": [{ type: "status" }],
  "記録": [{ type: "dex" }],
  "設定": [{ type: "sound" }],
  "遊び方": [{ type: "help" }, { type: "help" }],
  "決める・閉じる": [{ type: "confirm" }, { type: "close" }],
  "メニュー": [{ type: "close" }],
};
const operations = (/** @type {import("../src/data/guide-controls.js").Device} */ device) => CONTROLS[device].groups.flatMap((g) => g.operations);
const codesOf = (/** @type {import("../src/data/guide-controls.js").Operation} */ o) => o.ways.flat().flatMap((s) => s.keys ?? []);

test("操作の章のキーは実際の割り当てと一致し、割り当てのあるキーがすべて載っている", () => {
  const listed = new Set();
  for (const o of operations("pc")) {
    const codes = codesOf(o);
    codes.forEach((c) => listed.add(c));
    assert.deepEqual(codes.map((c) => KEY_BINDINGS[c]), EXPECTED[o.name] ?? [], o.name);
  }
  for (const name of Object.keys(EXPECTED)) assert.ok(operations("pc").some((o) => o.name === name), name);
  // テンキーの Enter は枠でなく補足に書く
  assert.match(operations("pc").find((o) => o.name === "階段を降りる")?.note ?? "", /テンキーの Enter/);
  assert.deepEqual(KEY_BINDINGS.NumpadEnter, KEY_BINDINGS.Enter);
  assert.deepEqual(Object.keys(KEY_BINDINGS).filter((c) => !listed.has(c) && c !== "NumpadEnter"), [], "遊び方にないキー");
  assert.deepEqual(["KeyW", "Digit0", "Numpad7", "Slash", "Space", "Escape", "ArrowUp"].map(keyName), ["W", "0", "7", "?", "スペース", "Esc", "↑"]);
});

test("操作の章は、おすすめが先頭で、まとまりは 3 つ。どの行も操作名と押し方があり、スマホにはキーを書かない", () => {
  assert.deepEqual(CONTROLS.pc.lead[0].keys, ["KeyW", "KeyA", "KeyS", "KeyD"]);
  assert.match(CONTROLS.pc.lead[1].text ?? "", /クリック/);
  for (const device of /** @type {const} */ (["pc", "touch"])) {
    assert.deepEqual(CONTROLS[device].groups.map((g) => g.title), ["動く・戦う", "持ち物・仲間・技", "画面を開く"]);
    for (const o of operations(device)) {
      assert.ok(o.name.trim() && o.ways.length > 0 && o.note !== "", o.name);
      for (const s of o.ways.flat()) assert.ok(s.text?.trim() || (s.keys?.length ?? 0) > 0, o.name);
    }
  }
  assert.ok(operations("touch").every((o) => codesOf(o).length === 0));
  assert.doesNotMatch(JSON.stringify(CONTROLS.touch).replace(/"[a-z]+":|HP|Lv|OFF/g, ""), /[A-Z]|クリック/);
});

test("ヒントに書いたキーも、実際の割り当てと一致する", () => {
  assert.match(PC_TIPS.move, /移動は WASD.*Q・E・Z・C.*待つのはスペース/);
  for (const t of [PC_TIPS.attack, ATTACK_BUMP_TIP.pc]) assert.match(t, /\{[^}]*F でも攻撃/);
  for (const k of PC_TIPS.move.replace(/PC|WASD/g, "").match(/[A-Z]/g) ?? []) assert.ok(KEY_BINDINGS[`Key${k}`], `割り当てのないキー ${k}`);
});
