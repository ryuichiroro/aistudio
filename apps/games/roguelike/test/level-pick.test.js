// レベルアップを 1 枚にまとめた窓（GD 35.1）: 能力の変化と選択、能力ポイント、続けて選ぶとき、途中セーブ、選ぶもののないレベルアップの札。足元の「今後表示しない」（GD 35.5）。
import assert from "node:assert/strict";
import { test } from "node:test";
import { pointsLeft } from "../src/core/allot.js";
import { currentChoice } from "../src/core/choices.js";
import { expForNext } from "../src/core/progress.js";
import { reduce } from "../src/core/reduce.js";
import { HERO_SKILLS } from "../src/data/skills.js";
import { INVENTORY_MAX } from "../src/data/rules.js";
import { OPEN_GUARD_MS } from "../src/data/view.js";
import { createCommands } from "../src/input/commands.js";
import { asksFoot, footOptions, openingFoot } from "../src/input/foot.js";
import { createOpenGuard } from "../src/input/open-guard.js";
import { createInputRouter } from "../src/input/router.js";
import { walkStop } from "../src/core/walk.js";
import { choiceHead } from "../src/ui/level-choice.js";
import { levelCards, levelUpShown } from "../src/ui/play-text.js";
import { fromAscii } from "./helpers.js";

/** @typedef {import("../src/core/reduce.js").GameState} GameState */

const HIT = /** @type {const} */ ({ type: "attack", dir: "e" });
/** 次の一撃で敵を倒して Lv が上がる @param {number} level @param {number} [foe] 敵の Lv（高いほど一度に上がる） */
function ready(level, foe = 1) {
  const s = fromAscii(["#######", "#.....#", "#.@m..#", "#.....#", "#######"], { rooms: [{ x: 1, y: 1, w: 5, h: 3 }], level: foe });
  s.monsters[0].hp = 1;
  s.recruitBonus = -10;
  s.player.level = level;
  s.player.exp = expForNext(level) - 1;
  for (let r = 1; r < 200; r++) {
    s.rngState = r;
    if (reduce(s, HIT).monsters.length === 0) return s;
  }
  throw new Error("倒せない");
}

/** main.js と同じつなぎ方で、入力と選ぶ窓だけを動かす @param {GameState} first */
function play(first) {
  let state = first, time = 0;
  const view = /** @type {any} */ ({
    started: true, naming: null, help: null, pause: null, levelUp: null, levelAllot: null, foot: null, aiming: null, skillAim: null, equipPick: null, givePick: null, fuse: null, sheet: null, compare: null,
    soundOpen: false, dexOpen: false, mapOpen: false, inventoryOpen: false, alliesOpen: false, turning: false, facing: "e",
  });
  const settings = { itemStep: /** @type {any} */ ("ask") };
  const redraw = () => commands.levelPick.update();
  const dispatch = (/** @type {any} */ a) => {
    const next = reduce(state, a);
    if (next === state) return;
    view.levelUp = levelUpShown(view.levelUp, state, next);
    if (asksFoot(state, next, a, settings.itemStep)) view.foot = openingFoot(next, true, settings.itemStep);
    state = next;
    redraw();
  };
  const ctx = /** @type {any} */ ({
    state: () => state, view, dispatch, redraw, select() {}, closeMenus() {}, clicks: { stop: () => false }, order: { active: () => false }, expeditions: { isOpen: () => false }, closeCheer: () => false, closeSign: () => false,
    screen: { menu: { isOpen: () => false }, popup: { isOpen: () => false } }, guard: createOpenGuard(() => time), autoPickup: () => { settings.itemStep = "auto"; },
  });
  const commands = ctx.commands = createCommands(ctx);
  const route = createInputRouter(ctx);
  return { view, settings, commands, state: () => state, dispatch, input: (/** @type {any} */ i) => route(i), wait: () => { time += OPEN_GUARD_MS; }, head: () => choiceHead(state, view.levelUp) };
}
const slot = (/** @type {number} */ index) => ({ type: "slot", index });

test("選ぶものがあるレベルアップは窓 1 枚で、能力の変化と選択肢の両方が入る。出た直後の連打では選ばない", () => {
  const g = play(ready(1));
  g.input({ type: "attack" });
  assert.equal(currentChoice(g.state()), "choose");
  const head = g.head();
  assert.match(head.title, /Lv 1 → 2/);
  assert.ok(head.stats.length > 0 && head.stats.every((x) => x.after > x.before));
  assert.equal(head.points, 1);
  const before = g.state();
  g.input(slot(0));
  g.commands.levelPick.choose(0);
  assert.equal(g.state(), before, "出た直後");
  for (const i of [{ type: "confirm" }, { type: "close" }, { type: "move", dir: "e" }]) g.input(i);
  assert.equal(g.state(), before, "選ぶまで進まない");
  g.wait();
  g.input(slot(0));
  assert.deepEqual([currentChoice(g.state()), g.view.levelUp, g.state().turn], [null, null, before.turn]);
});

