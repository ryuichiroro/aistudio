import { test } from "node:test";
import assert from "node:assert/strict";
import { reduce } from "../src/core/reduce.js";
import { expShare } from "../src/core/actions.js";
import { monsterStats } from "../src/core/monster.js";
import { speciesById } from "../src/data/monsters.js";
import { EXP_SHARE, INVENTORY_MAX, RECRUIT } from "../src/data/rules.js";
import { fromAscii } from "./helpers.js";

/** @typedef {import("../src/core/reduce.js").GameState} GameState */

const ROOM = { rooms: [{ x: 1, y: 1, w: 7, h: 3 }] };
const FULL = ["#########", "#MUK....#", "#..@m...#", "#.......#", "#########"];

/**
 * 東の敵（HP 1）を倒して申し出が出た直後の state。
 * @param {string[]} rows
 * @returns {GameState}
 */
function offerAfterKill(rows) {
  for (let r = 1; r < 1000; r++) {
    const s = fromAscii(rows, { ...ROOM, rngState: r, ivs: 9 });
    s.monsters[0].hp = 1;
    const after = reduce(s, { type: "move", dir: "e" });
    if (after.offer) return after;
  }
  throw new Error("申し出が出ない");
}

test("満員でも申し出が出る（入れ替えの申し出）", () => {
  const s = offerAfterKill(FULL);
  assert.equal(s.allies.length, RECRUIT.maxAllies);
  assert.match(s.log.at(-1) ?? "", /いっぱい/);
});

test("満員で加えるには別れる仲間を選ぶ必要がある（選ばない・いない id は無効）", () => {
  const s = offerAfterKill(FULL);
  assert.equal(reduce(s, { type: "recruit", accept: true }), s);
  assert.equal(reduce(s, { type: "recruit", accept: true, replace: 999 }), s);
});

test("入れ替え: 選んだ仲間が消え、新しい個体が HP 全快でその場所に加わり、ほかの 2 体は変わらない。ターンを使わない", () => {
  const s = offerAfterKill(FULL);
  const [keep1, gone, keep2] = s.allies;
  s.allies[1].hp = 1;
  const after = reduce(s, { type: "recruit", accept: true, replace: gone.id });
  assert.equal(after.allies.length, RECRUIT.maxAllies);
  assert.ok(!after.allies.some((a) => a.id === gone.id));
  assert.deepEqual(after.allies.find((a) => a.id === keep1.id), keep1);
  assert.deepEqual(after.allies.find((a) => a.id === keep2.id), keep2);
  const fresh = after.allies.at(-1);
  assert.ok(fresh);
  assert.equal(fresh.hp, monsterStats(fresh).hp);
  assert.deepEqual([fresh.x, fresh.y], [gone.x, gone.y]);
  assert.equal(after.offer, null);
  assert.equal(after.turn, s.turn);
  assert.equal(after.rngState, s.rngState);
  assert.ok(after.log.some((l) => l.includes("と別れた")));
});

test("満員で断ると仲間は変わらず、ターンを使わない", () => {
  const s = offerAfterKill(FULL);
  const after = reduce(s, { type: "recruit", accept: false });
  assert.deepEqual(after.allies, s.allies);
  assert.equal(after.offer, null);
  assert.equal(after.turn, s.turn);
});

test("空きがあるときに別れる仲間を指定するのは無効", () => {
  const s = offerAfterKill(["#########", "#M......#", "#..@m...#", "#.......#", "#########"]);
  assert.equal(reduce(s, { type: "recruit", accept: true, replace: s.allies[0].id }), s);
});

test("お別れ: 仲間が消え、ターンを使わない。いない id・申し出の返事待ちのときは無効", () => {
  const s = fromAscii(["######", "#@MU.#", "######"], ROOM);
  const after = reduce(s, { type: "farewell", id: s.allies[0].id });
  assert.deepEqual(after.allies.map((a) => a.id), [s.allies[1].id]);
  assert.equal(after.turn, s.turn);
  assert.equal(after.rngState, s.rngState);
  assert.match(after.log.at(-1) ?? "", /と別れた/);
  assert.equal(reduce(s, { type: "farewell", id: 999 }), s);
  const offering = offerAfterKill(FULL);
  assert.equal(reduce(offering, { type: "farewell", id: offering.allies[0].id }), offering);
});

