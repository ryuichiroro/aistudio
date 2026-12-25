import { test } from "node:test";
import assert from "node:assert/strict";
import { reduce } from "../src/core/reduce.js";
import { playerPower } from "../src/core/effective.js";
import { playerStats } from "../src/core/stats.js";
import { INVENTORY_MAX } from "../src/data/rules.js";
import { footOptions, footNeedsAttention, hasFootItem, moveCursor } from "../src/input/foot.js";
import { createControlSettingsStore, loadControlSettings, nextItemStep } from "../src/ui/control-settings.js";
import { fromAscii } from "./helpers.js";

/** @typedef {import("../src/core/reduce.js").GameState} GameState */

/**
 * 主人公の東隣（2,1）か足元（1,1）にアイテムを置いた state。
 * @param {string} kind
 * @param {string[]} inventory
 * @param {boolean} [underfoot]
 * @returns {GameState}
 */
function setup(kind, inventory, underfoot = false) {
  const s = fromAscii(["######", "#@...#", "######"]);
  s.items = [{ kind, x: underfoot ? 1 : 2, y: 1 }];
  s.inventory = inventory;
  return s;
}

const full = () => new Array(INVENTORY_MAX).fill("herb");

test("自動で拾う: 乗ると空きがあれば拾う。pickup: false なら拾わずにログで知らせる", () => {
  const on = reduce(setup("bread", []), { type: "move", dir: "e" });
  assert.deepEqual(on.inventory, ["bread"]);
  assert.equal(on.items.length, 0);
  const off = reduce(setup("bread", []), { type: "move", dir: "e", pickup: false });
  assert.deepEqual(off.inventory, []);
  assert.equal(off.items.length, 1);
  assert.match(off.log.at(-1) ?? "", /足元に保存パンがある/);
});

test("いっぱいで乗ると拾わず、「足元に〇〇がある。持ち物がいっぱい」とログに出し、足元ボタンを目立たせる", () => {
  const s = reduce(setup("bread", full()), { type: "move", dir: "e" });
  assert.equal(s.inventory.length, INVENTORY_MAX);
  assert.match(s.log.join("\n"), /足元に保存パンがある。持ち物がいっぱい/);
  assert.ok(hasFootItem(s) && footNeedsAttention(s));
  const off = reduce(setup("bread", full()), { type: "move", dir: "e", pickup: false });
  assert.match(off.log.at(-1) ?? "", /持ち物がいっぱい/);
});

test("交換（持ち物）: 選んだものが足元に置かれ、足元のアイテムが同じ位置に入る。1 ターン使う", () => {
  const inv = full();
  inv[3] = "pebble";
  const s = setup("bread", inv, true);
  const after = reduce(s, { type: "swap", give: { index: 3 } });
  assert.equal(after.inventory[3], "bread");
  assert.equal(after.inventory.length, INVENTORY_MAX);
  assert.deepEqual(after.items, [{ kind: "pebble", x: 1, y: 1, own: true }]);
  assert.equal(after.turn, 1);
  assert.match(after.log.join("\n"), /つぶて石を置いて、保存パンを拾った/);
});

test("交換（装備中）: 外したものが足元に置かれ、空きがあれば足元のアイテムは持ち物へ", () => {
  const s = setup("bread", ["herb"], true);
  s.player.equipment.weapon = "club";
  const after = reduce(s, { type: "swap", give: { slot: "weapon" } });
  assert.equal(after.player.equipment.weapon, null);
  assert.deepEqual(after.inventory, ["herb", "bread"]);
  assert.deepEqual(after.items, [{ kind: "club", x: 1, y: 1, own: true }]);
  assert.equal(after.turn, 1);
});

test("交換（装備中・いっぱい）: 足元が同じ枠の装備品ならそのまま装備し、そうでなければ選べない", () => {
  const same = setup("dagger", full(), true);
  same.player.equipment.weapon = "club";
  const after = reduce(same, { type: "swap", give: { slot: "weapon" } });
  assert.equal(after.player.equipment.weapon, "dagger");
  assert.deepEqual(after.items, [{ kind: "club", x: 1, y: 1, own: true }]);
  assert.equal(after.inventory.length, INVENTORY_MAX);
  const other = setup("bread", full(), true);
  other.player.equipment.weapon = "club";
  assert.equal(reduce(other, { type: "swap", give: { slot: "weapon" } }), other);
  const options = footOptions(other, { step: "swap", cursor: 0 });
  assert.equal(options.find((o) => o.label.includes("装備中"))?.disabled, true);
});

test("交換で最大 HP の上がる装備を外すと、HP が最大までに収まる", () => {
  const s = setup("bread", [], true);
  s.player.equipment.accessory = "anklet";
  s.player.hp = playerPower(s).hp;
  const after = reduce(s, { type: "swap", give: { slot: "accessory" } });
  assert.equal(after.player.hp, playerStats(1).hp);
});