test("選ぶもののないレベルアップは窓を出さず、札だけで知らせる。操作も自動移動も止まらない", () => {
  const s = ready(5);
  s.player.skills = HERO_SKILLS.learn.filter((k) => k.level <= 6).map((k) => ({ id: k.id, cd: 0 })); // 覚えていない技が 2 つ未満なら、選択を見送る
  const g = play(s);
  g.input({ type: "attack" });
  assert.deepEqual([g.state().player.level, currentChoice(g.state()), g.view.levelUp], [6, null, null]);
  const [card] = levelCards(g.state());
  assert.deepEqual([card.id, card.from, card.to], ["player", 5, 6]);
  assert.ok(card.stats.length > 0 && card.points?.includes("能力ポイント +1"));
  assert.notEqual(walkStop(s, { ...g.state(), player: { ...g.state().player, x: 1 } }, { goal: { x: 1, y: 1 }, target: null }), "prompt");
  const turn = g.state().turn;
  g.input({ type: "wait" });
  assert.equal(g.state().turn, turn + 1);
  assert.deepEqual(levelCards(reduce(ready(1), HIT)).filter((c) => c.id === "player"), [], "選ぶ窓が出るなら、札は出さない");
});

test("能力ポイントは押したときだけ開く。開かずに進んでも減らず、あとから振れる。キーだけでも振れる", () => {
  const g = play(ready(3));
  g.input({ type: "attack" });
  const left = pointsLeft(g.state().player);
  assert.deepEqual([left, g.view.levelAllot], [3, null]);
  g.wait();
  g.input({ type: "status" });
  assert.deepEqual(g.view.levelAllot, {});
  g.input(slot(1));
  assert.deepEqual([g.view.levelAllot, currentChoice(g.state())], [{ atk: 1 }, "choose"], "番号キーは能力に振り、選択肢は選ばない");
  g.commands.levelPick.choose(0);
  assert.equal(currentChoice(g.state()), "choose");
  g.input({ type: "close" });
  assert.deepEqual([g.view.levelAllot, pointsLeft(g.state().player)], [null, left], "戻れば減らない");
  g.input({ type: "status" });
  g.input({ type: "confirm" });
  assert.deepEqual(g.view.levelAllot, {}, "振っていなければ反映しない");
  for (let i = 0; i < 5; i++) g.input(slot(1));
  g.input({ type: "confirm" });
  assert.deepEqual([g.view.levelAllot, g.state().player.allot, g.head().points], [null, { atk: 3 }, 0]);
  assert.ok(g.head().stats.length > 0, "振っても、上がった能力は残る");
  const later = play(ready(3));
  later.input({ type: "attack" });
  later.wait();
  later.input(slot(0));
  assert.equal(pointsLeft(later.state().player), left);
  later.input({ type: "status" });
  assert.equal(later.view.sheet?.target, "player");
  later.commands.handleUi({ type: "allotPlan", plan: { hp: 1 } });
  later.commands.handleUi({ type: "allotApply" });
  assert.equal(pointsLeft(later.state().player), left - 1);
});

