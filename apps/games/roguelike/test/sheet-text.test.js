import { test } from "node:test";
import assert from "node:assert/strict";
import { ivStars, playerSheet, allyNotes } from "../src/ui/sheet-text.js";
import { gearRows } from "../src/ui/gear-list.js";
import { itemById } from "../src/data/items.js";
import { cardModel } from "../src/ui/card-model.js";
import { NUSHI_TITLES } from "../src/data/nushi.js";
import { RANK_COLORS } from "../src/data/monster-card.js";
import { createCommands } from "../src/input/commands.js";
import { fromAscii } from "./helpers.js";

test("個体値の ★ は floor(個体値 / 3) 個、全部で 5 個", () => {
  assert.equal(ivStars(0), "☆☆☆☆☆");
  assert.equal(ivStars(8), "★★☆☆☆");
  assert.equal(ivStars(15), "★★★★★");
});

test("ステータス画面: 自分は満腹度と冒険の記録、仲間は個体値、どちらも装備欄（なし）", () => {
  const s = fromAscii(["#####", "#@M.#", "#####"], { ivs: 9 });
  const sheet = playerSheet(s);
  const me = [...sheet.lines, ...sheet.skills, ...sheet.effects, sheet.record].join("\n");
  assert.match(me, /満腹度/);
  assert.match(me, /倒した数 0/);
  assert.deepEqual(gearRows(s.player.equipment).map((r) => `${r.label} ${r.name}`), ["武器 なし", "防具 なし", "装飾 なし"]);
  const card = cardModel(s.allies[0]);
  assert.deepEqual([card.name, card.species, card.badges, card.equipment], ["モコリ", null, [], []]);
  assert.deepEqual(card.stats.map((r) => r.stars + r.iv), Array(5).fill("★★★☆☆9"));
  assert.match(allyNotes(s, s.allies[0]).join("\n"), /EXP .*\nスキルを使う/);
});

test("モンスターのカード: 種族名は名前と違うときだけ、印は色違い・ぬしのときだけ、スキルは名前と説明、装備は補正込み", () => {
  const [base] = fromAscii(["#####", "#@M.#", "#####"], { ivs: 9 }).allies;
  const title = NUSHI_TITLES[0];
  const m = cardModel({ ...base, shiny: true, nushi: true, title: 0, equipment: { ...base.equipment, weapon: "greatsword" } });
  assert.deepEqual([m.name, m.species, m.badges], [`${title}モコリ`, "モコリ", ["shiny", "nushi"]]);
  assert.equal(m.equipment.length, 1);
  assert.match(m.stats[1].bonus, /^\(\+\d+\)$/);
  for (const s of m.skills) assert.ok(s.tip.startsWith(s.name) && s.tip.includes("\n"));
  assert.deepEqual(Object.keys(RANK_COLORS), ["SS", "S", "A", "B", "C", "D"]);
  assert.equal(new Set(Object.values(RANK_COLORS)).size, 6, "ランクごとに色が違う");
});

test("入れ替えの印: 新しい仲間より高ければ up、低ければ down、同じなら付けない", () => {
  const [a] = fromAscii(["#####", "#@M.#", "#####"], { ivs: 9 }).allies;
  const fresh = { ...a, ivs: { hp: 15, atk: 0, def: 9, spd: 9, luk: 9 } };
  const card = cardModel(a, fresh);
  assert.deepEqual(card.stats.map((r) => r.ivDiff), ["down", "up", null, null, null]);
  assert.deepEqual(card.total, { value: 45, diff: "up" });
  const strong = cardModel({ ...a, level: 20 }, a);
  assert.deepEqual(strong.stats.map((r) => r.valueDiff), ["up", "up", "up", "up", "up"]);
  assert.deepEqual([strong.total.diff, ...strong.stats.map((r) => r.ivDiff)], Array(6).fill(null));
  assert.ok(cardModel(fresh).stats.every((r) => r.ivDiff === null && r.valueDiff === null), "比べる相手がなければ印なし");
});

test("「この子をあきらめる」: 比較画面を閉じて申し出を断る", () => {
  const state = fromAscii(["#####", "#@M.#", "#####"], { ivs: 9 });
  const view = /** @type {any} */ ({ started: true, sheet: null, compare: { open: true }, equipPick: null });
  /** @type {unknown[]} */
  const sent = [];
  createCommands({ state: () => state, view, dispatch: (a) => { sent.push(a); }, redraw() {}, closeMenus() {} }).handleUi({ type: "giveUp" });
  assert.deepEqual([view.compare, sent], [null, [{ type: "recruit", accept: false }]]);
});

test("装備欄: 枠ごとに名前・レア度・効果の説明が出る（GD 79 章）", () => {
  const rows = gearRows({ weapon: "greatsword", armor: null, accessory: "nushicore" });
  assert.deepEqual(rows.map((r) => r.kind), ["greatsword", null, "nushicore"]);
  assert.equal(rows[0].detail, itemById("greatsword").description);
  assert.match(rows[2].name, /（エピック）$/);
  assert.notEqual(rows[2].color, rows[1].color);
});
