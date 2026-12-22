import { test } from "node:test";
import assert from "node:assert/strict";
import { createTips } from "../src/input/tips.js";
import { ATTACK_BUMP_TIP, TIP_RULES, TIPS } from "../src/data/tips.js";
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
  let clock = 0;
  const tip = createTips(storage, () => clock);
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
  assert.equal(tip(s, v, true), TIPS.move, "自動移動で速く進んでも、読める時間は残す");
  clock += TIP_RULES.readMs;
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
  const s = fromAscii(["######", "#@M.>#", "######"]), v = playing();
  let clock = 0;
  const tip = createTips(memory(), () => clock);
  s.waypoints = [{ x: 2, y: 1, lit: false }];
  s.items = [{ kind: "herb", x: 2, y: 1 }];
  s.seen = s.seen.map(() => 1);
  s.monsters = [{ ...fromAscii(["m@"]).monsters[0], x: 0, y: 0, home: { x: 0, y: 0 }, disguised: true }]; // 階段を封印している、まだ正体の見えない中ボス
  for (const expected of [TIPS.move, TIPS.stairs, TIPS.waypoint, TIPS.ally, TIPS.item, null]) {
    assert.equal(tip(s, v, true), expected);
    s.turn += TIP_RULES.turns;
    clock += TIP_RULES.readMs;
  }
});

test("攻撃と角の説明は、出ている案内を待たずに 1 回だけ出る。攻撃の文は設定「ぶつかると攻撃」に合わせる", () => {
  const storage = memory();
  let clock = 0;
  const tip = createTips(storage, () => clock);
  const s = fromAscii(["#####", "#@.m#", "#####"]), v = playing();
  assert.equal(tip(s, v, true), TIPS.move);
  s.monsters[0].x = 2;
  assert.equal(tip(s, v, true), TIPS.attack);
  assert.equal(tip(s, v, true, true), ATTACK_BUMP_TIP);
  s.turn += TIP_RULES.turns;
  clock += TIP_RULES.readMs;
  assert.equal(tip(s, v, true), null);
  assert.equal(createTips(storage)(s, v, true), null, "再開しても繰り返さない");
  const c = fromAscii(["####", "#@##", "#.m#", "####"]);
  c.turn = s.turn;
  assert.equal(tip(c, v, true), TIPS.corner);
  c.turn += TIP_RULES.turns;
  clock += TIP_RULES.readMs;
  assert.equal(tip(c, v, true), null);
});
