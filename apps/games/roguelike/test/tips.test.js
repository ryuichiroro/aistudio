import { test } from "node:test";
import assert from "node:assert/strict";
import { createTips } from "../src/input/tips.js";
import { ATTACK_BUMP_TIP, ITEM_AUTO_TIP, MOVE_BUMP_TIP, MOVE_PAD_TIP, PC_TIPS, SETTING_TIPS, TIP_RULES, TIPS } from "../src/data/tips.js";
import { createControlSettingsStore, loadControlSettings } from "../src/ui/control-settings.js";
import { plainText } from "../src/ui/key-text.js";
import { GUIDE_PAGES, guideText } from "../src/data/guide.js";
import { bumpsFoe } from "../src/core/command.js";
import { fromAscii } from "./helpers.js";

function memory() {
  const data = new Map();
  return {
    getItem: (/** @type {string} */ key) => data.get(key) ?? null,
    setItem: (/** @type {string} */ key, /** @type {string} */ value) => { data.set(key, value); },
  };
}
const playing = () => /** @type {import("../src/ui/render.js").ViewState} */ ({
  started: true, help: null, aiming: null, skillAim: null, equipPick: null, phone: true, showPad: true,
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
  assert.equal(tip(s, v, true), TIPS.hold);
  s.turn += TIP_RULES.turns;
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
  for (const expected of [TIPS.support, TIPS.move, TIPS.hold, TIPS.stairs, TIPS.waypoint, TIPS.ally, TIPS.item, null]) {
    assert.equal(tip(s, v, true), expected);
    s.turn += TIP_RULES.turns;
    clock += TIP_RULES.readMs;
  }
});

