import { test } from "node:test";
import assert from "node:assert/strict";
import { reduce } from "../src/core/reduce.js";
import { allyAttack, enemyAttack, playerAttack, hurtParty } from "../src/core/actions.js";
import { allyPower, playerPower } from "../src/core/effective.js";
import { gainExp } from "../src/core/progress.js";
import { useSkill } from "../src/core/skill-ai.js";
import { playerStats } from "../src/core/stats.js";
import { itemById } from "../src/data/items.js";
import { fromAscii } from "./helpers.js";

/** @typedef {import("../src/core/reduce.js").GameState} GameState */
/** @typedef {import("@kit/rng").Rng} Rng */

const ROWS = ["#######", "#@m.M.#", "#######"];
const ROOM = { rooms: [{ x: 1, y: 1, w: 5, h: 1 }] };

/**
 * 確率をすべて当てる（always）か外す、決まった乱数。命中は判定ごとに hitFirst で決める。
 * @param {boolean} always
 * @returns {Rng}
 */
function fixedRng(always) {
  let first = true;
  return /** @type {Rng} */ (/** @type {unknown} */ ({
    float: () => 0.5,
    int: (/** @type {number} */ min) => min,
    pick: (/** @type {unknown[]} */ xs) => xs[0],
    shuffle: (/** @type {unknown[]} */ xs) => [...xs],
    chance: () => { if (first) { first = false; return true; } return always; },
  }));
}

/** @returns {GameState} 敵は HP が多く、プレイヤーは Lv10 */
function setup() {
  const s = fromAscii(ROWS, { ...ROOM, level: 5 });
  s.monsters[0].hp = 999;
  s.player.level = 10;
  s.monsters[0].dormant = true; // 眠っている敵は運でかわさない（装備の効果だけを見る）
  s.player.hp = playerStats(10).hp;
  return structuredClone(s);
}

test("雷鳴の槍: 会心で通常の攻撃のダメージが 2 倍", () => {
  const plain = setup();
  plain.player.equipment.weapon = "thunderspear";
  const crit = structuredClone(plain);
  playerAttack(plain, fixedRng(false), 0);
  playerAttack(crit, fixedRng(true), 0);
  const d = (/** @type {GameState} */ s) => 999 - s.monsters[0].hp;
  assert.equal(d(crit), d(plain) * 2);
  assert.ok(crit.log.some((l) => l.includes("会心")));
});

test("星砕きの斧: 相手の防御を半分無視して、同じ攻撃力でもダメージが増える", () => {
  const axe = setup();
  axe.player.equipment.weapon = "starsplitter";
  const same = setup();
  same.player.equipment.weapon = "greatsword"; // 攻撃 +10 と比べるため、攻撃を合わせる
  same.player.level = axe.player.level;
  const atkDiff = playerPower(axe).atk - playerPower(same).atk;
  same.player.buff = { atk: (playerPower(same).atk + atkDiff) / playerPower(same).atk, def: 1, turns: 5 };
  playerAttack(axe, fixedRng(false), 0);
  playerAttack(same, fixedRng(false), 0);
  assert.ok(999 - axe.monsters[0].hp > 999 - same.monsters[0].hp);
});

test("吸い牙の小刀: 与えたダメージの 25% を回復する（最大 HP まで）", () => {
  const s = setup();
  s.player.equipment.weapon = "fangknife";
  s.player.hp = 5;
  playerAttack(s, fixedRng(false), 0);
  const dealt = 999 - s.monsters[0].hp;
  assert.equal(s.player.hp, 5 + Math.max(1, Math.floor(dealt * itemById("fangknife").amount)));
  const full = setup();
  full.player.equipment.weapon = "fangknife";
  playerAttack(full, fixedRng(false), 0);
  assert.equal(full.player.hp, playerPower(full).hp, "最大を超えない");
});

test("毒草の鎌: 当たると確率で相手を毒にする。仲間が着けても効く", () => {
  const s = setup();
  s.allies[0].equipment.weapon = "venomsickle";
  s.allies[0].x = 3;
  allyAttack(s, fixedRng(true), s.allies[0], 0);
  assert.equal(s.monsters[0].ail.poison, itemById("venomsickle").turns);
  const miss = setup();
  miss.allies[0].equipment.weapon = "venomsickle";
  allyAttack(miss, fixedRng(false), miss.allies[0], 0);
  assert.equal(miss.monsters[0].ail.poison, 0);
});

