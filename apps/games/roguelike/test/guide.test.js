// 遊び方の画面（GD 49 章）: めくり方と、章の中身。
import { test } from "node:test";
import assert from "node:assert/strict";
import { guideStep, isGuideSeen } from "../src/input/guide.js";
import { CONTROLS_HELP, GUIDE_PAGES, KEYS_HELP, RECOMMENDED_HELP } from "../src/data/guide.js";
import { ATTACK_BUMP_TIP, PC_TIPS } from "../src/data/tips.js";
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
  for (const p of GUIDE_PAGES.slice(0, -1)) assert.ok(p.title && p.items.length >= 3 && p.items.every(([a, b]) => a && b), p.title);
  assert.equal(GUIDE_PAGES[last].items.length, 0);
  assert.ok(CONTROLS_HELP.length > 5 && KEYS_HELP.length > 3);
  assert.ok(TOOLBAR.some((b) => b.input.type === "help" && b.label === "遊び方"));
});

test("見たかの保存値の形", () => {
  assert.ok(isGuideSeen({ seen: true }));
  for (const bad of [null, {}, { seen: 1 }, "seen"]) assert.ok(!isGuideSeen(bad));
});

/** 文言 → 書いてあるキー（KeyboardEvent.code）と、割り当てられているはずの操作 @type {readonly (readonly [string, readonly string[], object | readonly object[]])[]} */
const WRITTEN = [
  ["移動は WASD", ["KeyW", "KeyA", "KeyS", "KeyD"], ["n", "w", "s", "e"].map((dir) => ({ type: "move", dir }))],
  ["Q・E・Z・C", ["KeyQ", "KeyE", "KeyZ", "KeyC"], ["nw", "ne", "sw", "se"].map((dir) => ({ type: "move", dir }))],
  ["移動: 矢印", ["ArrowUp", "ArrowLeft", "ArrowDown", "ArrowRight"], ["n", "w", "s", "e"].map((dir) => ({ type: "move", dir }))],
  ["斜めは 7・9・1・3", ["Numpad7", "Numpad9", "Numpad1", "Numpad3"], ["nw", "ne", "sw", "se"].map((dir) => ({ type: "move", dir }))],
  ["足踏みは 5", ["Numpad5"], { type: "wait" }],
  ["攻撃: F", ["KeyF"], { type: "attack" }],
  ["向きだけ変える: X", ["KeyX"], { type: "turn" }],
  ["足元: G", ["KeyG"], { type: "foot" }],
  ["階段を降りる: 階段の上で Enter", ["Enter", "NumpadEnter"], { type: "confirm" }],
  ["持ち物: I", ["KeyI"], { type: "inventory" }],
  ["仲間: P", ["KeyP"], { type: "allies" }],
  ["作戦（全員）: R", ["KeyR"], { type: "tactic", id: null }],
  ["ステータス: T", ["KeyT"], { type: "status" }],
  ["全体マップ: M", ["KeyM"], { type: "map" }],
  ["スキル 1〜6: Y U J K L N", SKILL_KEY_LABELS.map((k) => `Key${k}`), SKILL_KEY_LABELS.map((_, slot) => ({ type: "skill", slot }))],
  ["図鑑: B", ["KeyB"], { type: "dex" }],
  ["設定: O", ["KeyO"], { type: "sound" }],
  ["遊び方: H か ?", ["KeyH", "Slash"], { type: "help" }],
  ["メニュー: Esc", ["Escape"], { type: "close" }],
];

test("遊び方とヒントに書いたキーは、実際の割り当てと一致し、書き漏れもない", () => {
  const text = [...RECOMMENDED_HELP, ...KEYS_HELP].join("\n");
  for (const [words, codes, actions] of WRITTEN) {
    assert.ok(text.includes(words), words);
    codes.forEach((code, i) => assert.deepEqual(KEY_BINDINGS[code], Array.isArray(actions) ? actions[i] : actions, `${words}: ${code}`));
  }
  assert.match(text, /足踏み）: スペース/);
  assert.match(PC_TIPS.move, /移動は WASD.*Q・E・Z・C.*待つのはスペース/);
  assert.deepEqual(KEY_BINDINGS.Space, { type: "wait" });
  for (const t of [PC_TIPS.attack, ATTACK_BUMP_TIP.pc]) assert.match(t, /\{[^}]*F でも攻撃/);
  const covered = new Set(WRITTEN.flatMap(([, codes]) => codes));
  for (const code of Object.keys(KEY_BINDINGS)) if (/^Key/.test(code)) assert.ok(covered.has(code), `${code} が遊び方にない`);
  const letters = `${text}\n${PC_TIPS.move}`.replace(/Enter|Esc|PC|WASD/g, "").match(/[A-Z]/g) ?? [];
  for (const k of letters) assert.ok(KEY_BINDINGS[`Key${k}`], `割り当てのないキー ${k}`);
});

test("操作の章は、PC ではおすすめの操作が先頭、その下にほかの操作。ほかの操作に同じキーを繰り返さない", () => {
  assert.match(RECOMMENDED_HELP[0], /おすすめの操作（PC）/);
  assert.match(KEYS_HELP[0], /ほかの操作/);
  assert.doesNotMatch(KEYS_HELP.join("\n"), /WASD|QEZC|スペース/);
  assert.doesNotMatch(CONTROLS_HELP.join("\n").replaceAll("HP", "").replaceAll("Lv", ""), /[A-Z]/, "指で操作する端末にも出す一覧にはキーを書かない");
});
