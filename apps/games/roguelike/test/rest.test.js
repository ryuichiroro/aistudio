// 道しるべの加護（GD 59 章）: 1 つにつき 1 回、回復かよみがえらせるかを選ぶ。
import { test } from "node:test";
import assert from "node:assert/strict";
import { reduce } from "../src/core/reduce.js";
import { hurtParty } from "../src/core/actions.js";
import { allyPower, playerPower } from "../src/core/effective.js";
import { lostAllies } from "../src/core/revive.js";
import { canRest } from "../src/core/rest.js";
import { createGame } from "../src/core/reduce.js";
import { isSavedGame } from "../src/core/save.js";
import { walkStop } from "../src/core/walk.js";
import { asksRest, backToMenu, footOptions, hasFoot, openingFoot } from "../src/input/foot.js";
import { RECRUIT, SATIETY, WAYPOINTS } from "../src/data/rules.js";
import { fromAscii } from "./helpers.js";

/** 道しるべの 1 つに主人公が立ち、仲間が 1 体いる所 */
function setup() {
  const s = fromAscii(["#########", "#@M.....#", "#.......#", "#########"]);
  s.waypoints = [{ x: 1, y: 1, lit: true }, { x: 6, y: 1, lit: true }];
  return s;
}

/** 仲間を倒した state @param {import("../src/core/reduce.js").GameState} s */
function fell(s) {
  const draft = structuredClone(s);
  hurtParty(draft, draft.allies[0], 9999);
  return draft;
}

test("回復: 自分と仲間の HP が全回復し、1 ターン使い、その道しるべでは二度と使えない", () => {
  const s = setup();
  assert.equal(reduce(s, { type: "rest" }), s, "減っていなければ使わない");
  s.player.hp = 1;
  s.allies[0].hp = 1;
  const next = reduce(s, { type: "rest" });
  assert.deepEqual([next.player.hp, next.allies[0].hp], [playerPower(next).hp, allyPower(next.allies[0]).hp]);
  assert.equal(next.turn, s.turn + 1);
  assert.deepEqual(next.waypoints?.map((w) => w.used === true), [true, false], "もう 1 つは残る");
  const hurt = { ...next, player: { ...next.player, hp: 1 } };
  assert.equal(reduce(hurt, { type: "rest" }), hurt);
  const away = { ...s, player: { ...s.player, x: 4 } };
  assert.equal(reduce(away, { type: "rest" }), away, "道しるべの上でだけ");
});

test("回復で満腹度も 30 戻る（最大まで）。HP が減っていなくても、お腹が空いていれば選べる", () => {
  const eat = (/** @type {number} */ satiety) => { const s = setup(); s.player.satiety = satiety; return reduce(s, { type: "rest" }).player.satiety; };
  assert.equal(WAYPOINTS.satiety, 30);
  assert.ok(Math.abs(eat(20) - 50) <= 1, "1 ターンぶんは減ってもよい");
  assert.ok(eat(SATIETY.max - 10) <= SATIETY.max && eat(SATIETY.max - 10) >= SATIETY.max - 1);
  const s = fell(setup());
  s.player.satiety = 20;
  assert.ok(reduce(s, { type: "rest", ally: lostAllies(s)[0].id }).player.satiety <= 20, "よみがえらせるほうでは戻らない");
});

test("よみがえらせる: 最低 Lv 1 でスキルはそのまま、HP は半分で戻り、墓も候補も消える", () => {
  const s = fell(setup());
  const old = lostAllies(s)[0];
  old.level = 12;
  assert.equal(s.graves?.length, 1);
  const next = reduce(s, { type: "rest", ally: old.id });
  const back = next.allies[0];
  assert.deepEqual([back.species, back.level, back.ivs, back.skills.map((k) => k.id)], [old.species, 1, old.ivs, old.skills.map((k) => k.id)]);
  assert.equal(next.allyPick?.kind, "class");
  assert.equal(back.exp, 0);
  assert.equal(back.hp, Math.max(1, Math.floor(allyPower(back).hp * WAYPOINTS.reviveHp)));
  assert.deepEqual([lostAllies(next), next.fallen, next.graves], [[], null, []]);
  assert.equal(canRest(next), false);
  assert.equal(reduce(s, { type: "rest", ally: 12345 }), s, "いない仲間は選べない");
});

