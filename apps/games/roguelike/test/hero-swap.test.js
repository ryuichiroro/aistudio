// 若葉の旅人（GD 249.3）: 風の交代、追い風、弱点、撤退の数え方、専用技の枠、前の版の途中セーブ、相手選び、演出。
import { test } from "node:test";
import assert from "node:assert/strict";
import { createRng } from "@kit/rng";
import { allyAttack } from "../src/core/actions.js";
import { allyPower, playerPower } from "../src/core/effective.js";
import { firstSkillChoice } from "../src/core/first-skill.js";
import { partyDamage } from "../src/core/gear-effects.js";
import { forgetSlots, heroKitRate } from "../src/core/hero-kit.js";
import { swapPlaces } from "../src/core/hero-swap.js";
import { rollOptions } from "../src/core/level-choice.js";
import { createGame, reduce } from "../src/core/reduce.js";
import { isSavedGame, migrateSavedGame } from "../src/core/save.js";
import { useSkill } from "../src/core/skill-ai.js";
import { skillArea, skillChoices } from "../src/core/skill-choice.js";
import { FIRST_SKILL } from "../src/data/first-skill.js";
import { heroKit } from "../src/data/heroes.js";
import { skillById } from "../src/data/skills.js";
import { createCommands } from "../src/input/commands.js";
import { asksFoot } from "../src/input/foot.js";
import { giveView } from "../src/input/give.js";
import { unitEffects } from "../src/ui/effects.js";
import { createFx } from "../src/ui/fx.js";
import { windEffects } from "../src/ui/fx-wind.js";
import { decide } from "../scripts/bot.js";
import { fromAscii } from "./helpers.js";

/** @typedef {import("../src/core/reduce.js").GameState} GameState */

const WIND = "tailwind";
/** 図の全体を 1 つの部屋にした旅人の冒険。仲間と敵は眠らせて、動きを止めておく @param {string[]} rows */
const traveler = (rows) => {
  const s = fromAscii(rows, { rooms: [{ x: 1, y: 1, w: rows[0].length - 2, h: rows.length - 2 }] });
  s.hero = "B";
  s.player.skills = [{ id: WIND, cd: 0 }];
  s.player.hp = 500;
  for (const m of s.monsters) { m.hp = 999; m.sleep = 99; }
  for (const a of s.allies) { a.hp = 1; a.ail.sleep = 99; }
  return s;
};
const heals = (/** @type {GameState} */ s) => s.events.filter((e) => e.kind === "heal" && e.unit === 100).length;
const NEAR = ["########", "#.@M..k#", "########"];
const east = /** @type {const} */ ({ type: "move", dir: "e" });
const west = /** @type {const} */ ({ type: "move", dir: "w" });
const gale = /** @type {const} */ ({ type: "skill", slot: 0, target: 100 });

test("風の交代: 歩いての入れ替わりと追い風で、回復と次の攻撃 +25% が 1 回ずつ働く", () => {
  for (const act of [east, gale]) {
    const s = traveler(NEAR);
    s.allies[0].level = 20;
    const next = reduce(s, act);
    const [ally] = next.allies;
    assert.deepEqual([next.player.x, ally.x], [3, 2], act.type);
    assert.deepEqual([heals(next), ally.galeUp, ally.galeTurn], [1, 0.25, 0]);
    const heal = next.events.find((e) => e.kind === "heal" && e.unit === 100);
    assert.equal(heal?.kind === "heal" && heal.amount, Math.floor(allyPower(s.allies[0]).hp * 0.1));
    assert.equal(next.log.filter((l) => l.includes("に風の交代。")).length, 1);
    assert.deepEqual(unitEffects(next, ally).filter((e) => e.id === "gale"), [{ id: "gale", turns: null, amount: 0.25 }]);
    assert.ok(isSavedGame(JSON.parse(JSON.stringify(next))));
  }
  const full = traveler(NEAR);
  full.allies[0].hp = allyPower(full.allies[0]).hp;
  const next = reduce(full, east);
  assert.deepEqual([heals(next), next.allies[0].galeUp], [0, 0.25], "HP が満タンでも、攻撃のほうは付く");
});