test("攻撃と角の説明は、出ている案内を待たずに 1 回だけ出る。攻撃の文は設定「ぶつかると攻撃」に合わせる", () => {
  const storage = memory();
  let clock = 0;
  const tip = createTips(storage, () => clock);
  tip.held();
  const s = fromAscii(["#####", "#@.m#", "#####"]), v = playing();
  assert.equal(tip(s, v, true), TIPS.move);
  s.monsters[0].x = 2;
  assert.equal(tip(s, v, true), TIPS.attack);
  assert.equal(tip(s, v, true, true), ATTACK_BUMP_TIP.touch);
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

test("PC ではおすすめの操作が、指で操作する端末では今のヒントが、初回だけ出る。指で操作する端末にはキーを書かない", () => {
  for (const phone of [false, true]) {
    const storage = memory();
    let clock = 0;
    const tip = createTips(storage, () => clock);
    const s = start(), v = { ...playing(), phone };
    assert.equal(tip(s, v, true), phone ? TIPS.move : PC_TIPS.move);
    if (phone) {
      s.turn += TIP_RULES.turns;
      clock += TIP_RULES.readMs;
      assert.equal(tip(s, v, true), TIPS.hold);
    }
    s.turn += TIP_RULES.turns;
    clock += TIP_RULES.readMs;
    assert.equal(tip(s, v, true), null);
    assert.equal(createTips(storage)(s, v, true), null, "開き直しても出ない");
  }
  for (const text of [...Object.values(TIPS), ATTACK_BUMP_TIP.touch]) assert.doesNotMatch(plainText(text, false).replaceAll("HP", ""), /[A-Z]|スペース|キー/, text);
  assert.doesNotMatch(PC_TIPS.move, /[{}]/, "「キーの表示」が OFF でも読める");
});

test("PC のヒントは、おすすめの操作と攻撃・スキルの説明で同じ文を繰り返さず、「押す」と「クリック」を混ぜない", () => {
  const lines = [...Object.values(PC_TIPS), ATTACK_BUMP_TIP.pc].map((t) => plainText(t, true));
  const sentences = lines.flatMap((t) => t.split("。").filter(Boolean));
  assert.equal(new Set(sentences).size, sentences.length);
  for (const t of lines) assert.ok(!t.includes("押"), t);
  const s = fromAscii(["#####", "#@m.#", "#####"]);
  assert.equal(createTips(memory())(s, { ...playing(), phone: false }, true), PC_TIPS.attack);
  assert.equal(createTips(memory())(s, { ...playing(), phone: false }, true, true), ATTACK_BUMP_TIP.pc);
});

test("開始時・最初の戦闘・アイテムのヒントは、今の設定の動きに合わせる", () => {
  const empty = start(), foe = fromAscii(["#####", "#@m.#", "#####"]), pc = { ...playing(), phone: false };
  assert.equal(createTips(memory())(empty, pc, true, true, true), MOVE_BUMP_TIP);
  assert.equal(createTips(memory())(empty, pc, true, false, false), PC_TIPS.move);
  assert.equal(createTips(memory())(empty, playing(), true, true, true), TIPS.move, "指で操作する端末は今のまま");
  assert.equal(createTips(memory())(foe, playing(), true, true, true), ATTACK_BUMP_TIP.touch);
  assert.match(MOVE_BUMP_TIP, /WASD.*Q・E・Z・C.*スペース.*移動で攻撃/);
  for (const bump of [ATTACK_BUMP_TIP.pc, ATTACK_BUMP_TIP.touch, MOVE_BUMP_TIP]) assert.doesNotMatch(bump, /攻撃にはならない/);
  const lying = start();
  lying.items = [{ kind: "herb", x: 2, y: 1 }];
  for (const auto of [true, false]) {
    const storage = memory();
    storage.setItem(TIP_RULES.key, JSON.stringify({ v: TIP_RULES.version, data: ["move", "hold"] }));
    assert.equal(createTips(storage)(lying, playing(), true, true, auto), auto ? ITEM_AUTO_TIP : TIPS.item);
  }
});

test("援護の並び方は、仲間が初めて加わったときに 1 回だけ、どの階でも出す。遊び方から読み直せる", () => {
  const storage = memory();
  const tip = createTips(storage, () => 0);
  const alone = start(), v = playing();
  assert.equal(tip(alone, v, true), TIPS.move);
  const s = { ...fromAscii(["#####", "#@M.#", "#####"]), turn: alone.turn };
  assert.equal(tip(s, v, true), TIPS.support, "出ている案内を待たない");
  assert.equal(createTips(storage, () => 0)({ ...s, floor: 3 }, v, true), null, "2 回目は出ない");
  assert.equal(createTips(memory(), () => 0)({ ...s, floor: 3 }, v, true), TIPS.support);
  assert.ok(GUIDE_PAGES.some((p) => p.items.some((i) => i.title === "援護" && guideText(i).includes("一直線"))));
});

test("スマホで初めて移動のヒントを出すときだけ、8 方向のボタンの設定を伝える。もう出している人と PC には足さない", () => {
  const storage = memory(), s = start(), v = { ...playing(), showPad: false };
  assert.equal(createTips(storage)(s, v, true), TIPS.move + MOVE_PAD_TIP);
  createTips(storage).held();
  assert.equal(createTips(storage)(s, v, true), null, "1 回だけ");
  assert.equal(createTips(memory())(s, { ...v, phone: false }, true), PC_TIPS.move);
});

test("「ぶつかると攻撃」が OFF で敵の方へ動いたときの案内は、どの階でも 1 回だけ。ヒントが OFF なら出さず、見たことにもしない", () => {
  const storage = memory(), s = fromAscii(["#####", "#@m.#", "#####"]), v = playing();
  s.floor = 3;
  let clock = 0;
  const tip = createTips(storage, () => clock);
  assert.equal(tip.bumped(s, false), false);
  assert.equal(tip(s, v, false), null);
  assert.equal(tip.bumped(s, true), true);
  assert.equal(tip(s, v, true), SETTING_TIPS.bumpOff);
  s.turn += TIP_RULES.turns;
  assert.equal(tip(s, v, true), SETTING_TIPS.bumpOff, "読む時間は残す");
  clock += TIP_RULES.readMs;
  assert.equal(tip(s, v, true), null);
  assert.equal(tip.bumped(s, true), false);
  const again = createTips(storage);
  assert.equal(again.bumped(s, true), false, "開き直しても 2 回目は出ない");
  assert.equal(again({ ...s, floor: 1 }, v, true), TIPS.attack, "ほかのヒントの既読は変わらない");
  assert.deepEqual([bumpsFoe(s, "e"), bumpsFoe(s, "w")], [true, false]);
  s.monsters[0].disguised = true;
  assert.equal(bumpsFoe(s, "e"), false, "化けた敵がいることは知らせない");
});

test("長押しの案内は、指で操作する端末だけに、移動の案内の次に 1 回だけ出る。先に長押しした人には出ない（GD 244 章）", () => {
  const old = () => { const storage = memory(); storage.setItem(TIP_RULES.key, JSON.stringify({ v: TIP_RULES.version, data: ["move", "unequip", "hunger"] })); return storage; }; // 前からある既読の記録
  const s = start(), v = playing(), storage = old();
  assert.equal(createTips(storage)(s, v, true), TIPS.hold);
  assert.equal(createTips(storage)(s, v, true), null, "1 回だけ");
  assert.equal(createTips(old())(s, { ...v, phone: false }, true), null, "PC には出ない");
  assert.equal(createTips(old())({ ...s, floor: 2 }, v, true), null, "1 階だけ");
  const pressed = old();
  createTips(pressed).held();
  assert.equal(createTips(pressed)(s, v, true), null, "先に長押しした人");
  const foe = fromAscii(["#####", "#@m.#", "#####"]);
  assert.equal(createTips(old())(foe, v, true), TIPS.attack, "急ぐ案内が先");
});