test("茨の外套: 敵の通常の攻撃で受けたダメージの 30% を返す", () => {
  const s = setup();
  s.player.equipment.armor = "thorncloak";
  const hp = s.player.hp;
  enemyAttack(s, fixedRng(false), s.monsters[0], s.player);
  const taken = hp - s.player.hp;
  assert.ok(taken > 0);
  assert.equal(999 - s.monsters[0].hp, Math.max(1, Math.floor(taken * itemById("thorncloak").amount)));
});

test("霧織りの衣: 確率で敵の通常の攻撃をかわす", () => {
  const s = setup();
  s.player.equipment.armor = "mistrobe";
  const hp = s.player.hp;
  enemyAttack(s, fixedRng(true), s.monsters[0], s.player);
  assert.equal(s.player.hp, hp);
  assert.ok(s.log.some((l) => l.includes("かわした")));
  const hit = setup();
  hit.player.equipment.armor = "mistrobe";
  enemyAttack(hit, fixedRng(false), hit.monsters[0], hit.player);
  assert.ok(hit.player.hp < hp);
});

test("竜骨の鎧: スキルの状態異常にならない", () => {
  const s = setup();
  s.player.equipment.armor = "dragonmail";
  s.monsters[0].skills = [{ id: "venom", cd: 0 }];
  useSkill(s, fixedRng(true), s.monsters[0], { slot: 0, targets: [s.player] }, true);
  assert.equal(s.player.ail.poison, 0);
  const bare = setup();
  bare.monsters[0].skills = [{ id: "venom", cd: 0 }];
  useSkill(bare, fixedRng(true), bare.monsters[0], { slot: 0, targets: [bare.player] }, true);
  assert.ok(bare.player.ail.poison > 0);
});

test("不屈の護符: HP が半分以上なら倒れるほどの一撃を HP 1 で耐え、半分未満なら倒れる", () => {
  const s = setup();
  s.player.equipment.accessory = "talisman";
  hurtParty(s, s.player, 9999);
  assert.equal(s.player.hp, 1);
  assert.equal(s.status, "playing");
  hurtParty(s, s.player, 9999);
  assert.equal(s.status, "dead", "HP 1 は半分未満");
});

test("学びの耳飾り: 得る経験値が 1.5 倍", () => {
  const s = setup();
  s.player.level = 1;
  s.player.exp = 0;
  s.player.equipment.accessory = "earring";
  gainExp(s, fixedRng(false), 4);
  assert.equal(s.player.exp, 6);
});

test("健脚の足輪: 最大 HP +20。外すと HP が最大までに収まる", () => {
  const s = fromAscii(["#####", "#@..#", "#####"], {});
  s.inventory = ["anklet"];
  const on = reduce(s, { type: "equip", index: 0, target: "player" });
  assert.equal(playerPower(on).hp, playerStats(1).hp + 20);
  const healed = { ...on, player: { ...on.player, hp: playerPower(on).hp } };
  const off = reduce(healed, { type: "unequip", target: "player", slot: "accessory" });
  assert.equal(off.player.hp, playerStats(1).hp);
  const a = fromAscii(["#####", "#@M.#", "#####"], {});
  a.allies[0].equipment.accessory = "anklet";
  assert.equal(allyPower(a.allies[0]).hp, allyPower({ ...a.allies[0], equipment: { weapon: null, armor: null, accessory: null } }).hp + 20);
});

test("特殊効果の装備を着けていなければ、攻撃の乱数の進み方は今までと同じ", () => {
  const s = fromAscii(ROWS, ROOM);
  s.monsters[0].hp = 999;
  const a = reduce(s, { type: "move", dir: "e" });
  const withVest = { ...s, player: { ...s.player, equipment: { weapon: "club", armor: "vest", accessory: null } } };
  const b = reduce(withVest, { type: "move", dir: "e" });
  assert.equal(a.rngState, b.rngState);
});
