// 仲間を食べる・S ランクのオーラ（GD 48 章）
import { test } from "node:test";
import assert from "node:assert/strict";
import { createRng } from "@kit/rng";
import { reduce } from "../src/core/reduce.js";
import { eatAlly } from "../src/core/eat.js";
import { playerPower } from "../src/core/effective.js";
import { EAT_ALLY, SATIETY } from "../src/data/rules.js";
import { auraMotes, hasAura, cardGlow } from "../src/ui/rank-aura.js";
import { createCommands } from "../src/input/commands.js";
import { isMeal } from "../src/ui/sound-cues.js";
import { fromAscii } from "./helpers.js";

/** @returns {import("../src/core/reduce.js").GameState} 弱って腹の減った主人公と仲間 1 体 */
function starving() {
  const s = fromAscii(["#####", "#@M.#", "#####"], { rooms: [{ x: 1, y: 1, w: 3, h: 1 }] });
  s.player.hp = 1;
  s.player.satiety = 3;
  s.allies[0].equipment.weapon = "club";
  return s;
}
/** 食べて無事だった・倒れた結果 @param {boolean} dies @param {import("../src/core/reduce.js").GameState} [s] */
function eat(dies, s = starving()) {
  for (let seed = 1; seed < 2000; seed++) {
    const next = reduce({ ...s, rngState: seed }, { type: "eat", id: s.allies[0].id });
    if (next.log.some((l) => /体が受けつけない/.test(l)) === dies) return next;
  }
  throw new Error("起きなかった");
}

test("食べると HP と満腹度が戻り、1 ターン使う。仲間は墓も残さずいなくなり、装備は持ち物へ", () => {
  const s = starving();
  const next = eat(false, s);
  assert.deepEqual([next.player.hp, next.player.satiety], [1 + Math.floor(playerPower(next).hp / 2), 3 + SATIETY.max / 2]);
  assert.deepEqual([next.allies.length, next.turn, next.inventory], [0, 1, ["club"]]);
  assert.equal(next.graves?.length ?? 0, 0);
  assert.ok(!next.fallen, "帰り鈴では戻らない");
  assert.equal(s.allies.length, 1, "入力の state は変えない");
});

test("倒れることがある。命つなぎの灯があれば立ち上がる", () => {
  const dead = eat(true);
  assert.deepEqual([dead.status, dead.player.hp, dead.allies.length], ["dead", 0, 0]);
  const s = starving();
  s.inventory = ["lifelamp"];
  const up = eat(true, s);
  assert.equal(up.status, "playing");
  assert.ok(up.player.hp > 0 && !up.inventory.includes("lifelamp"));
});

test("倒れる確率は約 10%", () => {
  assert.equal(EAT_ALLY.deathRate, 0.1);
  const rng = createRng(7);
  let deaths = 0;
  for (let i = 0; i < 4000; i++) { const s = starving(); eatAlly(s, rng, s.allies[0].id); if (s.status === "dead") deaths++; }
  assert.ok(deaths > 320 && deaths < 480, String(deaths));
});

test("いない仲間は食べられず、申し出への返事の間や眠っている間も食べられない", () => {
  const s = starving();
  assert.equal(reduce(s, { type: "eat", id: 999 }), s);
  s.player.ail.sleep = 2;
  const asleep = reduce(s, { type: "eat", id: s.allies[0].id });
  assert.deepEqual([asleep.allies.length, asleep.turn], [1, 1]);
});

test("ステータス画面からは、確認してから食べる。やめれば何も起きない", () => {
  const s = starving();
  /** @type {any} */
  const view = { started: true, sheet: null, compare: null, equipPick: null, givePick: null };
  /** @type {any[]} */
  const sent = [];
  const c = createCommands(/** @type {any} */ ({ view, state: () => s, closeMenus() {}, dispatch: (/** @type {any} */ a) => sent.push(a), redraw() {} }));
  const id = s.allies[0].id;
  view.sheet = { target: id, confirming: null };
  c.handleUi({ type: "askEat" });
  assert.equal(view.sheet.confirming, "eat");
  c.handleUi({ type: "back" });
  assert.deepEqual([view.sheet.confirming, sent.length], [null, 0]);
  c.handleUi({ type: "askEat" });
  c.handleUi({ type: "confirmSheet" });
  assert.deepEqual([sent, view.sheet], [[{ type: "eat", id }], null]);
  view.sheet = { target: id, confirming: "farewell" };
  c.handleUi({ type: "confirmSheet" });
  assert.deepEqual(sent[1], { type: "farewell", id });
});

