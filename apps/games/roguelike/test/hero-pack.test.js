// 緋色の魔物使い（GD 249.4）: 群れの長・弱点の倍率、けしかける、最初の仲間、相手選び、途中セーブ、自動プレイ。
import { test } from "node:test";
import assert from "node:assert/strict";
import { hadAlly } from "../src/core/company.js";
import { huntStep } from "../src/core/ally-fight.js";
import { lockClasses } from "../src/core/class-lock.js";
import { startWithStock } from "../src/core/expeditions.js";
import { heroKitRate } from "../src/core/hero-kit.js";
import { enterFloor } from "../src/core/floor.js";
import { createGame, reduce } from "../src/core/reduce.js";
import { isSavedGame } from "../src/core/save.js";
import { skillArea, skillChoices } from "../src/core/skill-choice.js";
import { chooseSkill } from "../src/core/skill-ai.js";
import { quarryFirst, quarryOf } from "../src/core/quarry.js";
import { supportTarget } from "../src/core/ally-support.js";
import { HERO_KITS } from "../src/data/heroes.js";
import { speciesById } from "../src/data/monsters.js";
import { ALLY_MOVE, RECRUIT } from "../src/data/rules.js";
import { skillById } from "../src/data/skills.js";
import { createCommands } from "../src/input/commands.js";
import { arrowTo, giveView } from "../src/input/give.js";
import { unitEffects } from "../src/ui/effects.js";
import { createRng } from "@kit/rng";
import { decide } from "../scripts/bot.js";
import { fromAscii } from "./helpers.js";

/** @typedef {import("../src/core/reduce.js").GameState} GameState */
const kit = HERO_KITS.C ?? assert.fail();

/** 図の全体を 1 つの部屋にした魔物使いの冒険。敵は動かない @param {string[]} rows */
const tamer = (rows) => {
  const s = fromAscii(rows, { rooms: [{ x: 1, y: 1, w: rows[0].length - 2, h: rows.length - 2 }] });
  s.hero = "C";
  s.player.skills = [{ id: "incite", cd: 0 }];
  s.player.hp = 500;
  s.nextId = 200;
  for (const m of s.monsters) { m.hp = 999; m.sleep = 99; }
  for (const a of s.allies) a.hp = 200;
  return s;
};
const rate = (/** @type {GameState} */ s, /** @type {object} */ unit, i = 0) => Number(heroKitRate(s, unit, s.monsters[i]).toFixed(4));
const point = (/** @type {number} */ target) => /** @type {const} */ ({ type: "skill", slot: 0, target });
/** 仲間（id 100）が打った相手 @param {GameState} s */
const struck = (s) => s.events.flatMap((e) => (e.kind === "attack" && e.attacker === 100 ? [e.target] : []));

test("群れの長: 2 マス以内の仲間 1 体ごとに、離れた仲間も含めて全員のダメージが +12%。主人公には効かない", () => {
  const rates = ["#@....Mk#", "#@.M...k#", "#@MU...k#", "#@MUK..k#"].map((row) => { const s = tamer(["#########", row, "#########"]); return rate(s, s.allies[s.allies.length - 1]); });
  assert.deepEqual(rates, [1, 1.12, 1.24, 1.24]);
  const three = tamer(["#######", "#MU..k#", "#@K...#", "#######"]);
  assert.equal(rate(three, three.allies[0]), 1.36);
  assert.equal(rate(three, three.player), 0.8, "弱点だけ");
  assert.equal(rate({ ...three, allies: [] }, three.player), 1, "仲間がいない間は、弱点が働かない");
  for (const hero of /** @type {const} */ (["A", "B", undefined])) assert.equal(rate({ ...three, hero }, three.allies[0]), 1, String(hero));
});

test("けしかける: 指した敵だけ、仲間のダメージが +20%。3 ターンで切れ、待ちが入る", () => {
  let s = reduce(tamer(["########", "#@M..km#", "########"]), point(1));
  assert.equal(s.turn, 1);
  assert.deepEqual(s.quarry, { id: 1, turns: 2, rate: 0.2 });
  assert.ok(s.player.skills[0].cd > 0);
  assert.ok(s.log.some((l) => l.includes("けしかけた")));
  const bare = { ...s, quarry: undefined };
  const lift = (/** @type {object} */ unit, /** @type {number} */ i) => Number((heroKitRate(s, unit, s.monsters[i]) / heroKitRate(bare, unit, s.monsters[i])).toFixed(4));
  assert.deepEqual([lift(s.allies[0], 0), lift(s.allies[0], 1), lift(s.player, 0)], [1.2, 1, 1]);
  assert.deepEqual(unitEffects(s, s.monsters[0]).filter((e) => e.id === "quarry"), [{ id: "quarry", turns: 2, amount: 0.2 }]);
  assert.ok(isSavedGame(JSON.parse(JSON.stringify(s))));
  assert.equal(isSavedGame({ ...JSON.parse(JSON.stringify(s)), quarry: { id: "x" } }), false);
  s = reduce(reduce(s, { type: "wait" }), { type: "wait" });
  assert.equal("quarry" in s, false);
});

