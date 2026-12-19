// 仲間のクラスとスキルの選択（GD 157 章）: 伸び方、クールタイムの下限、タンクの狙われやすさ、スキルの 2 択。
import { test } from "node:test";
import assert from "node:assert/strict";
import { createRng } from "@kit/rng";
import { reduce } from "../src/core/reduce.js";
import { monsterStats } from "../src/core/monster.js";
import { cooldownOf } from "../src/core/gear-effects.js";
import { emptyEquipment } from "../src/core/equipment.js";
import { byTaunt, recommendedClass, startAllyPicks, tauntedTarget } from "../src/core/ally-class.js";
import { chooseSkill } from "../src/core/skill-ai.js";
import { allyGainExp, expForNext } from "../src/core/progress.js";
import { BOSS_ALLY_SPECIES } from "../src/data/boss-allies.js";
import { CLASSES, CLASS_RULES, RECOMMENDED_CLASS } from "../src/data/classes.js";
import { SPECIES } from "../src/data/monsters.js";
import { LEARNSETS, skillById } from "../src/data/skills.js";
import { SUPPORT_LEARNSETS, SUPPORT_SPECIES } from "../src/data/supporters.js";
import { fromAscii } from "./helpers.js";

/** @typedef {import("../src/core/reduce.js").GameState} GameState */

const slots = (/** @type {string[]} */ ids) => ids.map((id) => ({ id, cd: 0 }));
const IVS = { hp: 8, atk: 8, def: 8, spd: 8, luk: 8 };

test("クラスの伸び方: タンクは HP・防御が高く攻撃・速さが低い。アタッカーは攻撃・速さ、サポートは HP・速さが高い", () => {
  const at = (/** @type {any} */ role) => monsterStats({ species: "mokori", ivs: IVS, level: 15, role });
  const none = at(undefined);
  const tank = at("tank");
  const attacker = at("attacker");
  const support = at("support");
  assert.ok(tank.hp > none.hp && tank.def > none.def && tank.atk < none.atk && tank.spd < none.spd, JSON.stringify([none, tank]));
  assert.ok(attacker.atk > none.atk && attacker.spd > none.spd && attacker.def === none.def && attacker.hp === none.hp);
  assert.ok(support.hp > none.hp && support.spd > none.spd && support.atk === none.atk && support.def === none.def);
  assert.ok(support.hp < tank.hp, "サポートの HP は少しだけ");
  assert.deepEqual(monsterStats({ species: "mokori", ivs: IVS, level: 1, role: "tank" }), monsterStats({ species: "mokori", ivs: IVS, level: 1 }), "Lv1 では同じ");
});

test("クラスは今の Lv までの伸びにもさかのぼって効く: Lv 8 で選んでも、Lv 1 からそのクラスで育ったのと同じ", () => {
  const s = fromAscii(["#####", "#@M.#", "#####"]);
  const ally = s.allies[0];
  ally.level = 8;
  ally.ivs = { ...IVS };
  const before = monsterStats(ally);
  startAllyPicks(s, ally);
  const tank = reduce(s, { type: "allyPick", index: CLASSES.findIndex((c) => c.id === "tank") }).allies[0];
  const now = monsterStats(tank);
  assert.deepEqual(now, monsterStats({ species: ally.species, ivs: IVS, level: 8, role: "tank" }));
  assert.ok(now.hp > before.hp && now.def > before.def && now.atk < before.atk, JSON.stringify([before, now]));
  assert.equal(tank.hp, now.hp, "HP は選んだクラスの最大まで");
});