test("お別れした仲間の装備は持ち物に戻り、いっぱいなら足元に置かれる", () => {
  const s = fromAscii(["######", "#@MU.#", "######"], ROOM);
  s.allies[0].equipment.weapon = "herb";
  const after = reduce(s, { type: "farewell", id: s.allies[0].id });
  assert.deepEqual(after.inventory, ["herb"]);
  assert.equal(s.allies[0].equipment.weapon, "herb", "入力 state は変えない");
  const full = { ...s, inventory: new Array(INVENTORY_MAX).fill("bread") };
  const dropped = reduce(full, { type: "farewell", id: s.allies[0].id });
  assert.equal(dropped.inventory.length, INVENTORY_MAX);
  assert.deepEqual(dropped.items, [{ kind: "herb", x: s.player.x, y: s.player.y }]);
});

test("経験値の割合: floor(基本 × 割合)、最低 min", () => {
  assert.equal(expShare(10, true), Math.max(EXP_SHARE.min, Math.floor(10 * EXP_SHARE.killer)));
  assert.equal(expShare(10, false), Math.max(EXP_SHARE.min, Math.floor(10 * EXP_SHARE.others)));
  assert.equal(expShare(0, true), EXP_SHARE.min);
});

test("プレイヤーが倒すと、プレイヤーは倒した者の割合、仲間はほかの割合で経験値を得る", () => {
  const s = fromAscii(["#########", "#.M.U...#", "#..@m...#", "#.......#", "#########"], { ...ROOM, level: 3 });
  s.monsters[0].hp = 1;
  let after = s;
  for (let r = 1; after.kills === 0; r++) after = reduce({ ...s, rngState: r }, { type: "move", dir: "e" });
  const base = speciesById("mokori").exp * 3;
  assert.equal(after.player.exp, expShare(base, true));
  for (const a of after.allies) assert.equal(a.exp, expShare(base, false));
});

test("仲間が倒すと、その仲間は倒した者の割合、プレイヤーとほかの仲間はほかの割合", () => {
  const s = fromAscii(["#########", "#..@....#", "#....Mm.#", "#U......#", "#########"], { ...ROOM, level: 3 });
  s.monsters[0].hp = 1;
  let after = s;
  for (let r = 1; after.kills === 0 && r < 200; r++) after = reduce({ ...s, rngState: r }, { type: "wait" });
  assert.equal(after.kills, 1);
  const base = speciesById("mokori").exp * 3;
  const killer = s.allies[0].id;
  assert.equal(after.player.exp, expShare(base, false));
  assert.equal(after.allies.find((a) => a.id === killer)?.exp, expShare(base, true));
  assert.equal(after.allies.find((a) => a.id !== killer)?.exp, expShare(base, false));
});

test("離脱した仲間には経験値が入らない", () => {
  let s = fromAscii(["#########", "#.......#", "#.m@..Mk#", "#.......#", "#########"], { ...ROOM, level: 8 });
  s.monsters[0].hp = 1;
  s.monsters[0].level = 1;
  s.allies[0].hp = 1;
  for (let i = 0; i < 50 && s.allies.length > 0; i++) s = { ...reduce(s, { type: "wait" }), player: { ...s.player, hp: 999 } };
  assert.equal(s.allies.length, 0, "仲間は倒れた");
  assert.equal(s.monsters[0].species, "mokori");
  let after = s;
  for (let r = 1; after.kills === s.kills && r < 200; r++) after = reduce({ ...s, rngState: r }, { type: "move", dir: "w" });
  assert.equal(after.player.exp, s.player.exp + expShare(speciesById("mokori").exp, true));
  assert.equal(after.allies.length, 0);
});
