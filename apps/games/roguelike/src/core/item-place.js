// アイテムの種類を選ぶ・階に置く（GD 9・71・108 章）。種類と値は data/items.js、数は data/dungeon.js。
import { ITEMS, ITEM_SWAPS, PLAIN_GEAR_RATE, RARITIES, RARITY_RATES, itemById, itemWeight } from "../data/items.js";
import { FLOORS } from "../data/rules.js";
import { TILE, layoutFor } from "../data/dungeon.js";
import { randomPointInRoom } from "./dungeon.js";
import { tileAt } from "./map.js";

/** @typedef {import("@kit/rng").Rng} Rng */
/** @typedef {import("@kit/grid").Point} Point */
/** @typedef {import("./items.js").FloorItem} FloorItem */

/**
 * アイテムの種類を選ぶ: 階ごとの確率でレア度を決め、その中で重みに従って 1 つ。rng は 2 回進む（余るコモンが出たら、もう 1〜2 回）。
 * @param {Rng} rng
 * @param {number} [floor]
 * @returns {string} アイテム id
 */
export function rollItemKind(rng, floor = 1) {
  const rates = RARITY_RATES[Math.min(RARITY_RATES.length, Math.max(1, floor)) - 1];
  const rarity = RARITIES[rollIndex(rng, rates)];
  const pool = ITEMS.filter((i) => (i.rarity ?? "common") === rarity && i.weight > 0); // 重み 0 はぬしだけが落とす
  return swapSpare(rng, floor, pool[rollIndex(rng, pool.map((i) => itemWeight(i, floor)))].id);
}

/** 余るコモンの代わりに出るもの: 食べ物以外の、レアの使うアイテム */
const SWAP_POOL = ITEMS.filter((i) => i.rarity === "rare" && i.effect !== "equip" && i.effect !== "food" && i.weight > 0);
/** コモンの装備の代わりに出るもの: レアの装備（GD 150 章） */
const SWAP_GEAR = ITEMS.filter((i) => i.rarity === "rare" && i.effect === "equip" && i.weight > 0);
/** コモンの装備か @param {Readonly<import("../data/items.js").ItemKind>} i */
const isPlainGear = (i) => i.effect === "equip" && i.rarity === undefined && i.weight > 0;
const PLAIN_GEAR = ITEMS.filter(isPlainGear);
/** そのコモンの代わりの候補 @param {string} id */
const swapPool = (id) => (itemById(id).effect === "equip" ? SWAP_GEAR : SWAP_POOL);

/** 余るコモンが、その階でそのまま出る割合（ほかは 1） @param {string} id @param {number} floor @returns {number} */
const keepRate = (id, floor) => {
  const rates = ITEM_SWAPS[id];
  return rates ? rates[Math.min(rates.length, Math.max(1, floor)) - 1] : 1;
};

/** 深い階で余るコモンを、ときどきレア（装備は装備、ほかは使うアイテム）に替える（GD 131・150 章） @param {Rng} rng @param {number} floor @param {string} kind @returns {string} */
function swapSpare(rng, floor, kind) {
  const keep = keepRate(kind, floor);
  if (keep >= 1 || rng.chance(keep)) return kind;
  const pool = swapPool(kind);
  return pool[rollIndex(rng, pool.map((i) => itemWeight(i, floor)))].id;
}

/**
 * rollItemKind でそのアイテムが出る確率（0〜1。テストとバランスの報告用）。
 * @param {Readonly<import("../data/items.js").ItemKind>} item
 * @param {number} floor
 * @returns {number}
 */
export function itemOdds(item, floor) {
  if (item.weight <= 0) return 0;
  const rates = RARITY_RATES[Math.min(RARITY_RATES.length, Math.max(1, floor)) - 1];
  const sum = (/** @type {readonly Readonly<import("../data/items.js").ItemKind>[]} */ pool) => pool.reduce((n, i) => n + itemWeight(i, floor), 0);
  const base = (/** @type {Readonly<import("../data/items.js").ItemKind>} */ i) => (rates[RARITIES.indexOf(i.rarity ?? "common")] / 100) * (itemWeight(i, floor) / sum(ITEMS.filter((o) => o.rarity === i.rarity && o.weight > 0)));
  const swapped = [SWAP_POOL, SWAP_GEAR].filter((pool) => pool.includes(item)).reduce((all, pool) => all + (itemWeight(item, floor) / sum(pool)) * ITEMS.filter((i) => i.id in ITEM_SWAPS && swapPool(i.id) === pool).reduce((n, i) => n + base(i) * (1 - keepRate(i.id, floor)), 0), 0);
  return base(item) * keepRate(item.id, floor) + swapped;
}

/**
 * レア以上の装備を 1 つ選ぶ（宝箱の中身。GD 126 章）。レア度の割合は、その階の確率からコモンを除いたもの。rng は 2 回進む。
 * @param {Rng} rng
 * @param {number} floor
 * @param {readonly string[]} [taken] もう選んだもの（重ねて選ばない）
 * @param {"rare" | "legendary"} [least] いちばん低いレア度（これより下は出ない）
 * @returns {string} アイテム id
 */