test("オーラは S ランクだけ。粒は足元から上がり、動きを減らすと止まる", () => {
  const s = { species: "mokori", ivs: { hp: 13, atk: 13, def: 13, spd: 13, luk: 13 } };
  const a = { species: "mokori", ivs: { hp: 13, atk: 13, def: 12, spd: 12, luk: 11 } };
  assert.deepEqual([hasAura(s), hasAura(a), cardGlow(a, 2)], [true, false, ""]);
  assert.match(cardGlow(s, 2), /drop-shadow/);
  for (let t = 0; t < 4000; t += 130) for (const m of auraMotes(3, t, false)) assert.ok(m.x >= 0 && m.x < 1 && m.alpha > 0 && m.alpha <= 1 && m.size >= 1);
  assert.notDeepEqual(auraMotes(3, 0, false), auraMotes(3, 300, false));
  assert.deepEqual(auraMotes(3, 0, true), auraMotes(3, 300, true));
});

/** 満員（3 体）で、新しい仲間の申し出が来ている */
function crowded() {
  const s = fromAscii(["#######", "#@M...#", "#.....#", "#######"], { rooms: [{ x: 1, y: 1, w: 5, h: 2 }] });
  const [a] = s.allies;
  s.allies.push({ ...structuredClone(a), id: 51, x: 3, y: 1 }, { ...structuredClone(a), id: 52, x: 4, y: 1 });
  s.nextId = 60;
  s.player.hp = 1;
  s.player.satiety = 3;
  s.offer = { species: "tsunousa", level: 1, ivs: { ...a.ivs }, shiny: false, x: 5, y: 2, skills: [] };
  return s;
}

test("入れ替えで食べる: 食べてから迎え、1 ターン使う。倒れたら迎えない（GD 82 章）", () => {
  const s = crowded();
  const action = /** @type {const} */ ({ type: "recruit", accept: true, replace: 51, eat: true });
  let lived = 0;
  let died = 0;
  for (let seed = 1; seed <= 200; seed++) {
    const next = reduce({ ...s, rngState: seed }, action);
    assert.ok(!next.allies.some((a) => a.id === 51));
    assert.ok(isMeal(s, next, action));
    if (next.status === "dead") { died++; assert.ok(next.allies.every((a) => a.species !== "tsunousa")); continue; }
    lived++;
    assert.deepEqual([next.allies.length, next.allies.at(-1)?.species, next.offer, next.turn], [3, "tsunousa", null, s.turn + 1]);
    assert.ok(next.player.hp > 1 && next.player.satiety > 40);
  }
  assert.ok(lived > died && died > 0, `${lived} ${died}`);
  s.player.ail.sleep = 2;
  const asleep = reduce(s, action);
  assert.deepEqual([asleep.allies.length, asleep.offer !== null, asleep.player.ail.sleep], [3, true, 1]);
});

test("別れる確認から食べるへ: ステータス画面でも入れ替えでも選べ、やめると 1 つ前へ戻る（GD 82 章）", () => {
  const s = crowded();
  /** @type {any} */
  const view = { started: true, sheet: { target: 51, confirming: "farewell" }, compare: null, equipPick: null, givePick: null };
  /** @type {any[]} */
  const sent = [];
  const c = createCommands(/** @type {any} */ ({ view, state: () => s, closeMenus() {}, dispatch: (/** @type {any} */ a) => sent.push(a), redraw() {} }));
  c.handleUi({ type: "askEat" });
  assert.equal(view.sheet.confirming, "eat");
  view.sheet = null;
  view.compare = { pick: 51 };
  c.handleUi({ type: "askEat" });
  assert.deepEqual(view.compare, { pick: 51, eat: true });
  c.handleUi({ type: "back" });
  assert.deepEqual(view.compare, { pick: 51 });
  c.handleUi({ type: "askEat" });
  c.handleUi({ type: "replace" });
  view.compare = { pick: 52 };
  c.handleUi({ type: "replace" });
  assert.deepEqual(sent, [{ type: "recruit", accept: true, replace: 51, eat: true }, { type: "recruit", accept: true, replace: 52 }]);
});