test("無効な交換は何も変えない（足元に何もない・持ち物の範囲外・何も装備していない枠）", () => {
  const empty = fromAscii(["####", "#@.#", "####"]);
  empty.inventory = ["herb"];
  assert.equal(reduce(empty, { type: "swap", give: { index: 0 } }), empty);
  const s = setup("bread", ["herb"], true);
  assert.equal(reduce(s, { type: "swap", give: { index: 5 } }), s);
  assert.equal(reduce(s, { type: "swap", give: { slot: "armor" } }), s);
});

test("足元の画面: 拾う（いっぱいなら選べない）/ 交換する / そのまま。交換の一覧は持ち物 → 装備中 → 戻る", () => {
  const s = setup("bread", ["herb", "pebble"], true);
  s.player.equipment.armor = "vest";
  const menu = footOptions(s, { step: "menu", cursor: 0 });
  assert.deepEqual(menu.map((o) => o.disabled), [false, false, false, false]);
  assert.equal(menu[1].use, true, "使えるものには「使う」");
  assert.deepEqual(menu[0].action, { type: "pickup" });
  const swap = footOptions(s, { step: "swap", cursor: 0 });
  assert.equal(swap.length, 4);
  assert.deepEqual(swap[2].action, { type: "swap", give: { slot: "armor" } });
  assert.equal(swap[3].back, true);
  const fullMenu = footOptions(setup("bread", full(), true), { step: "menu", cursor: 0 });
  assert.equal(fullMenu[0].disabled, true);
  assert.equal(fullMenu[1].disabled, false);
  assert.deepEqual(moveCursor({ step: "menu", cursor: 0 }, 3, -1), { step: "menu", cursor: 0 });
  assert.deepEqual(moveCursor({ step: "menu", cursor: 2 }, 3, 1), { step: "menu", cursor: 2 });
  assert.equal(hasFootItem(setup("bread", [])), false, "足元に無ければ足元ボタンは出ない");
});

test("設定: 標準は「確認する」と「ぶつかっても攻撃しない」。前の版は、自動で拾うが OFF なら「拾わない」、ほかは標準になる", () => {
  /** @type {Record<string, string>} */
  const data = {};
  const storage = { getItem: (/** @type {string} */ k) => data[k] ?? null, setItem: (/** @type {string} */ k, /** @type {string} */ v) => { data[k] = v; } };
  const store = createControlSettingsStore(storage);
  assert.deepEqual(loadControlSettings(store), { showPad: false, itemStep: "ask", bumpAttack: false, foeHp: true, tips: true, noJoin: false, keyHints: "never" });
  const old = (/** @type {object} */ v) => { store.save(/** @type {any} */ (v)); return loadControlSettings(store); };
  assert.deepEqual(old({ showPad: true }), { showPad: true, itemStep: "ask", bumpAttack: false, foeHp: true, tips: true, noJoin: false, keyHints: "never" });
  assert.deepEqual(old({ showPad: true, autoPickup: true }), { showPad: true, itemStep: "ask", bumpAttack: false, foeHp: true, tips: true, noJoin: false, keyHints: "never" });
  assert.deepEqual(old({ showPad: false, autoPickup: false }), { showPad: false, itemStep: "leave", bumpAttack: false, foeHp: true, tips: true, noJoin: false, keyHints: "never" });
  assert.deepEqual(old({ showPad: false, itemStep: "auto", bumpAttack: true }), { showPad: false, itemStep: "auto", bumpAttack: true, foeHp: true, tips: true, noJoin: false, keyHints: "never" });
  assert.deepEqual(old({ showPad: false, itemStep: "とても拾う" }), { showPad: false, itemStep: "ask", bumpAttack: false, foeHp: true, tips: true, noJoin: false, keyHints: "never" }, "壊れた値は標準");
  assert.deepEqual(["ask", "auto", "leave"].map((s) => nextItemStep(/** @type {any} */ (s))), ["auto", "leave", "ask"]);
});

test("足元のアイテムを「使う」: 拾わずにその場で使い、1 ターン経つ。いっぱいでも使える。装備品には出ない", async () => {
  const { FOOT_INDEX } = await import("../src/core/footing.js");
  const s = setup("herb", full(), true);
  s.player.hp = 1;
  const after = reduce(s, { type: "use", index: FOOT_INDEX });
  assert.ok(after.player.hp > 1);
  assert.equal(after.turn, s.turn + 1);
  assert.equal(after.items.some((it) => it.x === s.player.x && it.y === s.player.y), false);
  assert.deepEqual(after.inventory, s.inventory);
  const gear = setup("vest", [], true);
  assert.equal(footOptions(gear, { step: "menu", cursor: 0 }).some((o) => o.use), false);
  assert.equal(reduce(gear, { type: "use", index: FOOT_INDEX }), gear);
});
