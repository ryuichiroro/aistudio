import { test } from "node:test";
import assert from "node:assert/strict";
import { createRng } from "@kit/rng";
import { useSkill } from "../src/core/skill-ai.js";
import { enemyAttack, playerAttack } from "../src/core/actions.js";
import { playerPower } from "../src/core/effective.js";
import { addBuff, tickBuff } from "../src/core/buffs.js";
import { itemById } from "../src/data/items.js";
import { passiveById } from "../src/data/passives.js";
import { tickPoison } from "../src/core/poison.js";
import { fromAscii } from "./helpers.js";

function scene() {
  const s = fromAscii(["######", "#.m..#", "#M@m.#", "######"]);
  for (const m of s.monsters) m.hp = 500;
  s.player.hp = 1;
  return s;
}

// 必ず命中し、低い運による回避や会心だけを除く。
const rng = () => ({ ...createRng(1), chance: (/** @type {number} */ p) => p >= 0.08 });

test("通常・遠距離・範囲で毒を各対象に一度だけ付与する", () => {
  for (const id of ["", "windblade", "firering"]) {
    const s = scene();
    const user = id === "windblade" ? s.allies[0] : s.player;
    user.equipment.weapon = "venomsickle";
    const targets = id === "firering" ? s.monsters : [s.monsters[1]];
    user.skills = [{ id, cd: 0 }];
    if (id) useSkill(s, rng(), user, { slot: 0, targets }, false);
    else playerAttack(s, rng(), 1);
    assert.ok(targets.every(m => m.ail.poison === 4));
    assert.equal(s.events.filter(e => e.kind === "effect" && e.effect === "poison").length, targets.length);
  }
});

test("双爪は命中ごとに追撃と吸収。追撃による再発動はない", () => {
  const s = scene();
  s.player.equipment.weapon = "twinblades";
  s.player.equipment.armor = "nushicloak";
  s.player.skills = [{ id: "twinclaw", cd: 0 }];
  useSkill(s, rng(), s.player, { slot: 0, targets: [s.monsters[0]] }, false);
  assert.equal(s.events.filter(e => e.kind === "damage").length, 2);
  assert.equal(s.events.filter(e => e.kind === "heal").length, 2);
  assert.ok(s.player.hp > 1);
});

test("風きり刃に幸運の会心と弱みを突くを一度ずつ適用", () => {
  function damage(passives = /** @type {string[]} */ ([])) {
    const s = scene();
    s.player.skills = [{ id: "windblade", cd: 0 }];
    s.player.passives = passives;
    s.monsters[0].ail.bind = 1;
    useSkill(s, rng(), s.player, { slot: 0, targets: [s.monsters[0]] }, false);
    return 500 - s.monsters[0].hp;
  }
  assert.equal(damage(["fortune", "ailHunt"]), Math.floor(damage() * 1.1) * 2);
});

test("回復・補助・毒による撃破では攻撃時効果を再発動しない", () => {
  const s = scene();
  s.player.equipment.weapon = "twinblades";
  s.player.passives = ["leech"];
  for (const id of ["soothe", "rally"]) {
    s.player.skills = [{ id, cd: 0 }];
    useSkill(s, rng(), s.player, { slot: 0, targets: [s.player] }, false);
  }
  s.monsters[0].hp = 1;
  s.monsters[0].ail.poison = 1;
  tickPoison(s, createRng(1));
  assert.equal(s.monsters.length, 1);
  assert.equal(s.events.filter(e => e.kind === "heal").length, 1);
  assert.ok(!s.events.some(e => e.kind === "damage" || e.kind === "attack"));
});

test("巻き込みは多段でも隣の敵ごとに一度。範囲技の対象には重ねない", () => {
  for (const id of ["twinclaw", "firering"]) {
    const s = scene();
    s.player.equipment.weapon = "galehalberd";
    s.player.skills = [{ id, cd: 0 }];
    const targets = id === "firering" ? s.monsters : [s.monsters[0]];
    useSkill(s, rng(), s.player, { slot: 0, targets }, false);
    assert.equal(s.events.filter(e => e.kind === "damage").length, id === "firering" ? 0 : 1);
  }
});

test("報いの鋼鎧: 通常の攻撃が当たると自分の防御の割合で反撃し、外れると反撃しない（GD 171 章）", () => {
  for (const hit of [true, false]) {
    const s = scene();
    const [p, m] = [s.player, s.monsters[0]];
    p.level = 20;
    p.hp = 100;
    p.equipment.armor = "vengemail";
    p.passives = ["guard", "guard"];
    enemyAttack(s, { ...createRng(1), chance: (/** @type {number} */ rate) => hit && rate >= 0.5 }, m, p);
    assert.equal(500 - m.hp, hit ? Math.floor(playerPower(s).def * itemById("vengemail").amount) : 0);
  }
});

test("盾の心得: 防御（装備とパッシブ込み）の割合だけ攻撃が上がる（GD 171 章）", () => {
  const s = scene();
  s.player.level = 20;
  const base = playerPower(s);
  s.player.equipment.armor = "ironmail";
  s.player.passives = ["shieldcraft", "shieldcraft", "guard"];
  const now = playerPower(s);
  assert.ok(now.def > base.def);
  assert.equal(now.atk, base.atk + Math.floor(now.def * 2 * passiveById("shieldcraft").amount + 1e-9));
});

test("盾の心得: 防御の一時効果と効果切れを攻撃に反映する", () => {
  const s = scene();
  const p = s.player;
  p.level = 20;
  p.equipment.armor = "ironmail";
  const baseAtk = playerPower(s).atk;
  p.passives = ["shieldcraft"];
  const normal = playerPower(s);
  const rate = passiveById("shieldcraft").amount;

  p.skills = [{ id: "shell", cd: 0 }];
  useSkill(s, rng(), p, { slot: 0, targets: [p] }, false);
  const guarded = playerPower(s);
  assert.ok(guarded.atk > normal.atk);
  assert.equal(guarded.atk, baseAtk + Math.floor(guarded.def * rate));
  for (let turns = p.buff?.turns ?? 0; turns > 0; turns--) p.buff = tickBuff(p.buff);
  assert.deepEqual(playerPower(s), normal);

  addBuff(p, { atk: 1, def: 0.5, turns: 1 });
  const weakened = playerPower(s);
  assert.ok(weakened.atk < normal.atk);
  assert.equal(weakened.atk, baseAtk + Math.floor(weakened.def * rate));
  addBuff(p, { atk: 1.5, def: 1, turns: 1 });
  assert.equal(playerPower(s).atk, Math.floor(weakened.atk * 1.5));
  p.buff = tickBuff(p.buff);
  assert.deepEqual(playerPower(s), normal);
});
