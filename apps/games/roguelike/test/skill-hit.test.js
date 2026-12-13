// スキルごとの命中率（GD 112 章）。
import { test } from "node:test";
import assert from "node:assert/strict";
import { createRng } from "@kit/rng";
import { useSkill } from "../src/core/skill-ai.js";
import { createMonster } from "../src/core/monster.js";
import { fromAscii } from "./helpers.js";

/** @param {string} id @param {number} n @returns {number} 主人公が隣の敵へ n 回使って、当たった割合 */
function hitShare(id, n) {
  const rng = createRng(5);
  let hits = 0;
  for (let i = 0; i < n; i++) {
    const s = fromAscii(["#####", "#@..#", "#####"]);
    const foe = createMonster(createRng(1), { id: 50, species: "mokori", level: 1, x: 2, y: 1 });
    foe.hp = 9999;
    s.monsters = [foe];
    s.player.skills = [{ id, cd: 0 }];
    useSkill(s, rng, s.player, { slot: 0, targets: [foe] }, false);
    if (s.events.some((e) => e.kind === "attack" && e.hit)) hits++;
    assert.ok(s.player.skills[0].cd > 0, "外れてもクールタイムは始まる");
  }
  return hits / n;
}

test("渾身の一撃の命中率は 80%、ほかの攻撃スキルは 95% のまま", () => {
  assert.ok(Math.abs(hitShare("allout", 3000) - 0.8) < 0.03);
  assert.ok(Math.abs(hitShare("rockbreak", 3000) - 0.95) < 0.02);
});