test("風の交代は、敵が見えないとき・4 ターンたつまで・ほかの主人公では働かない", () => {
  const calm = reduce(traveler(["########", "#.@M...#", "########"]), east);
  assert.deepEqual([calm.player.x, calm.allies[0].x, heals(calm), calm.allies[0].galeUp], [3, 2, 0, undefined]);
  for (const hero of /** @type {const} */ (["A", undefined])) {
    const other = reduce({ ...traveler(NEAR), hero }, east);
    assert.deepEqual([other.player.x, other.allies[0].x, other.allies[0].galeUp, other.events.some((e) => e.kind === "swap")], [3, 2, undefined, false]);
  }
  let s = traveler(NEAR);
  const worked = [];
  for (let i = 0; i < 9; i++) {
    s = reduce(s, i % 2 === 0 ? east : west);
    worked.push(s.events.some((e) => e.kind === "swap" && e.wind));
  }
  assert.deepEqual(worked, [true, false, false, false, true, false, false, false, true]);
});

test("待ちは仲間ごとに数える", () => {
  const s = traveler(["########", "#M@M..k#", "########"]);
  const first = reduce(s, east);
  const second = reduce(first, /** @type {const} */ ({ type: "skill", slot: 0, target: 100 }));
  assert.deepEqual(second.allies.map((a) => a.galeTurn), [1, 0]);
});

test("+25% は次の 1 回だけ。範囲の技は全部の当たりに掛かり、外れても、打ち返されても消える", () => {
  const s = traveler(["#####", "#kkk#", "#.M.#", "#..@#", "#####"]);
  const [ally] = s.allies;
  const always = () => ({ ...createRng(1), chance: () => true, float: () => 0.5 });
  const never = () => ({ ...createRng(1), chance: () => false, float: () => 0.99 });
  const plain = partyDamage(s, never(), ally, s.monsters[0], 100);
  ally.galeUp = 0.25;
  assert.equal(partyDamage(s, never(), ally, s.monsters[0], 100), Math.floor(plain * 1.25));
  allyAttack(s, never(), ally, 0);
  assert.equal(ally.galeUp, undefined, "外れても使い切る");
  ally.galeUp = 0.25;
  allyAttack(s, always(), ally, 0);
  assert.equal(ally.galeUp, undefined);
  ally.galeUp = 0.25;
  s.monsters[0].stance = 3;
  allyAttack(s, always(), ally, 0);
  assert.equal(ally.galeUp, undefined, "反撃の構え");
  s.monsters[0].stance = 0;
  ally.level = 30;
  ally.skills = [{ id: "whirl", cd: 0 }, { id: "rally", cd: 0 }];
  const sweep = (/** @type {number | undefined} */ up) => {
    const d = { ...structuredClone(s), events: [] };
    if (up) d.allies[0].galeUp = up;
    useSkill(d, always(), d.allies[0], { slot: 0, targets: d.monsters.slice() }, false);
    assert.equal(d.allies[0].galeUp, undefined);
    return d.events.flatMap((e) => (e.kind === "attack" ? [e.damage] : []));
  };
  const [base, boosted] = [sweep(undefined), sweep(0.25)];
  assert.equal(base.length, 3);
  boosted.forEach((n, i) => assert.ok(n > base[i] * 1.15 && n < base[i] * 1.35, `${base[i]} → ${n}`));
  ally.galeUp = 0.25;
  useSkill(s, always(), ally, { slot: 1, targets: [ally] }, false);
  assert.equal(ally.galeUp, 0.25, "攻撃でない技では減らない");
});

test("入れ替わりで下がり続けても撤退モードに入らない。ふつうに下がれば入る", () => {
  let s = traveler(["#########", "#MM@..k.#", "#########"]);
  for (let i = 0; i < 2; i++) {
    s = reduce(s, west);
    assert.deepEqual(s.retreat, { streak: 0, turns: 0 });
  }
  assert.equal(s.player.x, 1);
  let again = traveler(["#########", "#.M@..k.#", "#########"]);
  again.allies[0].galeTurn = 0;
  again = reduce(again, west);
  assert.deepEqual(again.retreat, { streak: 0, turns: 0 }, "特性が待ち中でも数えない");
  assert.ok(reduce(again, west).retreat.turns > 0, "続けて歩いて下がれば入る");
  assert.ok(reduce(traveler(["#########", "#..@M.k.#", "#########"]), west).retreat.turns > 0);
  assert.ok(reduce({ ...traveler(["#########", "#.M@..k.#", "#########"]), hero: "A" }, west).retreat.turns > 0, "ほかの主人公は今までどおり");
});

