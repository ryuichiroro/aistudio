import { test } from "node:test";
import assert from "node:assert/strict";
import { reduce } from "../src/core/reduce.js";
import { playerPower } from "../src/core/effective.js";
import { monsterPower } from "../src/core/effective.js";
import { rollItemKind } from "../src/core/items.js";
import { createRng } from "@kit/rng";
import { ITEMS, RARITIES, RARITY_RATES, itemById } from "../src/data/items.js";
import { expForNext } from "../src/core/progress.js";
import { fromAscii, oddsOf } from "./helpers.js";

/** @typedef {import("../src/core/reduce.js").GameState} GameState */

const ROOM = { rooms: [{ x: 1, y: 1, w: 9, h: 3 }] };
const ROWS = ["###########", "#@M.......#", "#.........#", "#.........#", "###########"];

/**
 * 持ち物を kinds にした state。
 * @param {string[]} rows
 * @param {string[]} kinds
 * @param {object} [options]
 * @returns {GameState}
 */
function withItems(rows, kinds, options = ROOM) {
  const s = fromAscii(rows, options);
  s.inventory = kinds;
  return s;
}

/** P16 で足したアイテム（装備以外）と装備 */
const NEW_ITEMS = ["clearleaf", "hardincense", "witherfog", "bitterball", "piercer", "clearbell", "burstball", "banishcard", "oldnotes", "growdrop"];
const NEW_GEAR = ["fangknife", "venomsickle", "thunderspear", "starsplitter", "thorncloak", "mistrobe", "dragonmail", "anklet", "earring", "talisman"];

test("アイテム 10 個・装備 10 個を足し、装備は武器・防具・アクセサリが 3 つ以上ずつ", () => {
  for (const id of NEW_ITEMS) assert.notEqual(itemById(id).effect, "equip", id);
  const slots = NEW_GEAR.map((id) => itemById(id).slot);
  for (const slot of ["weapon", "armor", "accessory"]) assert.ok(slots.filter((s) => s === slot).length >= 3, slot);
  assert.equal(new Set(ITEMS.map((i) => i.id)).size, ITEMS.length, "id が重ならない");
  assert.equal(new Set(ITEMS.map((i) => i.name)).size, ITEMS.length, "名前が重ならない");
});

test("足したアイテムの効果の種類は、今あるものと重ならない", () => {
  const old = new Set(ITEMS.filter((i) => i.weight > 0 && !NEW_ITEMS.includes(i.id) && !NEW_GEAR.includes(i.id)).map((i) => i.effect === "equip" ? i.special : i.effect));
  for (const id of [...NEW_ITEMS, ...NEW_GEAR]) {
    const item = itemById(id);
    const key = item.effect === "equip" ? item.special : item.effect;
    if (key) assert.ok(!old.has(key), `${id} の効果 ${key} が今あるものと同じ`);
  }
});

test("出現する階: minFloor より浅い階には出ず、深い階ほど強い装備が出る", () => {
  for (let floor = 1; floor <= 5; floor++) {
    const rng = createRng(floor * 7);
    for (let i = 0; i < 2000; i++) {
      const item = itemById(rollItemKind(rng, floor));
      assert.ok((item.minFloor ?? 1) <= floor, `${item.id} が ${floor}F に出た`);
    }
  }
  /** @param {number} floor @param {"atk" | "def"} key */
  const best = (floor, key) => Math.max(...ITEMS.filter((i) => (i.minFloor ?? 1) <= floor).map((i) => i.bonus?.[key] ?? 0));
  assert.ok(best(3, "atk") > best(2, "atk") && best(2, "atk") > best(1, "atk"));
  assert.ok(best(3, "def") > best(2, "def") && best(2, "def") > best(1, "def"));
});

test("重みどおりに出る: 4F で足したアイテムがおおむねレア度の確率と重みの割合で出る", () => {
  const rng = createRng(42);
  const n = 40000;
  /** @type {Record<string, number>} */
  const count = {};
  for (let i = 0; i < n; i++) { const id = rollItemKind(rng, 4); count[id] = (count[id] ?? 0) + 1; }
  for (const id of [...NEW_ITEMS, ...NEW_GEAR]) {
    const expected = oddsOf(itemById(id), 4);
    assert.ok(Math.abs((count[id] ?? 0) / n - expected) < 0.01, `${id}: ${(count[id] ?? 0) / n} / ${expected}`);
  }
});

