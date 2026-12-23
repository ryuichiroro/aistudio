// 仲間への装備・装備の比較・一時的な効果の一覧（GD 62 章）。
import { test } from "node:test";
import assert from "node:assert/strict";
import { reduce } from "../src/core/reduce.js";
import { compareGear } from "../src/core/gear-compare.js";
import { allyPower, playerPower } from "../src/core/effective.js";
import { monsterName } from "../src/core/monster.js";
import { INVENTORY_MAX } from "../src/data/rules.js";
import { footOptions } from "../src/input/foot.js";
import { createCommands } from "../src/input/commands.js";
import { cellNames } from "../src/ui/cell-names.js";
import { effectChip, effectLines, effectTip, unitEffects } from "../src/ui/effects.js";
import { checkSprite, spriteSize } from "@kit/pixel";
import { EFFECTS } from "../src/data/effects.js";
import { EFFECT_ICONS } from "../src/data/sprites/index.js";
import { fromAscii } from "./helpers.js";

/** 足元に kind、隣に仲間 M、離れて敵 m @param {string} kind @param {string[]} [inventory] */
function scene(kind, inventory = []) {
  const s = fromAscii(["########", "#M@...m#", "########"], { rooms: [{ x: 1, y: 1, w: 6, h: 1 }] });
  s.items = [{ kind, x: 2, y: 1 }];
  s.inventory = inventory;
  return s;
}
const full = () => new Array(INVENTORY_MAX).fill("herb");

test("拾うときに仲間へ装備: ターンを使わず、外した品は持ち物（いっぱいなら足元）へ", () => {
  const s = scene("dagger", ["herb"]);
  const id = s.allies[0].id;
  s.allies[0].equipment.weapon = "club";
  s.player.equipment.weapon = "greatsword";
  const after = reduce(s, { type: "wear", target: id });
  assert.deepEqual([after.allies[0].equipment.weapon, after.player.equipment.weapon, after.inventory, after.items, after.turn], ["dagger", "greatsword", ["herb", "club"], [], s.turn]);
  const packed = { ...s, inventory: full() };
  const swapped = reduce(packed, { type: "wear", target: id });
  assert.deepEqual([swapped.allies[0].equipment.weapon, swapped.inventory, swapped.items], ["dagger", full(), [{ kind: "club", x: 2, y: 1, own: true }]]);
  assert.equal(reduce(s, { type: "wear", target: 999 }), s, "いない仲間");
});

test("足元の装備品: 「装備する」は 1 つだけで、持ち物からと同じ画面で自分か仲間を選ぶ。やめると足元の画面へ戻る（GD 78 章）", () => {
  const s = scene("dagger");
  /** @type {import("../src/core/reduce.js").Action[]} */
  const sent = [];
  const view = /** @type {any} */ ({ started: true, sheet: null, compare: null, equipPick: null, givePick: null, foot: { step: "menu", cursor: 0, asked: true } });
  const commands = createCommands({ state: () => s, view, dispatch: (x) => { sent.push(x); }, redraw() {}, closeMenus() {} });
  const options = footOptions(s, view.foot);
  assert.equal(options.filter((o) => o.equip).length, 1);
  const index = options.findIndex((o) => o.equip);
  commands.chooseFoot(index);
  assert.equal(view.equipPick, "foot");
  assert.ok(commands.overlayOpen());
  commands.handleUi({ type: "back" });
  assert.deepEqual([view.equipPick, view.foot?.step, sent.length], [null, "menu", 0]);
  for (const [n, target] of [[0, "player"], [1, s.allies[0].id]]) {
    view.foot = { step: "menu", cursor: 0 };
    commands.chooseFoot(index);
    commands.chooseGive(Number(n));
    assert.deepEqual([view.equipPick, view.foot, sent.at(-1)], [null, null, { type: "wear", target }]);
  }
  assert.ok(footOptions(scene("bread"), { step: "menu", cursor: 0 }).every((o) => !o.equip));
});

