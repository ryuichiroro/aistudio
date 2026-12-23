// 反撃の構えの敵（GD 228 章）: 初めてのぶつかり攻撃を 1 回だけ止める。攻撃の結果は変えない。
import assert from "node:assert/strict";
import { test } from "node:test";
import { reduce } from "../src/core/reduce.js";
import { bumpsBraced } from "../src/core/command.js";
import { FOE_STYLES, STYLE_TEXT } from "../src/data/newcomers2.js";
import { SETTING_TIPS, TIP_RULES } from "../src/data/tips.js";
import { createTips } from "../src/input/tips.js";
import { fromAscii } from "./helpers.js";

const MOVE = /** @type {const} */ ({ type: "move", dir: "e" });
function setup() {
  /** @type {Map<string, string>} */
  const kept = new Map();
  const storage = { getItem: (/** @type {string} */ k) => kept.get(k) ?? null, setItem: (/** @type {string} */ k, /** @type {string} */ v) => { kept.set(k, v); } };
  let clock = 0;
  const s = fromAscii(["#####", "#@m.#", "#####"], { rooms: [{ x: 1, y: 1, w: 3, h: 1 }] });
  s.monsters[0].stance = 2;
  return { s, storage, tip: createTips(storage, () => clock), pass: () => { clock += TIP_RULES.holdMs; } };
}

test("初回だけ止まり、state もターンも変わらない。2 回目は今までどおり攻撃する", () => {
  const { s, storage, tip, pass } = setup();
  const before = structuredClone(s);
  assert.equal(tip.stops(s, MOVE, true), true);
  assert.deepEqual(s, before);
  assert.equal(tip(s, /** @type {any} */ ({ started: true, help: null, aiming: null, skillAim: null, equipPick: null }), true), SETTING_TIPS.stance);
  assert.equal(tip.stops(s, MOVE, true), true, "押しっぱなしの続きでは、まだ攻撃しない");
  pass();
  assert.equal(tip.stops(s, MOVE, true), false);
  assert.equal(reduce(s, MOVE).turn, s.turn + 1);
  assert.equal(createTips(storage).stops(s, MOVE, true), false, "見たことは残る");
});

test("ヒント OFF・ぶつかっても攻撃しない移動・メニューの「攻撃」では止めず、見たことにもしない", () => {
  const { s, tip } = setup();
  assert.equal(tip.stops(s, MOVE, false), false);
  assert.equal(tip.stops(s, { ...MOVE, bump: false }, true), false);
  assert.equal(tip.stops(s, { type: "attack", dir: "e" }, true), false);
  assert.equal(tip.stops(s, MOVE, true), true);
});

test("構えていない敵、眠りやひるみで動けない敵、見えていない敵では止まらない", () => {
  const change = (/** @type {(m: any) => void} */ f) => { const { s } = setup(); f(s.monsters[0]); return bumpsBraced(s, "e"); };
  assert.equal(change(() => {}), true);
  assert.equal(change((m) => { m.stance = 0; }), false);
  assert.equal(change((m) => { m.ail.sleep = 2; }), false);
  assert.equal(change((m) => { m.stagger = 0; }), false, "このターンひるんでいる");
  assert.equal(change((m) => { m.disguised = true; }), false);
});

test("構えたログのターン数は data の値から出る", () => {
  assert.ok(STYLE_TEXT.stance("ハリカエシ", FOE_STYLES.stance.turns).includes(`${FOE_STYLES.stance.turns} ターン待つか、離れて攻撃しよう`));
});