test("追い風: 3 マスまで。足止め中と壁越しでも使え、4 マスは理由だけを出してターンも待ちも使わない", () => {
  const reach = traveler(["#########", "#@..M..k#", "#########"]);
  reach.player.ail.bind = 3;
  const next = reduce(reach, gale);
  assert.deepEqual([next.player.x, next.allies[0].x, next.turn, next.player.skills[0].cd], [4, 1, 1, 5]);
  assert.deepEqual(next.trail[0], { x: 1, y: 1 });
  const wall = reduce(traveler(["#######", "#@#M..#", "#######"]), gale);
  assert.deepEqual([wall.player.x, wall.allies[0].x], [3, 1]);
  const s = traveler(["#########", "#@...M.k#", "#########"]);
  for (const act of [gale, /** @type {const} */ ({ type: "skill", slot: 0 }), /** @type {const} */ ({ type: "skill", slot: 0, dir: "e" })]) {
    const far = reduce(s, act);
    assert.deepEqual([far.player.x, far.turn, far.player.skills[0].cd, far.log.at(-1)], [1, 0, 0, "3 マス以内に仲間がいないので、追い風は使えない。"]);
  }
});

test("追い風: 仲間がいなければ、向きを選んで 2 マス先まで移る", () => {
  const s = traveler(["#######", "#@....#", "#######"]);
  s.player.ail.bind = 3;
  const act = /** @type {const} */ ({ type: "skill", slot: 0, dir: "e" });
  assert.equal(reduce(s, { type: "skill", slot: 0 }), s, "向きが要る");
  assert.deepEqual(skillArea(s, 0, "e"), [{ x: 3, y: 1 }]);
  const next = reduce(s, act);
  assert.deepEqual([next.player.x, next.turn, next.player.skills[0].cd], [3, 1, 5]);
  assert.equal(reduce(traveler(["#####", "#@.##", "#####"]), act).player.x, 2, "壁の手前まで");
  assert.equal(reduce(traveler(["#####", "#@#.#", "#####"]), act).turn, 0);
});

test("追い風: 交換した先の階段とアイテムは、歩いて入ったときと同じ", () => {
  const s = traveler(["#######", "#@.M..#", "#######"]);
  s.items = [{ kind: "herb", x: 3, y: 1 }];
  assert.deepEqual(reduce(s, gale).inventory, ["herb"]);
  const left = reduce(s, { ...gale, pickup: false });
  assert.deepEqual([left.inventory, left.items.length, asksFoot(s, left, gale, "ask")], [[], 1, true]);
  s.map.tiles[s.map.width + 3] = traveler([">"]).map.tiles[0];
  assert.equal(reduce(s, gale).stairsPrompt, true);
});

test("弱点: 仲間がいる間だけ、通常の攻撃と技に 1 回ずつ −10%", () => {
  const s = traveler(["######", "#M@k.#", "######"]);
  const [foe] = s.monsters;
  for (const skill of [undefined, skillById("rockbreak"), skillById("windblade")]) {
    assert.equal(heroKitRate(s, s.player, foe, skill), 0.9);
    assert.equal(heroKitRate({ ...s, allies: [] }, s.player, foe, skill), 1);
    const hit = (/** @type {GameState} */ d) => partyDamage(d, { ...createRng(1), chance: () => false }, d.player, foe, 1000, skill);
    assert.equal(hit(s), Math.floor(hit({ ...s, hero: undefined }) * 0.9));
  }
  assert.equal(heroKitRate(s, s.allies[0], foe), 1);
});

test("追い風は最初から 1 枠にあり、候補にも入れ替えにも出ない。最初の技に合う技が必ず入る", () => {
  const s = createGame(3, { hero: "B" });
  assert.deepEqual(s.player.skills, [{ id: WIND, cd: 0 }]);
  for (let seed = 1; seed <= 60; seed++) for (const level of [2, 5, 9]) assert.ok(rollOptions(s, createRng(seed), level).every((o) => o.id !== WIND));
  assert.deepEqual(forgetSlots([{ id: WIND }, { id: "whirl" }]), [1]);
  for (let seed = 1; seed <= 300; seed++) {
    const ids = firstSkillChoice(seed, "B").options.map((o) => o.id);
    assert.equal(ids.length, FIRST_SKILL.choices);
    assert.equal(ids.filter((id) => ["windblade", "frostlance"].includes(id)).length, 1, `シード ${seed}`);
  }
});

test("前の版で始めた旅人は、枠が空いていれば追い風を持つ。埋まっていれば持たない", () => {
  const old = JSON.parse(JSON.stringify(createGame(8, { hero: "B" })));
  old.player.skills = [{ id: "whirl", cd: 2 }];
  old.checkpoint = { ...old, player: { ...old.player, skills: [] } };
  const kept = /** @type {any} */ (migrateSavedGame(old, 17));
  assert.deepEqual(kept.player.skills, [{ id: "whirl", cd: 2 }, { id: WIND, cd: 0 }]);
  assert.deepEqual(kept.checkpoint.player.skills, [{ id: WIND, cd: 0 }]);
  assert.ok(isSavedGame(kept));
  const six = ["rockbreak", "whirl", "shove", "glare", "shell", "windblade"].map((id) => ({ id, cd: 0 }));
  const full = { ...old, checkpoint: null, player: { ...old.player, skills: six } };
  assert.deepEqual(migrateSavedGame(full, 17), full);
  for (const hero of /** @type {const} */ (["A", undefined])) {
    const other = JSON.parse(JSON.stringify(createGame(8, { hero })));
    assert.deepEqual(migrateSavedGame(other, 17), other);
  }
});