test("比較: 実際に着けたあとの能力と同じ。変わる能力だけ出し、state は変えない", () => {
  const s = scene("bread", ["dagger", "anklet", "sash"]);
  s.player.equipment.weapon = "greatsword";
  const before = JSON.stringify(s);
  for (const who of [/** @type {const} */ ("player"), s.allies[0].id]) {
    for (const [index, kind] of s.inventory.entries()) {
      const c = compareGear(s, kind, who);
      const next = reduce(s, { type: "equip", index, target: who });
      const power = who === "player" ? playerPower(next) : allyPower(next.allies[0]);
      const old = who === "player" ? playerPower(s) : allyPower(s.allies[0]);
      assert.ok(c);
      for (const d of c.changes) assert.deepEqual([d.before, d.after], [old[d.key], power[d.key]], `${kind} ${d.key}`);
      assert.equal(c.changes.length, /** @type {const} */ (["hp", "atk", "def", "spd", "luk"]).filter((k) => old[k] !== power[k]).length);
    }
  }
  assert.equal(JSON.stringify(s), before);
  const mine = compareGear(s, "dagger", "player");
  assert.equal(mine?.worn, "greatsword");
  assert.ok(mine && mine.changes[0].key === "atk" && mine.changes[0].after < mine.changes[0].before, "弱い武器なら下がる");
  assert.deepEqual(compareGear(s, "sash", "player"), { worn: null, changes: [] });
  assert.equal(compareGear(s, "bread", "player"), null);
  assert.equal(compareGear(s, "dagger", 999), null);
});

test("持ち物から装備する相手は番号でも選べる", () => {
  const s = scene("bread", ["dagger"]);
  /** @type {import("../src/core/reduce.js").Action[]} */
  const sent = [];
  const view = /** @type {any} */ ({ started: true, sheet: null, compare: null, equipPick: null, givePick: null });
  const commands = createCommands({ state: () => s, view, dispatch: (a) => { sent.push(a); }, redraw() {}, closeMenus() {} });
  commands.chooseItem(0);
  commands.chooseGive(5);
  assert.equal(sent.length, 0, "いない番号");
  commands.chooseGive(1);
  assert.deepEqual(sent, [{ type: "equip", index: 0, target: s.allies[0].id }]);
  assert.equal(view.equipPick, null);
});

test("一時的な効果: 良いもの・悪いものの順に、残りターンと説明つきで並ぶ", () => {
  const s = scene("bread");
  assert.deepEqual(unitEffects(s, s.player), []);
  assert.deepEqual(effectLines(s, s.player), [], "なければ見出しごと出さない");
  s.player.ail = { sleep: 2, poison: 4, bind: 0 };
  s.player.buff = { atk: 1, def: 1.5, turns: 6 };
  s.boost = { turns: 30, rate: 1.5 };
  s.charm = true;
  const ids = (/** @type {import("../src/core/skill-ai.js").Unit} */ u) => unitEffects(s, u).map((e) => e.id);
  assert.deepEqual(ids(s.player), ["boost", "defUp", "charm", "sleep", "poison"]);
  assert.deepEqual(ids(s.allies[0]), ["boost"], "奮い立ちは仲間にも効く");
  assert.deepEqual(ids(s.monsters[0]), []);
  const [boost, , charm] = unitEffects(s, s.player);
  assert.deepEqual([effectChip(boost), effectChip(charm)], ["奮い立ち 30", "なつき"]);
  assert.match(effectTip(boost), /残り 30 ターン）\n攻撃が 1.5 倍/);
  assert.equal(effectLines(s, s.player).length, 5);
});

test("マスの説明: 敵の効果は名前の次の行から 1 つずつ、短い説明つき。隠れている敵には出さない", () => {
  const s = scene("bread");
  const m = s.monsters[0];
  m.buff = { atk: 0.7, def: 1, turns: 5 };
  m.sleep = 3;
  assert.deepEqual(cellNames(s, m), [monsterName(m), "　攻撃↓（残り 5 ターン）: 攻撃 0.7 倍", "　眠り（残り 3 ターン）: 動けない。攻撃で起きる"]);
  m.disguised = true;
  assert.equal(cellNames(s, m).length, 1);
});

test("どの効果にもアイコンがあり、高さがそろい、見分けがつく", () => {
  const ids = /** @type {(keyof typeof EFFECTS)[]} */ (Object.keys(EFFECTS));
  for (const id of ids) {
    const { rows, palette } = EFFECT_ICONS[id];
    assert.deepEqual(checkSprite(rows, palette), [], id);
    assert.equal(spriteSize(rows).height, 9, id);
  }
  assert.equal(new Set(ids.map((id) => EFFECT_ICONS[id].rows.join())).size, ids.length);
});