test("レア度: 1F はめずらしいまで、レアは 2F から、とてもレアは 4F から。どの枠にもふつうかめずらしいと、レア以上がある", () => {
  for (const r of RARITY_RATES) assert.ok(Math.abs(r.reduce((n, x) => n + x, 0) - 100) < 1e-9, "合計 100%");
  for (const i of ITEMS) {
    if (i.rarity === "rare") assert.ok((i.minFloor ?? 1) >= 2, i.id);
    if (i.rarity === "epic") assert.ok((i.minFloor ?? 1) >= 4, i.id);
  }
  RARITY_RATES.forEach((rates, f) => rates.forEach((rate, t) => {
    if (rate > 0) assert.ok(ITEMS.some((i) => (i.rarity ?? "common") === RARITIES[t] && (i.minFloor ?? 1) <= f + 1), `${f + 1}F に ${RARITIES[t]} がない`);
  }));
  for (const slot of ["weapon", "armor", "accessory"]) {
    const gear = ITEMS.filter((i) => i.slot === slot);
    assert.ok(gear.some((i) => i.rarity === "rare" || i.rarity === "epic") && gear.some((i) => !i.rarity || i.rarity === "uncommon"), slot);
  }
});

test("清めの葉: 自分と仲間の毒・眠り・足止めを治す", () => {
  const s = withItems(ROWS, ["clearleaf"]);
  s.player.ail = { sleep: 0, poison: 5, bind: 3 };
  s.allies[0].ail = { sleep: 4, poison: 2, bind: 0 };
  const after = reduce(s, { type: "use", index: 0 });
  assert.deepEqual(after.player.ail, { sleep: 0, poison: 0, bind: 0 });
  assert.deepEqual(after.allies[0].ail, { sleep: 0, poison: 0, bind: 0 });
  assert.equal(after.inventory.length, 0);
  assert.equal(after.turn, 1);
});

test("堅めの香: 決まったターンの間、自分と仲間の防御が倍率どおりに上がる", () => {
  const s = withItems(ROWS, ["hardincense"]);
  const item = itemById("hardincense");
  const after = reduce(s, { type: "use", index: 0 });
  assert.equal(after.player.buff?.def, item.amount);
  assert.equal(after.allies[0].buff?.def, item.amount);
  assert.equal(playerPower(after).def, Math.floor(playerPower(s).def * item.amount));
  let t = after;
  for (let i = 0; i < (item.turns ?? 0); i++) t = reduce(t, { type: "wait" });
  assert.equal(t.player.buff, null, "切れる");
});

test("萎えの霧: 見えている敵の攻撃だけが下がる", () => {
  const rows = ["##############", "#@..m...#....#", "#.......#..h.#", "#.......#....#", "##############"];
  const s = withItems(rows, ["witherfog"], { rooms: [{ x: 1, y: 1, w: 7, h: 3 }, { x: 9, y: 1, w: 4, h: 3 }], level: 9 });
  const after = reduce(s, { type: "use", index: 0 });
  assert.equal(after.monsters[0].buff?.atk, itemById("witherfog").amount);
  assert.ok(monsterPower(after.monsters[0]).atk < monsterPower(s.monsters[0]).atk);
  assert.equal(after.monsters[1].buff, null, "壁の向こう");
});

test("苦よもぎ玉: 見えている敵すべてが毒になり、HP が減っていく", () => {
  const s = withItems(["#########", "#@...m..#", "#....k..#", "#.......#", "#########"], ["bitterball"], { ...ROOM, level: 9 });
  const after = reduce(s, { type: "use", index: 0 });
  for (const m of after.monsters) assert.ok(m.ail.poison > 0);
  assert.ok(after.monsters[0].hp < s.monsters[0].hp);
  assert.ok(after.events.some((e) => e.kind === "effect" && e.effect === "poison"));
});

test("貫き矢: 向きが要り、仲間を飛び越えて直線上の敵すべてに当たる。壁で止まる", () => {
  const s = withItems(["###########", "#@M.m.k#.h#", "#.........#", "#.........#", "###########"], ["piercer"], { ...ROOM, level: 9 });
  assert.equal(reduce(s, { type: "use", index: 0 }), s, "向きが要る");
  const amount = itemById("piercer").amount;
  const after = reduce(s, { type: "use", index: 0, dir: "e" });
  assert.equal(after.monsters[0].hp, s.monsters[0].hp - amount);
  assert.equal(after.monsters[1].hp, s.monsters[1].hp - amount);
  assert.equal(after.monsters[2].hp, s.monsters[2].hp, "壁の向こう");
});

