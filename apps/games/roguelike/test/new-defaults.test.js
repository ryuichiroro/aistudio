// 新しく始める人の初期設定と、敵・仲間・申し出中の印（GD 219 章）。
import { test } from "node:test";
import assert from "node:assert/strict";
import { createControlSettingsStore, hasPlayed, startControlSettings } from "../src/ui/control-settings.js";
import { footMark } from "../src/ui/board-marks.js";
import { MOVED_KEYS, SAVE_KEYS } from "../src/data/save-keys.js";
import { ALLY_RING, FOE_FOOT, OFFER_FOOT } from "../src/data/board-view.js";
import { fromAscii } from "./helpers.js";

/** @param {Record<string, string>} [data] */
function open(data = {}) {
  const storage = { getItem: (/** @type {string} */ k) => data[k] ?? null, setItem: (/** @type {string} */ k, /** @type {string} */ v) => { data[k] = v; } };
  const { itemStep, bumpAttack } = startControlSettings(createControlSettingsStore(storage), storage);
  return { data, now: [itemStep, bumpAttack] };
}
const FRESH = ["auto", true], BEFORE = ["ask", false];

test("新しい保存データでは「自動で拾う」「ぶつかると攻撃」ON。遊び始めたあとに開き直しても変わらない", () => {
  const first = open();
  assert.deepEqual(first.now, FRESH);
  assert.deepEqual(open({ ...first.data, [SAVE_KEYS.save]: "{}", [SAVE_KEYS.guide]: "{}" }).now, FRESH);
  assert.deepEqual(open({ [SAVE_KEYS.sound]: "{}" }).now, FRESH, "音の設定だけなら、まだ遊んでいない");
});

test("遊んだ記録がある人は、設定を変えていなくても今までのまま", () => {
  const keys = [...Object.values(SAVE_KEYS).filter((k) => k !== SAVE_KEYS.sound), ...Object.values(MOVED_KEYS)];
  for (const key of keys) assert.deepEqual(open({ [key]: JSON.stringify({ v: 1, data: null }) }).now, BEFORE, key);
  const stored = (/** @type {object} */ data) => open({ [SAVE_KEYS.controls]: JSON.stringify({ v: 1, data }) }).now;
  assert.deepEqual(stored({ showPad: true }), BEFORE, "前の版の設定に足りない項目");
  assert.deepEqual(stored({ showPad: false, itemStep: "leave", bumpAttack: true }), ["leave", true]);
  assert.equal(hasPlayed({ getItem() { throw new Error("触れない"); } }), false);
});

test("敵・仲間・申し出中には違う種類の印が付き、化けている敵には付かない", () => {
  const s = fromAscii(["#####", "#@mM#", "#m..#", "#####"]);
  s.offer = /** @type {any} */ ({ ...s.monsters[0], id: undefined, x: 2, y: 2 });
  assert.deepEqual([s.monsters[0], s.allies[0], s.offer].map((u) => footMark(s, /** @type {object} */ (u))), ["foe", "ally", "offer"]);
  Object.assign(s.monsters[1], { disguised: true });
  assert.equal(footMark(s, s.monsters[1]), null, "印で正体が分からないように");
  assert.equal(footMark(s, s.player), null);
  assert.equal(new Set([FOE_FOOT.color, ALLY_RING.color, OFFER_FOOT.color]).size, 3);
});
