import { test } from "node:test";
import assert from "node:assert/strict";
import { reduce } from "../src/core/reduce.js";
import { allyPower } from "../src/core/effective.js";
import { createCommands } from "../src/input/commands.js";
import { giveView } from "../src/input/give.js";
import { fromAscii } from "./helpers.js";

/** @typedef {import("../src/core/reduce.js").Action} Action */

const room = { rooms: [{ x: 1, y: 1, w: 8, h: 1 }], level: 5 };
const party = () => {
  const s = fromAscii(["##########", "#@M..M...#", "##########"], room);
  s.inventory = ["herb", "fruit", "oldnotes", "bread"];
  s.player.skills = [{ id: "soothe", cd: 0 }];
  for (const a of s.allies) a.hp = 1;
  return s;
};

test("癒し草・命の果実・古老の手記は仲間を選んで使える。主人公には効かず、1 ターン使って減る", () => {
  const s = party();
  const id = s.allies[1].id;
  const max = allyPower(s.allies[1]).hp;
  s.player.hp = 5;
  const herb = reduce(s, { type: "use", index: 0, target: id });
  assert.equal(herb.allies[1].hp, Math.min(max, 31));
  assert.equal(herb.allies[0].hp, 1);
  assert.equal(herb.player.hp, 5);
  assert.equal(herb.turn, 1);
  assert.equal(herb.inventory.length, 3);
  assert.ok(herb.events.some((e) => e.kind === "heal" && e.unit === id));
  assert.equal(reduce(s, { type: "use", index: 1, target: id }).allies[1].hp, max);
  const read = reduce(s, { type: "use", index: 2, target: id });
  assert.ok(read.allies[1].exp > 0);
  assert.equal(read.player.exp, 0);
  assert.equal(reduce(s, { type: "use", index: 0, target: 999 }), s, "いない仲間には使えない");
  assert.ok(reduce(s, { type: "use", index: 0 }).player.hp > 5, "相手を省けば主人公");
});

test("いやしの息は 2 マス以内の仲間を選べる。遠い仲間には届かず、HP は最大を超えない", () => {
  const s = party();
  const healed = reduce(s, { type: "skill", slot: 0, target: s.allies[0].id });
  assert.ok(healed.allies[0].hp > 1);
  assert.equal(healed.turn, 1);
  assert.equal(reduce(s, { type: "skill", slot: 0, target: s.allies[1].id }).turn, 0);
  const full = reduce(s, { type: "skill", slot: 0 });
  assert.equal(full.player.hp, s.player.hp);
  assert.deepEqual(giveView(s, { type: "skill", slot: 0 })?.options.map((o) => o.disabled), [false, false, true]);
});

test("相手選び: 仲間がいれば開き、番号で選ぶ。いなければ、また相手を選ばないものはすぐ使う", () => {
  let s = party();
  /** @type {Action[]} */
  const sent = [];
  const view = /** @type {any} */ ({ started: true, sheet: null, compare: null, equipPick: null, givePick: null });
  const commands = createCommands({ state: () => s, view, dispatch: (a) => { sent.push(a); }, redraw() {}, closeMenus() {} });
  commands.chooseItem(0);
  assert.ok(commands.overlayOpen());
  commands.chooseGive(2);
  assert.deepEqual(sent.pop(), { type: "use", index: 0, target: s.allies[1].id });
  assert.equal(commands.overlayOpen(), false);
  commands.chooseSkill(0);
  commands.chooseGive(2);
  assert.equal(sent.length, 0, "届かない仲間は選べない");
  commands.handleUi({ type: "back" });
  assert.equal(view.givePick, null);
  commands.chooseItem(3);
  assert.deepEqual(sent.pop(), { type: "use", index: 3 });
  s = { ...s, allies: [] };
  commands.chooseItem(0);
  assert.deepEqual(sent.pop(), { type: "use", index: 0 });
});