test("けしかけた敵へは、隣にほかの敵がいても回り込んで打つ。けしかけなければ隣の敵を打ち続ける", () => {
  const rows = ["########", "#......#", "#@kM..m#", "#......#", "########"];
  const calm = reduce(tamer(rows), { type: "wait" });
  assert.deepEqual([struck(calm).every((id) => id === 1), calm.allies[0].x], [true, 3]);
  let s = reduce(tamer(rows), point(2));
  assert.deepEqual([struck(s), s.allies[0].x], [[], 4], "隣の敵を打たずに 1 歩近づく");
  s = reduce(s, { type: "wait" });
  assert.ok(struck(s).length > 0 || s.allies[0].x === 5);
  s = reduce(s, { type: "wait" });
  assert.deepEqual([...new Set(struck(s))], [2]);
});

test("隣に 2 体いれば、けしかけたほうを打つ。スキルと援護の相手も同じ", () => {
  const rows = ["#####", "#k.m#", "#.M.#", "#.@.#", "#####"];
  for (const id of [1, 2]) assert.deepEqual([...new Set(struck(reduce(tamer(rows), point(id))))], [id]);
  const s = { ...tamer(rows), quarry: { id: 2, turns: 3, rate: 0.2 } };
  s.allies[0].skills = [{ id: "rockbreak", cd: 0 }];
  assert.equal(chooseSkill(s, s.allies[0], quarryFirst(s, s.monsters), [s.player, ...s.allies])?.targets[0], s.monsters[1]);
  const line = tamer(["#######", "#.k...#", "#.@...#", "#.M@m.#".replace("@", "U"), "#######"]);
  assert.equal(supportTarget(line, line.allies[0]), line.monsters[0]);
  assert.equal(supportTarget({ ...line, quarry: { id: 2, turns: 3, rate: 0.2 } }, line.allies[0]), line.monsters[1]);
});

test("けしかけた敵は、主人公から 5 マスまで追う。切れたら戻ってくる", () => {
  let s = reduce(tamer(["#########", "#.......#", "#@M...k.#", "#########"]), point(1));
  const far = [s.allies[0].x];
  for (let i = 0; i < 5; i++) { s = reduce(s, { type: "wait" }); far.push(s.allies[0].x); }
  assert.ok(Math.max(...far) >= 5, far.join());
  assert.ok(far[far.length - 1] <= 4, far.join());
});

test("回り込めなければ、今までどおり隣の敵と戦う。足止め中と「ついてきて」の仲間は追わない", () => {
  const closed = { ...tamer(["#######", "#@Mk#m#", "#######"]), quarry: { id: 2, turns: 3, rate: 0.2 } };
  assert.equal(huntStep(closed, closed.allies[0]), null);
  const open = { ...tamer(["########", "#......#", "#@kM..m#", "########"]), quarry: { id: 2, turns: 3, rate: 0.2 } };
  assert.ok(huntStep(open, open.allies[0]));
  open.allies[0].ail.bind = 2;
  assert.equal(huntStep(open, open.allies[0]), null);
  const follower = tamer(["########", "#......#", "#@M...m#", "########"]);
  follower.allies[0].tactic = "follow";
  assert.equal(struck(reduce(follower, point(1))).length, 0);
});

test("指せるのは 5 マス以内の、仲間が攻撃してよい敵だけ。使えないときはターンも待ちも使わない", () => {
  assert.equal(kit.skill.range, ALLY_MOVE.engageRange);
  const far = tamer(["##########", "#@M.....k#", "##########"]);
  const none = tamer(["######", "#@..k#", "######"]);
  const asleep = tamer(["######", "#@M.k#", "######"]);
  asleep.monsters[0].ail.sleep = 5;
  const braced = tamer(["######", "#@M.k#", "######"]);
  braced.monsters[0].stance = 3;
  for (const s of [far, none, asleep, braced]) {
    const next = reduce(s, point(1));
    assert.deepEqual([next.turn, next.player.skills[0].cd, next.quarry, next.log.length], [0, 0, undefined, 1]);
    assert.deepEqual(skillChoices(s, 1)[0].ready, false);
  }
  assert.match(reduce(none, point(1)).log[0], /仲間がいない/);
  const s = tamer(["######", "#@M.k#", "######"]);
  assert.deepEqual([skillChoices(s, 1)[0].ready, skillChoices(s, 1)[0].target], [true, 1]);
  assert.deepEqual(skillArea(s, 0), [{ x: 4, y: 1 }]);
  const held = { ...s, quarry: { id: 1, turns: 3, rate: 0.2 } };
  held.monsters = held.monsters.map((m) => ({ ...m, ail: { ...m.ail, sleep: 3 } }));
  assert.equal(quarryOf(held), null, "眠った敵は、けしかけた相手でも仲間が起こさない");
});