test("一度に 2 つ以上上がっても、技の入れ替えとクラスの選択が続いても、選択は抜けず二重にもならない", () => {
  const s = ready(3, 30);
  s.player.skills = HERO_SKILLS.learn.slice(-HERO_SKILLS.max).map((k) => ({ id: k.id, cd: 0 }));
  const g = play(s);
  g.input({ type: "attack" });
  const ups = g.state().events.filter((e) => e.kind === "levelUp" && e.unit === "player").length;
  assert.ok(ups >= 2);
  const direct = { state: reduce(s, HIT), picks: 0 };
  let picks = 0, swaps = 0;
  for (let i = 0; currentChoice(g.state()) && i < 60; i++) {
    const kind = currentChoice(g.state());
    if (kind === "choose") {
      assert.equal(g.head().stats.length > 0, picks === 0, "能力の変化は最初の 1 枚だけ");
      const n = picks;
      g.input(slot(0));
      assert.equal(currentChoice(g.state()), "choose", "続けて出た窓も、出た直後は選ばない");
      g.wait();
      g.input(slot(0));
      picks = n + 1;
      direct.state = reduce(direct.state, { type: "choose", index: 0 });
    } else {
      assert.equal(kind, "learn");
      swaps++;
      g.input(slot(5));
      direct.state = reduce(direct.state, { type: "learn", forget: 5 });
    }
  }
  assert.equal(currentChoice(g.state()), null);
  assert.ok(picks >= 2 && swaps >= 1, `${picks} ${swaps}`);
  assert.deepEqual(g.state(), direct.state, "窓をまとめても、選んだ結果は同じ");
  const c = ready(1); // クラスの選択が先に待っているとき: 能力の変化は、そのあとの窓まで残る
  c.allies.push(...fromAscii(["###", "#M#", "###"]).allies.map((a) => ({ ...a, id: 77, x: 1, y: 1 })));
  const h = play(c);
  h.input({ type: "attack" });
  h.state().allyPick = { who: 77, kind: "class" };
  h.input(slot(0));
  assert.deepEqual([h.state().allies[0].role !== undefined, currentChoice(h.state())], [true, "choose"]);
  assert.ok(h.head().stats.length > 0);
});

test("途中セーブ: 選ぶ途中で閉じても、再開すると選べて、能力ポイントも振れる", () => {
  const g = play(ready(1));
  g.input({ type: "attack" });
  const again = play(JSON.parse(JSON.stringify(g.state())));
  const head = again.head();
  assert.deepEqual([head.stats, head.points], [[], 1]);
  assert.match(head.title, /^Lv 2/);
  again.input(slot(0));
  assert.equal(currentChoice(again.state()), null);
});

/** パンの隣に立つ @param {string[]} [bag] */
function byBread(bag = []) {
  const s = fromAscii(["#####", "#@..#", "#####"], { rooms: [{ x: 1, y: 1, w: 3, h: 1 }] });
  s.items = [{ x: 2, y: 1, kind: "bread" }];
  s.inventory = bag;
  return s;
}
const EAST = /** @type {const} */ ({ type: "move", dir: "e", pickup: false });

test("「今後表示しない」: その場で拾って設定も変わり、次から窓が出ない。すでに自動・持ち物がいっぱい・足元ボタンでは出さない", () => {
  const g = play(byBread());
  g.dispatch(EAST);
  const options = footOptions(g.state(), g.view.foot);
  const at = options.findIndex((o) => o.auto);
  assert.equal(options[at].label, "今後表示しない");
  assert.equal(at, options.length - 1, "順番の最後");
  assert.equal(g.view.foot.cursor, 0, "最初に選ばれているのは「拾う」");
  assert.equal(options.findIndex((o) => o.close), at - 1, "「拾わない」はこの 1 つ前（番号キーの順を変えない）");
  const turn = g.state().turn;
  g.input(slot(at));
  assert.deepEqual([g.view.foot, g.settings.itemStep, g.state().inventory, g.state().items, g.state().turn], [null, "auto", ["bread"], [], turn]);
  assert.equal(asksFoot(byBread(), reduce(byBread(), { ...EAST, pickup: true }), EAST, g.settings.itemStep), false);
  assert.equal(asksFoot(byBread(), reduce(byBread(), EAST), EAST, "ask"), true, "設定で戻すと、また聞く");
  const on = reduce(byBread(), EAST);
  const auto = (/** @type {GameState} */ s, /** @type {any} */ foot) => footOptions(s, foot).some((o) => o.auto);
  assert.equal(auto(on, openingFoot(on, true, "auto")), false);
  assert.equal(auto(on, openingFoot(on)), false);
  const full = reduce(byBread(Array(INVENTORY_MAX).fill("club")), EAST);
  assert.equal(auto(full, openingFoot(full, true, "ask")), false, "いっぱいなら今までどおり");
  assert.deepEqual(footOptions(full, openingFoot(full, true, "ask")), footOptions(full, openingFoot(full, true, "auto")));
});

test("足元の確認で「拾う」「使う」「拾わない」を選んでも、設定は変わらない。「拾わない」は、拾わずにターンも進めない", () => {
  for (const pick of /** @type {const} */ (["action", "use", "close"])) {
    const g = play(byBread());
    g.dispatch(EAST);
    const turn = g.state().turn;
    g.input(slot(footOptions(g.state(), g.view.foot).findIndex((o) => o[pick])));
    assert.deepEqual([g.view.foot, g.settings.itemStep], [null, "ask"], pick);
    if (pick === "close") assert.deepEqual([g.state().inventory, g.state().items.length, g.state().turn], [[], 1, turn]);
  }
});