test("候補は複数覚えていて選べる。仲間がいっぱいなら選べず、加護は残る", () => {
  const s = setup();
  const [a] = s.allies;
  s.allies = [a, { ...a, id: 51, x: 3 }];
  const two = fell(fell(s));
  assert.deepEqual(lostAllies(two).map((x) => x.id), [a.id, 51]);
  const next = reduce(two, { type: "rest", ally: a.id });
  assert.deepEqual(lostAllies(next).map((x) => x.id), [51]);
  assert.equal(next.fallen?.id, 51, "帰り鈴で呼べる仲間は変わらない");
  const full = { ...two, allies: Array.from({ length: RECRUIT.maxAllies }, (_, i) => ({ ...a, id: 60 + i, x: 3 + i })) };
  assert.equal(reduce(full, { type: "rest", ally: 51 }), full);
  assert.equal(footOptions(full, { step: "rest", cursor: 0 })[1].disabled, true);
  let many = s;
  for (let i = 0; i < WAYPOINTS.lostMax + 2; i++) many = fell({ ...many, allies: [{ ...a, id: 70 + i }] });
  assert.equal(lostAllies(many).length, WAYPOINTS.lostMax);
});

test("前の版の保存（最後に倒れた 1 体だけ）からもよみがえらせられ、途中セーブに残る", () => {
  const { lost, ...old } = fell(setup());
  assert.equal(lost?.length, 1);
  assert.equal(lostAllies(old).length, 1);
  assert.equal(reduce(old, { type: "rest", ally: lostAllies(old)[0].id }).allies.length, 1);
  const base = createGame(3);
  const kept = { ...base, lost, waypoints: base.waypoints?.map((w) => ({ ...w, used: true })) };
  assert.ok(isSavedGame(JSON.parse(JSON.stringify(kept))));
  assert.equal(isSavedGame({ ...base, lost: [1] }), false);
});

test("画面: 乗ると聞き、自動で歩くのも止まる。選択肢から行動になり、戻る・あとにするもできる", () => {
  const s = setup();
  const from = { ...s, player: { ...s.player, x: 5 } };
  const on = reduce(from, { type: "move", dir: "e" });
  assert.ok(asksRest(from, on) && hasFoot(on));
  assert.equal(walkStop(from, on, { goal: { x: 7, y: 1 }, target: null }), "waypoint");
  assert.ok(!asksRest(on, reduce(on, { type: "wait" })), "乗ったままなら聞き直さない");
  const first = openingFoot(on, true);
  assert.equal(footOptions(on, first)[first.cursor].close, true, "選べるものがなければカーソルは「あとにする」");
  const down = fell({ ...s, player: { ...s.player, hp: 1 } });
  const menu = openingFoot(down);
  const [heal, revive] = footOptions(down, menu);
  assert.deepEqual([menu, heal.action, revive.next], [{ step: "rest", cursor: 0 }, { type: "rest" }, "revive"]);
  const list = footOptions(down, { step: "revive", cursor: 0 });
  assert.deepEqual([list.length, list[0].action], [2, { type: "rest", ally: lostAllies(down)[0].id }]);
  assert.deepEqual(backToMenu(down, { step: "revive", cursor: 0 }), { step: "rest", cursor: 1 });
  const item = { ...down, items: [{ kind: "bread", x: 1, y: 1 }] };
  assert.equal(footOptions(item, menu)[2].next, "menu", "足元のアイテムにも進める");
});