test("けしかけると撤退を終え、相手が倒れるか階が変わると消える", () => {
  const s = tamer(["########", "#@M..km#", "########"]);
  s.retreat = { streak: 2, turns: 3 };
  const next = reduce(s, point(1));
  assert.deepEqual(next.retreat, { streak: 0, turns: 0 });
  assert.equal(reduce({ ...next, monsters: next.monsters.slice(1) }, { type: "wait" }).quarry, undefined);
  const draft = structuredClone(next);
  enterFloor(draft, createRng(1));
  assert.equal(draft.quarry, undefined);
});

test("相手選び: 敵が 1 体ならすぐ使い、2 体以上なら近い順に、向きと距離を付けて並べる", () => {
  const press = (/** @type {GameState} */ s) => {
    /** @type {any[]} */
    const sent = [];
    const view = /** @type {any} */ ({ started: true, skillAim: null, aiming: null, givePick: null, equipPick: null, sheet: null });
    const commands = createCommands(/** @type {any} */ ({ view, state: () => s, dispatch: (/** @type {any} */ a) => sent.push(a), redraw() {}, closeMenus() {} }));
    commands.chooseSkill(0);
    return { sent, view, commands };
  };
  const one = press(tamer(["######", "#@M.k#", "######"]));
  assert.deepEqual([one.sent, one.view.givePick], [[{ type: "skill", slot: 0, target: 1 }], null]);
  const s = tamer(["#######", "#k....#", "#.....#", "#..@M.#", "#...m.#", "#######"]);
  const two = press(s);
  assert.deepEqual([two.sent, two.view.givePick], [[], { type: "skill", slot: 0 }]);
  const labels = giveView(s, { type: "skill", slot: 0 })?.options.map((o) => o.label) ?? [];
  assert.match(labels[0], /モコリ　↘ 1 マス/);
  assert.match(labels[1], /カラトゲ　↖ 2 マス/);
  two.commands.chooseGive(1);
  assert.deepEqual(two.sent, [{ type: "skill", slot: 0, target: 1 }]);
  assert.deepEqual(press(tamer(["#####", "#@M.#", "#####"])).sent, [{ type: "skill", slot: 0 }], "いなければ、理由は core がログに出す");
  assert.deepEqual([[0, -3], [2, 0], [0, 1], [-1, 0], [-2, 2]].map(([x, y]) => arrowTo({ x: 0, y: 0 }, { x, y })), ["↑", "→", "↓", "←", "↙"]);
});

test("最初の仲間: 弱いモコリを 1 体連れて始まり、孤高のパレードの対象外。地図・敵・乱数は変わらない", () => {
  const mate = kit.mate ?? assert.fail();
  assert.ok(kit.note?.includes(speciesById(mate.species).name));
  for (const seed of [1, 77, 4096]) {
    const [plain, s] = [createGame(seed), createGame(seed, { hero: "C" })];
    for (const key of /** @type {const} */ (["map", "monsters", "items", "rngState", "inventory"])) assert.deepEqual(s[key], plain[key], key);
    assert.deepEqual([s.allies.length, s.allies[0].species, s.allies[0].level, s.recruits, hadAlly(s)], [1, "mokori", 1, 0, true]);
    assert.equal(hadAlly({ ...s, allies: [] }), true, "別れたあとも");
    assert.equal(s.allyPick?.kind, "class");
    assert.ok(isSavedGame(JSON.parse(JSON.stringify(s))));
    const chosen = reduce(reduce(s, { type: "allyPick", index: 0 }), { type: "choose", index: 0 });
    assert.deepEqual([chosen.allyPick, chosen.levelChoice, chosen.player.skills.length], [null, null, 2]);
  }
  for (const hero of /** @type {const} */ (["A", "B"])) assert.deepEqual([createGame(3, { hero }).allies, hadAlly(createGame(3, { hero }))], [[], false]);
});

test("クラスのロック中は、最初の仲間のクラスを尋ねない。ストックの仲間 2 体とも一緒に行ける", () => {
  const locked = lockClasses(createGame(5, { hero: "C" }));
  assert.deepEqual([locked.allyPick, locked.allies.length, locked.levelChoice !== null], [null, 1, true]);
  let s = createGame(5, { hero: "C" });
  for (const id of [1, 2]) s = startWithStock(s, { id, species: "karatoge", ivs: { hp: 8, atk: 8, def: 8, spd: 8, luk: 8 }, shiny: false, name: "" }, "attacker", 2);
  assert.equal(s.allies.length, RECRUIT.maxAllies);
  assert.equal(new Set([...s.allies, ...s.monsters].map((u) => u.id)).size, s.allies.length + s.monsters.length);
});

test("自動プレイは、戦いが始まるとけしかける", () => {
  assert.deepEqual(decide(tamer(["#######", "#M@.k.#", "#######"])), point(1));
  assert.notEqual(decide(tamer(["#########", "#M@...k.#", "#########"])).type, "skill");
  assert.equal(skillById("incite").heroOnly, true);
});
