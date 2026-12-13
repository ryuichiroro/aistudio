// 鎧のボスの突進が止まらないこと（GD 113 章）。
import { test } from "node:test";
import assert from "node:assert/strict";
import { createRng } from "@kit/rng";
import { createBoss } from "../src/core/monster.js";
import { armorTurn, canDodge } from "../src/core/boss-gimmicks.js";
import { allyFromOffer } from "../src/core/allies.js";
import { bossInfo } from "../src/data/bosses.js";
import { fromAscii } from "./helpers.js";

const ROOM = { x: 1, y: 1, w: 12, h: 7 };
const ROWS = ["##############", ...Array.from({ length: 7 }, () => "#............#"), "##############"];
const info = /** @type {import("../src/data/bosses.js").BossInfo} */ (bossInfo("ooguro"));

/** @param {{ x: number, y: number }} at @param {{ x: number, y: number }} player @param {{ x: number, y: number }[]} [allies] */
function scene(at, player, allies = []) {
  const s = fromAscii(ROWS, { rooms: [ROOM] });
  const boss = createBoss({ id: 50, species: "ooguro", ...at });
  boss.locked = true;
  boss.armor = info.layers;
  Object.assign(s, { monsters: [boss], bossRoom: { ...ROOM }, bossMet: true, nextId: 60 });
  Object.assign(s.player, player, { hp: 999 });
  s.allies = allies.map((p, i) => ({ ...allyFromOffer(s, { species: "mokori", level: 9, ivs: { hp: 5, atk: 5, def: 5, spd: 5, luk: 5 }, shiny: false, ...p, skills: [] }), id: 70 + i }));
  return { s, boss };
}

test("壁際で囲まれて助走できなくても、固まったらすぐ突進を構える", () => {
  const { s, boss } = scene({ x: 11, y: 1 }, { x: 12, y: 3 }, [{ x: 10, y: 2 }, { x: 10, y: 3 }, { x: 11, y: 3 }]);
  assert.ok(armorTurn(s, createRng(1), boss, info));
  assert.ok(boss.omen && boss.omen.cells.length > 0);
});

test("どこで固まっても、最初の行動で、主人公が 1 歩でよけられる向きに構える", () => {
  for (let bx = 1; bx <= 11; bx++) for (let by = 1; by <= 6; by++) for (let x = bx - 1; x <= bx + 2; x++) for (let y = by - 1; y <= by + 2; y++) {
    if (x < 1 || y < 1 || x > 12 || y > 7 || (x >= bx && x <= bx + 1 && y >= by && y <= by + 1)) continue;
    const { s, boss } = scene({ x: bx, y: by }, { x, y });
    assert.ok(armorTurn(s, createRng(1), boss, info) && boss.omen, `ボス ${bx},${by} 主人公 ${x},${y}`);
    assert.ok(canDodge(s, boss.omen.cells), `よけられる: ボス ${bx},${by} 主人公 ${x},${y}`);
  }
});