test("相手選び: 自分は出ず、1 番が最初の仲間。届かない仲間は選べず、だれにも届かなければ開かない", () => {
  const s = traveler(["##########", "#@.M..M.k#", "##########"]);
  const view = giveView(s, { type: "skill", slot: 0 });
  assert.deepEqual(view?.options.map((o) => [o.target, o.disabled]), [[100, false], [101, true]]);
  /** @type {any[]} */
  const sent = [];
  const at = (/** @type {GameState} */ state) => {
    const v = /** @type {any} */ ({ started: true, sheet: null, compare: null, equipPick: null, givePick: null });
    return { view: v, commands: createCommands({ state: () => state, view: v, dispatch: (a) => sent.push(a), redraw() {}, closeMenus() {} }) };
  };
  const near = at(s);
  near.commands.chooseSkill(0);
  assert.deepEqual(near.view.givePick, { type: "skill", slot: 0 });
  near.commands.chooseGive(1);
  assert.deepEqual(sent, []);
  near.commands.chooseGive(0);
  assert.deepEqual(sent, [gale]);
  const far = at(traveler(["#########", "#@...M.k#", "#########"]));
  far.commands.chooseSkill(0);
  assert.deepEqual([far.view.givePick, sent.at(-1)], [null, { type: "skill", slot: 0 }]);
  const alone = at(traveler(["#########", "#@.....k#", "#########"]));
  alone.commands.chooseSkill(0);
  assert.equal(alone.view.skillAim, 0);
  assert.equal(skillChoices(s, s.monsters[0].id)[0].ready, true, "敵のメニューからも使える");
});

test("風は入れ替わった 2 つのマスに出て、戦闘演出 OFF では出ない", () => {
  const s = traveler(NEAR);
  const next = reduce(s, east);
  const e = next.events.find((x) => x.kind === "swap");
  assert.ok(e && e.kind === "swap");
  assert.deepEqual(windEffects(e, "B", true).map((w) => [w.at.x, w.light]), [[2, true], [3, true]]);
  assert.deepEqual(windEffects({ ...e, wind: false }, "B", false), []);
  assert.deepEqual(windEffects(e, "A", false), []);
  const count = (/** @type {boolean} */ off) => {
    const fx = createFx({ reduced: () => false, off: () => off });
    fx.play(next, 0, 1, s);
    return fx.frame(1).overlays.filter((o) => o.effect.kind === "wind").length;
  };
  assert.deepEqual([count(false), count(true)], [2, 0]);
});

test("自動プレイは、敵の隣で HP が少ない仲間と追い風で入れ替わる", () => {
  const s = traveler(["#########", "#@..Mk..#", "#########"]);
  assert.deepEqual(decide(s), gale);
  s.allies[0].hp = allyPower(s.allies[0]).hp;
  assert.notEqual(decide(s).type, "skill");
  const both = traveler(["#########", "#.k.....#", "#.@.Mk..#", "#....k..#", "#########"]); // 自分の隣にも敵がいるときは、仲間のほうが囲まれていて、自分の HP に余裕があるときだけ
  assert.deepEqual(decide(both), gale);
  both.player.hp = Math.floor(playerPower(both).hp * 0.6);
  assert.notDeepEqual(decide(both), gale);
});

test("仲間どうしの入れ替わりでは働かない（主人公の入れ替わりの処理だけが付ける）", () => {
  const s = traveler(NEAR);
  assert.equal(heroKit("B")?.trait.swap?.every, 4);
  swapPlaces(s, s.allies[0]);
  assert.equal(s.allies[0].galeTurn, s.turn);
  const tank = traveler(["#########", "#..@KU.k#", "#########"]);
  for (const a of tank.allies) { a.hp = allyPower(a).hp; a.ail.sleep = 0; }
  tank.allies[0].role = "tank";
  const next = reduce(tank, { type: "wait" });
  assert.equal(next.tankSwapTurn, 0, "タンクが前の仲間と入れ替わった");
  assert.ok(next.allies.every((a) => a.galeUp === undefined && a.galeTurn === undefined));
});