test("はぜ玉: 最初に当たった敵とその周り 1 マスの敵に当たり、離れた敵には当たらない", () => {
  const s = withItems(["###########", "#@...mk..h#", "#....u....#", "#.........#", "###########"], ["burstball"], { ...ROOM, level: 9 });
  const amount = itemById("burstball").amount;
  const after = reduce(s, { type: "use", index: 0, dir: "e" });
  const hp = (/** @type {number} */ id) => after.monsters.find((m) => m.id === id)?.hp;
  const was = (/** @type {number} */ id) => s.monsters.find((m) => m.id === id)?.hp ?? 0;
  for (const m of s.monsters.filter((m) => m.species !== "hibachi")) assert.equal(hp(m.id), was(m.id) - amount, m.species);
  const far = s.monsters.find((m) => m.species === "hibachi");
  assert.equal(hp(far?.id ?? 0), was(far?.id ?? 0), "離れた敵");
  assert.ok(after.events.some((e) => e.kind === "effect" && e.effect === "blast"));
});

test("払い札: 見えている敵を別の床へ飛ばし、中ボスは飛ばさない", () => {
  const rooms = [{ x: 1, y: 1, w: 4, h: 3 }, { x: 7, y: 1, w: 4, h: 3 }];
  const s = withItems(["############", "#@m.k.#....#", "#.....#....#", "#.....#....#", "############"], ["banishcard"], { rooms, level: 9 });
  s.monsters[1].home = { x: 4, y: 1 };
  const after = reduce(s, { type: "use", index: 0 });
  assert.notDeepEqual([after.monsters[0].x, after.monsters[0].y], [2, 1]);
  assert.equal(after.map.tiles[after.monsters[0].y * after.map.width + after.monsters[0].x], 1);
  assert.ok(Math.abs(after.monsters[1].x - 4) <= 1 && Math.abs(after.monsters[1].y - 1) <= 1, "中ボスは持ち場の近く");
});

test("古老の手記で経験値、育ての雫で仲間全員が経験値を得る", () => {
  const s = withItems(ROWS, ["oldnotes", "growdrop"]);
  const read = reduce(s, { type: "use", index: 0 });
  const gain = (/** @type {number} */ lv) => Math.round((expForNext(lv) - expForNext(lv - 1)) * itemById("oldnotes").amount);
  assert.equal(read.player.exp, gain(1));
  const deep = { ...s, player: { ...s.player, level: 10, exp: expForNext(9) }, allies: [{ ...s.allies[0], level: 6, exp: expForNext(5) }] };
  assert.equal(reduce(deep, { type: "use", index: 0 }).player.exp - expForNext(9), gain(10), "Lv が高いほど多く得る");
  assert.equal(reduce(deep, { type: "use", index: 1 }).allies[0].exp - expForNext(5), gain(6));
});

test("澄み鈴: 仲間のスキルがすぐ使えるようになる", () => {
  const s = withItems(ROWS, ["clearbell"]);
  s.allies[0].skills = [{ id: "whirl", cd: 4 }, { id: "soothe", cd: 6 }];
  const after = reduce(s, { type: "use", index: 0 });
  assert.deepEqual(after.allies[0].skills.map((k) => k.cd), [0, 0]);
});

test("足したアイテムと装備の説明に、量・ターン・割合が書いてある", () => {
  for (const id of [...NEW_ITEMS, ...NEW_GEAR]) {
    const item = itemById(id);
    if (["pierce", "bomb"].includes(item.effect)) assert.ok(item.description.includes(String(item.amount)), id);
    if (["exp", "allyExp"].includes(item.effect)) assert.ok(item.description.includes(`${item.amount * 100}%`), id);
    if (item.turns) assert.ok(item.description.includes(String(item.turns)), id);
    for (const v of Object.values(item.bonus ?? {})) assert.ok(item.description.includes(`+${v}`), id);
    if (["drain", "poisonHit", "crit", "armorBreak", "thorns", "evade", "endure"].includes(item.special ?? "")) {
      assert.ok(item.description.includes(`${Math.round(item.amount * 100)}%`), id);
    }
  }
});
