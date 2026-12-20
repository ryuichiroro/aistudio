import { test } from "node:test";
import assert from "node:assert/strict";
import { createRng } from "@kit/rng";
import { VINNAGI } from "../src/data/bosses.js";
import { TILE } from "../src/data/dungeon.js";
import { damageEnemy, partyHit } from "../src/core/actions.js";
import { allyFromOffer } from "../src/core/allies.js";
import { monsterPower, playerPower } from "../src/core/effective.js";
import { isSeeThrough, isWalkable, setTiles } from "../src/core/map.js";
import { createBoss } from "../src/core/monster.js";
import { reduce } from "../src/core/reduce.js";
import { playTurn } from "../src/core/turn.js";
import { vinnagiAuroraCells, vinnagiRage, vinnagiRearRate, vinnagiTurn } from "../src/core/vinnagi-combat.js";
import { onVinnagiWater, tickVinnagiTerrain } from "../src/core/vinnagi-terrain.js";
import { readStart } from "../src/start.js";
import { fromAscii } from "./helpers.js";

const room = { x: 1, y: 1, w: 11, h: 7 };
const rows = ["#############", ...Array.from({ length: room.h }, () => "#...........#"), "#############"];

/** @param {number} form */
function arena(form) {
  const s = fromAscii(rows, { rooms: [room] });
  s.bossRoom = room;
  s.bossMet = true;
  s.vinnagi = { ice: [], water: [], fire: [] };
  s.player = { ...s.player, x: 3, y: 3, hp: 999 };
  const boss = createBoss({ id: s.nextId++, species: form === 1 ? "nagihara2" : "nagihara", x: 5, y: 3 });
  Object.assign(boss, { size: 2, vinnagiForm: form, facing: "s", skills: [] });
  s.monsters = [boss];
  return { s, boss };
}

test("氷柱は通行と射線をふさぎ、通常攻撃で割るとボスを巻き込む。残った氷柱は水たまりになる", () => {
  const { s, boss } = arena(0);
  const pillar = { x: 4, y: 3 };
  const intact = { x: 5, y: 2 };
  assert.ok(s.vinnagi);
  s.vinnagi.ice = [pillar, intact];
  boss.sleep = 10;
  setTiles(s, [pillar, intact], TILE.icePillar);
  assert.equal(isSeeThrough(s.map, pillar), false);
  assert.equal(isWalkable(s.map, pillar), false);
  assert.equal(reduce(s, { type: "move", dir: "e", bump: false }), s);

  const broken = reduce(s, { type: "attack", dir: "e" });
  assert.ok(isWalkable(broken.map, pillar));
  assert.equal(isWalkable(s.map, pillar), false);
  assert.equal(broken.monsters[0].hp, boss.hp - VINNAGI.ice.pillarDamage);
  assert.equal(broken.player.x, s.player.x);
  assert.equal(playerPower(broken).hp, 999);
  const changed = playTurn(broken, (d, rng) => damageEnemy(d, rng, d.monsters[0], d.monsters[0].hp, d.player));
  assert.ok(changed.vinnagi);
  assert.deepEqual(changed.vinnagi.ice, []);
  assert.deepEqual(changed.vinnagi.water, [intact]);
  assert.ok(isWalkable(changed.map, intact));
  assert.ok(isSeeThrough(changed.map, intact));
});

test("氷の背後3マスに限りダメージ補正が1.5倍になる", () => {
  const { boss } = arena(0);
  for (const x of [4, 5, 6]) assert.equal(vinnagiRearRate(boss, { x, y: 2 }), 1.5);
  assert.equal(vinnagiRearRate(boss, { x: 7, y: 2 }), 1);
  assert.equal(vinnagiRearRate(boss, { x: 5, y: 5 }), 1);
  assert.equal(vinnagiRearRate(boss, { x: 5, y: 1 }), 1);
});

test("炎の突進は水に乗ると防御が下がり、水と着地先を除いた跡が燃える", () => {
  const { s, boss } = arena(1);
  assert.ok(s.vinnagi);
  const water = { x: 7, y: 3 };
  s.vinnagi.water = [water];
  s.player.x = 11;
  const defense = monsterPower(boss).def;
  assert.ok(vinnagiTurn(s, createRng(2), boss));
  assert.equal(boss.x, 9);
  assert.ok(monsterPower(boss).def < defense);
  assert.ok(s.vinnagi.fire.some((p) => p.x === 5 && p.y === 3));
  assert.ok(s.vinnagi.fire.every((p) => p.x < boss.x && !onVinnagiWater(s, p)));
  s.turn += VINNAGI.fire.flameTurns;
  tickVinnagiTerrain(s);
  assert.deepEqual(s.vinnagi.fire, []);
});

test("氷炎の翼は同じターンの左右の隣接命中でだけ露出する", () => {
  const { s, boss } = arena(2);
  const rng = createRng(3);
  const ally = allyFromOffer(s, { species: "mokori", level: 4, ivs: boss.ivs, x: 7, y: 3, shiny: false, skills: [] });
  s.allies.push(ally);
  const defense = monsterPower(boss).def;
  s.player.x = 3;
  partyHit(s, rng, s.player, boss, 1);
  assert.equal(boss.vinnagiWings, undefined);
  s.player.x = 4;
  partyHit(s, rng, s.player, boss, 1);
  assert.equal(s.player.ail.freeze, 1);
  s.turn += 1;
  partyHit(s, rng, ally, boss, 1);
  assert.ok(ally.ail.burn);
  assert.equal(monsterPower(boss).def, defense);
  partyHit(s, rng, s.player, boss, 1);
  assert.ok(monsterPower(boss).def < defense);
  boss.hp = Math.ceil(monsterPower(boss).hp * VINNAGI.final.rageHp);
  assert.equal(vinnagiRage(boss), false);
  boss.hp -= 1;
  assert.equal(vinnagiRage(boss), true);
});

test("極光は2ターン前に予告し、中央列だけに当たらない", () => {
  const { s, boss } = arena(2);
  const rng = createRng(4);
  s.player.x = room.x + Math.floor(room.w / 2);
  s.player.y = 1;
  const ally = allyFromOffer(s, { species: "mokori", level: 20, ivs: boss.ivs, x: s.player.x + 1, y: 1, shiny: false, skills: [] });
  s.allies.push(ally);
  const hp = s.player.hp;
  const allyHp = ally.hp;
  assert.ok(vinnagiTurn(s, rng, boss));
  assert.equal(boss.omen?.at, s.turn + 2);
  assert.equal(vinnagiAuroraCells(s).length, (room.w - 1) * room.h);
  assert.ok(boss.omen?.cells.every((p) => p.x !== s.player.x));
  s.turn += 1;
  assert.equal(vinnagiTurn(s, rng, boss), false);
  assert.equal(ally.hp, allyHp);
  s.turn += 1;
  assert.ok(vinnagiTurn(s, rng, boss));
  assert.equal(s.player.hp, hp);
  assert.ok(ally.hp < allyHp);
});

test("開発用URLから各形態に直接入り、炎形態には試せる水たまりがある", () => {
  for (const phase of [1, 2, 3]) {
    const s = readStart(`?debug=boss-vinnagi-rework&phase=${phase}`).newGame(1);
    assert.ok(s.monsters.some((boss) => boss.vinnagiForm === phase - 1));
    assert.equal(s.player.hp, 999);
    if (phase === 2) assert.ok(s.vinnagi?.water.length);
  }
});