test("クールタイム: アタッカーは攻撃スキル −1、サポートは補助スキル −3。最低 1 は残り、縮まないスキルとほかの種類は変わらない", () => {
  const unit = (/** @type {string} */ role) => ({ role, equipment: emptyEquipment() });
  assert.equal(cooldownOf(unit("attacker"), 5, false, "strike"), 4);
  assert.equal(cooldownOf(unit("attacker"), 2, false, "ranged"), CLASS_RULES.minCooldown);
  assert.equal(cooldownOf(unit("attacker"), 6, false, "heal"), 6);
  assert.equal(cooldownOf(unit("support"), 9, false, "buff"), 6);
  assert.equal(cooldownOf(unit("support"), 3, false, "hex"), 1);
  assert.equal(cooldownOf(unit("support"), 1, false, "cure"), 1);
  assert.equal(cooldownOf(unit("support"), 4, false, "area"), 4);
  assert.equal(cooldownOf(unit("tank"), 5, false, "strike"), 5);
  assert.equal(cooldownOf(unit("support"), 8, true, "heal"), 8, "縮まないスキル");
  assert.equal(CLASS_RULES.minCooldown, 1);
});

test("タンクは狙われやすい: 同じ距離ならタンク、少し遠くてもタンク。クラスが無ければ近い者（同じなら主人公）", () => {
  const s = fromAscii(["#########", "#@..m..M#", "#########"], { rooms: [{ x: 1, y: 1, w: 7, h: 1 }] });
  const m = s.monsters[0];
  const party = () => [s.player, ...s.allies];
  assert.equal(tauntedTarget(s, m, party()), s.player);
  s.allies[0].role = "tank";
  assert.equal(tauntedTarget(s, m, party()), s.allies[0]);
  s.allies[0].x = 6; // 主人公 3 マス・タンク 2 マス
  s.player.x = 2; // 主人公 2 マス・タンク 2 マス
  assert.equal(tauntedTarget(s, m, party()), s.allies[0]);
  s.player.x = 3; // 主人公 1 マス・タンク 2 マス
  assert.equal(tauntedTarget(s, m, party()), s.allies[0], "1 マス遠くてもタンク");
  assert.deepEqual(byTaunt(party()), [s.allies[0], s.player]);
  s.allies[0].role = "attacker";
  assert.equal(tauntedTarget(s, m, party()), s.player);
});

test("仲間になると、3 つ目からのスキルを外してクラスを選ぶ待ちになる。クラスは選ばないことはできない", () => {
  const s = fromAscii(["#####", "#@M.#", "#####"]);
  const ally = s.allies[0];
  ally.level = 9;
  ally.skills = slots(["whirl", "clearwater", "rally"]);
  startAllyPicks(s, ally);
  assert.deepEqual([ally.skills.map((k) => k.id), ally.picks, s.allyPick], [["whirl", "clearwater"], 1, { who: ally.id, kind: "class" }]);
  assert.equal(reduce(s, { type: "allyPick", index: null }), s, "クラスは選ぶまで閉じない");
  assert.equal(reduce(s, { type: "wait" }), s, "選ぶまでほかの行動はできない");
  const chosen = reduce(s, { type: "allyPick", index: CLASSES.findIndex((c) => c.id === "tank") });
  assert.equal(chosen.allies[0].role, "tank");
  assert.equal(chosen.turn, s.turn);
  const pick = chosen.allyPick;
  assert.ok(pick && pick.kind === "skill", "続けてスキルの 2 択");
  assert.ok(pick.options.includes("rally") && pick.options.length <= CLASS_RULES.choices);
  const skipped = reduce(chosen, { type: "allyPick", index: null });
  assert.deepEqual([skipped.allies[0].skills.length, skipped.allyPick, skipped.allies[0].picks], [2, null, undefined], "選ばないこともできる");
  const learned = reduce(chosen, { type: "allyPick", index: 0 });
  assert.deepEqual(learned.allies[0].skills.map((k) => k.id), ["whirl", "clearwater", pick.options[0]]);
});

