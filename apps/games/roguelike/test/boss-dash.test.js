// 鎧のボスの突進が止まらないこと（GD 113 章）。
import { test } from "node:test";
import assert from "node:assert/strict";
import { DIRECTIONS, step } from "@kit/grid";
import { createRng } from "@kit/rng";
import { createBoss } from "../src/core/monster.js";
import { canDodge, rockCells } from "../src/core/boss-danger.js";
import { armorTurn } from "../src/core/boss-gimmicks.js";
import { helpStep } from "../src/core/ally-gimmick.js";
import { allyFromOffer } from "../src/core/allies.js";
import { bossHint } from "../src/core/boss-hint.js";
import { bossInfo } from "../src/data/bosses.js";
import { fromAscii } from "./helpers.js";

const ROOM = { x: 1, y: 1, w: 12, h: 7 };
const ROWS = ["##############", ...Array.from({ length: 7 }, () => "#............#"), "##############"];
const info = /** @type {import("../src/data/bosses.js").BossInfo} */ (bossInfo("ooguro"));
const rise = /** @type {import("../src/data/bosses.js").BossInfo} */ (bossInfo("ooguro2"));

/** @param {{ x: number, y: number }} at @param {{ x: number, y: number }} player @param {{ x: number, y: number }[]} [allies] */
function scene(at, player, allies = []) {
  const s = fromAscii(ROWS, { rooms: [ROOM] });
  const boss = createBoss({ id: 50, species: "ooguro", ...at });
  boss.size = 2; // 本番と同じ 2×2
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

/** 第二形態が最初の突進を構えたところ */
function combo() {
  const { s, boss } = scene({ x: 6, y: 3 }, { x: 3, y: 3 });
  boss.species = "ooguro2";
  boss.armor = 0;
  armorTurn(s, createRng(1), boss, rise);
  return { s, boss };
}
/** 主人公を、予告の外の遠くない床へ移して次のターンへ @param {ReturnType<typeof combo>["s"]} s @param {import("../src/core/monster.js").Monster} boss */
function dodge(s, boss) {
  const cells = boss.omen?.cells ?? [];
  for (let y = 1; y <= 7; y++) for (let x = 1; x <= 12; x++) {
    if (cells.some((c) => c.x === x && c.y === y) || (x >= boss.x && x <= boss.x + 1 && y >= boss.y && y <= boss.y + 1)) continue;
    Object.assign(s.player, { x, y });
  }
  s.turn += 1;
}

test("第二形態は 3 回続けて突進する: よけるたびにすぐ次を構え、3 回よけきると気絶して関門が解ける", () => {
  const { s, boss } = combo();
  assert.equal(rise.combo, 3);
  for (let n = 1; n <= 3; n++) {
    assert.ok(boss.omen && canDodge(s, boss.omen.cells), `${n} 回目を構える`);
    assert.match(bossHint(s, boss)?.text ?? "", new RegExp(`${n - 1}/3`));
    assert.ok(boss.locked && boss.sleep === 0);
    dodge(s, boss);
    armorTurn(s, createRng(n), boss, rise);
  }
  assert.ok(!boss.omen && !boss.locked && boss.dashes === undefined);
  assert.equal(boss.sleep, rise.stun);
});

test("第二形態の突進に当たると、気絶せず、連続の数えは最初から", () => {
  const { s, boss } = combo();
  dodge(s, boss);
  armorTurn(s, createRng(1), boss, rise);
  assert.equal(boss.dashes, 1);
  Object.assign(s.player, boss.omen?.cells[0]);
  s.turn += 1;
  armorTurn(s, createRng(1), boss, rise);
  assert.ok(boss.dashes === undefined && boss.locked && boss.sleep === 0);
});

test("突進を構えると、通り道の外の床に岩の予告も出る。主人公のよけ先は必ず残り、第二形態ほど多い", () => {
  assert.ok((rise.rocks ?? 0) > (info.rocks ?? 0) && (info.rocks ?? 0) > 0);
  for (let seed = 1; seed <= 60; seed++) {
    const { s, boss } = scene({ x: 6, y: 3 }, { x: 1 + (seed % 5), y: 1 + (seed % 7) });
    const track = [{ x: 5, y: 3 }, { x: 5, y: 4 }, { x: 4, y: 3 }, { x: 4, y: 4 }];
    const rocks = rockCells(s, createRng(seed), boss, track, rise.rocks ?? 0);
    assert.equal(new Set(rocks.map((p) => `${p.x},${p.y}`)).size, rocks.length, "重ならない");
    assert.ok(rocks.length > 10 && rocks.length <= Math.round(ROOM.w * ROOM.h * (rise.rocks ?? 0)));
    assert.ok(rocks.every((p) => !track.some((c) => c.x === p.x && c.y === p.y) && !(p.x >= 6 && p.x <= 7 && p.y >= 3 && p.y <= 4)));
    assert.ok(canDodge(s, [...track, ...rocks]), `よけ先が残る（シード ${seed}）`);
  }
  const { s, boss } = scene({ x: 6, y: 3 }, { x: 3, y: 3 });
  assert.deepEqual(rockCells(s, createRng(1), boss, [], 0), []);
});

test("岩は突進と同時に落ちて当たる。当たっても突進は壁まで進む", () => {
  const { s, boss } = scene({ x: 6, y: 3 }, { x: 3, y: 3 });
  armorTurn(s, createRng(1), boss, info);
  const rock = boss.omen?.rocks?.[0];
  assert.ok(rock && boss.omen?.cells.includes(rock), "光るマスに入っている");
  Object.assign(s.player, rock);
  const hp = s.player.hp;
  s.turn += 1;
  armorTurn(s, createRng(1), boss, info);
  assert.ok(s.player.hp < hp);
  assert.ok(s.log.some((l) => l.includes("岩が降り注いだ")));
  assert.equal(boss.armor, (info.layers ?? 0) - 1, "壁に激突して鎧がはがれる");
});

test("仲間は、通り道から出る先が岩のマスしかなければ岩のほうへ出る。岩だけなら空いたマスへよける", () => {
  const { s, boss } = scene({ x: 8, y: 3 }, { x: 12, y: 7 }, [{ x: 3, y: 3 }]);
  const a = s.allies[0];
  const around = DIRECTIONS.map((d) => step(a, d));
  const rocks = around.filter((p) => p.y !== 3);
  const track = [{ x: 2, y: 3 }, { x: 3, y: 3 }, { x: 4, y: 3 }];
  boss.omen = { cells: [...track, ...rocks], rocks, turn: 0 };
  const out = helpStep(s, a);
  assert.ok(out && out !== "hold" && out.y !== 3);
  boss.omen = { cells: [{ x: 3, y: 3 }], rocks: [{ x: 3, y: 3 }], turn: 0 };
  assert.ok(helpStep(s, a) !== "hold" && helpStep(s, a) !== null);
});
