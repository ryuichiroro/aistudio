import { test } from "node:test";
import assert from "node:assert/strict";
import { createTips } from "../src/input/tips.js";
import { TIP_RULES, TIPS } from "../src/data/tips.js";
import { createControlSettingsStore, loadControlSettings } from "../src/ui/control-settings.js";
import { fromAscii } from "./helpers.js";

function memory() {
  const data = new Map();
  return {
    getItem: (/** @type {string} */ key) => data.get(key) ?? null,
    setItem: (/** @type {string} */ key, /** @type {string} */ value) => { data.set(key, value); },
  };
}
const playing = () => /** @type {import("../src/ui/render.js").ViewState} */ ({
  started: true, help: null, aiming: null, skillAim: null, equipPick: null,
});
const start = () => fromAscii(["#####", "#@..#", "#####"]);

test("ヒントは 1 階でだけ、ターンを進めずに順に表示し、再開しても同じ説明を繰り返さない", () => {
  const storage = memory();
  const tip = createTips(storage);
  const s = start(), v = playing();
  const before = structuredClone(s);
  assert.equal(tip(s, v, false), null);
  assert.equal(tip({ ...s, floor: 2 }, v, true), null);
  assert.equal(tip(s, v, true), TIPS.move);
  assert.deepEqual(s, before);
  s.player.skills = [{ id: "needle", cd: 0 }];
  s.turn += TIP_RULES.turns - 1;
  assert.equal(tip(s, v, true), TIPS.move);
  s.turn++;
  assert.equal(tip(s, v, true), TIPS.skill);
  assert.equal(createTips(storage)(s, v, true), null);
});

test("タイトル・遊び方・設定・選択中は案内を消し、未表示の項目を既読にしない", () => {
  const tip = createTips(memory()), s = start(), v = playing();
  for (const overlay of [{ started: false }, { help: 0 }, { soundOpen: true }, { mapOpen: true }, { equipPick: 0 }]) {
    assert.equal(tip(s, { ...v, ...overlay }, true), null);
  }
  assert.equal(tip({ ...s, stairsPrompt: true }, v, true), null);
  assert.equal(tip({ ...s, levelChoice: { level: 2, options: [], pending: [] } }, v, true), null);
  assert.equal(tip(s, v, true), TIPS.move);
  assert.equal(tip(s, { ...v, dexOpen: true }, true), null);
  assert.equal(tip(s, v, true), TIPS.move);
});

test("隣の敵と低 HP を優先し、擬態した敵を知らせない", () => {
  const s = fromAscii(["#####", "#@m.#", "#####"]), v = playing();
  assert.equal(createTips(memory())(s, v, true), TIPS.attack);
  s.monsters[0].disguised = true;
  assert.equal(createTips(memory())(s, v, true), TIPS.move);
  s.player.hp = 1;
  assert.equal(createTips(memory())(s, v, true), TIPS.rest);
});

test("旧設定はヒント ON、OFF は再読み込み後も保持する", () => {
  const store = createControlSettingsStore(memory());
  store.save({ showPad: true });
  const settings = loadControlSettings(store);
  assert.equal(settings.tips, true);
  store.save({ ...settings, tips: false });
  assert.equal(loadControlSettings(store).tips, false);
});

test("加入・道しるべ・階段・アイテムは条件が重なっても一つずつ出す", () => {
  const s = fromAscii(["######", "#@M..#", "######"]), v = playing();
  const tip = createTips(memory());
  s.waypoints = [{ x: 2, y: 1, lit: false }];
  s.items = [{ kind: "herb", x: 2, y: 1 }];
  s.midRoom = { x: 1, y: 1, w: 4, h: 1 };
  s.omen = true;
  for (const expected of [TIPS.move, TIPS.ally, TIPS.waypoint, TIPS.stairs, TIPS.item, null]) {
    assert.equal(tip(s, v, true), expected);
    s.turn += TIP_RULES.turns;
  }
});