test("レベルアップの 3 つ目からは、まだ持っていない習得候補の 2 つから選ぶ（2 つ目までは今までどおり自動）", () => {
  const s = fromAscii(["#####", "#@M.#", "#####"]);
  s.allies[0] = { ...s.allies[0], species: "hotarubina", level: 8, skills: slots(["soothe", "clearwater"]) };
  let found = /** @type {GameState | null} */ (null);
  for (let seed = 1; seed <= 100 && !found; seed++) {
    const d = structuredClone(s);
    allyGainExp(d, createRng(seed), d.allies[0], expForNext(8) - d.allies[0].exp);
    if (d.allyPick) found = d;
  }
  assert.ok(found?.allyPick && found.allyPick.kind === "skill");
  const { options } = found.allyPick;
  assert.equal(options.length, CLASS_RULES.choices);
  assert.equal(new Set(options).size, 2);
  for (const id of options) assert.ok(LEARNSETS.hotarubina.learn.some((c) => c.id === id && c.level <= 9) && !["soothe", "clearwater"].includes(id), id);
  assert.equal(found.allies[0].skills.length, 2, "選ぶまでは覚えない");
  const after = reduce(found, { type: "allyPick", index: 1 });
  assert.equal(after.allies[0].skills.at(-1)?.id, options[1]);

  const two = fromAscii(["#####", "#@M.#", "#####"]);
  two.allies[0] = { ...two.allies[0], species: "hotarubina", level: 3, skills: slots(["soothe"]) };
  for (let seed = 1; seed <= 30; seed++) {
    const d = structuredClone(two);
    allyGainExp(d, createRng(seed), d.allies[0], expForNext(3) - d.allies[0].exp);
    assert.ok(!d.allyPick, "2 つ目は自動");
  }
});

test("サポート向けの 5 種は補助のスキルだけを覚え、仲間の AI は状態異常の味方を治し、敵を弱らせる", () => {
  assert.equal(SUPPORT_SPECIES.length, 5);
  for (const sp of SUPPORT_SPECIES) {
    assert.deepEqual(LEARNSETS[sp.id].learn, SUPPORT_LEARNSETS[sp.id].learn, sp.id);
    for (const c of LEARNSETS[sp.id].learn) assert.ok(CLASS_RULES.supportKinds.includes(skillById(c.id).kind), `${sp.id} ${c.id}`);
  }
  const s = fromAscii(["#######", "#@M.m.#", "#######"], { rooms: [{ x: 1, y: 1, w: 5, h: 1 }] });
  const ally = s.allies[0];
  ally.skills = slots(["clearwater", "wiltsong"]);
  s.player.ail.poison = 3;
  const foes = s.monsters;
  const friends = [s.player, ...s.allies];
  assert.deepEqual(chooseSkill(s, ally, foes, friends), { slot: 0, targets: [s.player] });
  s.player.ail.poison = 0;
  assert.deepEqual(chooseSkill(s, ally, foes, friends), { slot: 1, targets: [s.monsters[0]] });
  const used = reduce({ ...s, player: { ...s.player, ail: { ...s.player.ail, poison: 3 } } }, { type: "wait" });
  assert.equal(used.player.ail.poison, 0, "治す");
  assert.ok(used.allies[0].skills[0].cd > 0);
});

test("おすすめの表は全種をちょうど埋め、どれも実在するクラス", () => {
  assert.deepEqual(Object.keys(RECOMMENDED_CLASS).sort(), [...SPECIES, ...BOSS_ALLY_SPECIES].map((s) => s.id).sort());
  const ids = CLASSES.map((c) => c.id);
  for (const [species, id] of Object.entries(RECOMMENDED_CLASS)) assert.ok(ids.includes(id), `${species}: ${id}`);
});

test("おすすめのクラス: 選べる中にあればその id、なければ null。色違い・ぬしは元の種と同じ", () => {
  const all = CLASSES.map((c) => c.id);
  assert.equal(recommendedClass("hotarubina", all), "support");
  assert.equal(recommendedClass("hotarubina", ["tank", "attacker"]), null);
  for (const id of ["unknown", "toString"]) assert.equal(recommendedClass(id, all), null);
  const ally = fromAscii(["#####", "#@M.#", "#####"]).allies[0];
  for (const form of [{ shiny: true }, { nushi: true }]) assert.equal(recommendedClass({ ...ally, ...form }.species, all), RECOMMENDED_CLASS[ally.species]);
});