export function rollGearKind(rng, floor, taken = [], least = "rare") {
  const rates = RARITY_RATES[Math.min(RARITY_RATES.length, Math.max(1, floor)) - 1];
  const from = RARITIES.indexOf(least);
  const rarity = RARITIES[from + rollIndex(rng, rates.slice(from))];
  const pool = ITEMS.filter((i) => i.effect === "equip" && i.rarity === rarity && i.weight > 0 && !taken.includes(i.id));
  return pool[rollIndex(rng, pool.map((i) => itemWeight(i, floor)))].id;
}

/**
 * コモンのアイテムを、重みに従って 1 つ選ぶ（余るコモンは、レアに替わることがある）。
 * @param {Rng} rng
 * @param {number} floor
 * @returns {string} アイテム id
 */
function rollCommon(rng, floor) {
  const pool = ITEMS.filter((i) => i.rarity === undefined && i.weight > 0);
  return swapSpare(rng, floor, pool[rollIndex(rng, pool.map((i) => itemWeight(i, floor)))].id);
}

/**
 * 部屋 r の、taken に重ならない床（階段は除く）から 1 マス。なければ null。
 * @param {Rng} rng
 * @param {import("./dungeon.js").DungeonMap} map
 * @param {import("./dungeon.js").Room} r
 * @param {readonly Point[]} taken
 * @returns {Point | null}
 */
function freeFloorIn(rng, map, r, taken) {
  /** @type {Point[]} */
  const cells = [];
  for (let y = r.y; y < r.y + r.h; y++) for (let x = r.x; x < r.x + r.w; x++) {
    if (tileAt(map, { x, y }) === TILE.floor && !taken.some((t) => t.x === x && t.y === y)) cells.push({ x, y });
  }
  return cells.length > 0 ? rng.pick(cells) : null;
}

/**
 * 重みの並びから 1 つ選んだ番号。rng は 1 回進む。
 * @param {Rng} rng
 * @param {readonly number[]} weights
 * @returns {number}
 */
function rollIndex(rng, weights) {
  let r = rng.float() * weights.reduce((sum, w) => sum + w, 0);
  const index = weights.findIndex((w) => (r -= w) < 0);
  return index >= 0 ? index : weights.length - 1;
}

/**
 * 1 階分のアイテムを置く。行き止まりの奥（map.nooks）と、どの部屋にも 1 つずつ（GD 108 章）。階段・avoid・ほかのアイテムとは重ねない。
 * 階ごとの表の数まではふつうの確率で選び、それを超えた分の部屋のアイテムはコモンだけにする。表の数に足りなければ、部屋の床に足す。
 * 最後に、置いたコモンの装備が PLAIN_GEAR_RATE 倍になるよう、コモンの装備を足す（ほかのアイテムは減らさない。GD 152 章）。
 * @param {Rng} rng
 * @param {import("./dungeon.js").DungeonMap} map
 * @param {Point} avoid プレイヤーの位置
 * @param {number} [floor] 階（出るアイテムを決める）
 * @returns {FloorItem[]}
 */
export function placeItems(rng, map, avoid, floor = 1) {
  /** @type {FloorItem[]} */
  const items = [];
  const layout = layoutFor(floor);
  const count = rng.int(layout.itemsMin, layout.itemsMax);
  for (const p of (map.nooks ?? []).slice(0, count)) items.push({ kind: rollItemKind(rng, floor), x: p.x, y: p.y });
  for (const r of rng.shuffle(map.rooms)) {
    const p = freeFloorIn(rng, map, r, [avoid, ...items]);
    if (p) items.push({ kind: items.length < count ? rollItemKind(rng, floor) : rollCommon(rng, floor), x: p.x, y: p.y });
  }
  /** 空いた床を探して 1 つ置く @param {() => string} roll */
  const scatter = (roll) => {
    for (let i = 0; i < FLOORS.itemPlaceAttempts; i++) {
      const p = randomPointInRoom(rng, rng.pick(map.rooms));
      const taken = (p.x === avoid.x && p.y === avoid.y) || tileAt(map, p) !== TILE.floor || items.some((it) => it.x === p.x && it.y === p.y);
      if (taken) continue;
      items.push({ kind: roll(), x: p.x, y: p.y });
      return;
    }
  };
  for (let n = items.length; n < count; n++) scatter(() => rollItemKind(rng, floor));
  const extra = items.filter((it) => isPlainGear(itemById(it.kind))).length * (PLAIN_GEAR_RATE - 1);
  for (let n = 0; n < extra; n++) scatter(() => PLAIN_GEAR[rollIndex(rng, PLAIN_GEAR.map((i) => itemWeight(i, floor)))].id);
  return items;
}
