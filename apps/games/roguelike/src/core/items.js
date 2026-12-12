// アイテム（GD 9 章）: 配置・拾う・使う。効果の種類ごとの処理はここ、種類と値は data/items.js。
import { addBoost } from "./buffs.js";
import { inBounds, isDir, toIndex } from "@kit/grid";
import { ITEMS, RARITIES, RARITY_RATES, isAimed, isGiven, itemById } from "../data/items.js";
import { FLOORS, INVENTORY_MAX, SATIETY } from "../data/rules.js";
import { MESSAGES } from "../data/messages.js";
import { TILE, layoutFor } from "../data/dungeon.js";
import { centerOf } from "./body.js";
import { randomPointInRoom } from "./dungeon.js";
import { isWalkable, tileAt } from "./map.js";
import { pushEvent, pushLog } from "./log.js";
import { allyPower, partySpecial, playerPower, unitPower } from "./effective.js";
import { wearerOf } from "./equipment.js";
import { monsterName } from "./monster.js";
import { applyExtraEffect, itemDamage, randomFreeFloor, throwItem, turnsOn, visibleFoes } from "./item-effects.js";

/** @typedef {import("./reduce.js").GameState} GameState */
/** @typedef {import("@kit/rng").Rng} Rng */
/** @typedef {import("@kit/grid").Point} Point */
/** @typedef {import("@kit/grid").Dir} Dir */
/** @typedef {{ kind: string, x: number, y: number }} FloorItem 床に落ちているアイテム（kind はアイテム id） */

/**
 * アイテムの種類を選ぶ: 階ごとの確率でレア度を決め、その中で重みに従って 1 つ。rng は 2 回進む。
 * @param {Rng} rng
 * @param {number} [floor]
 * @returns {string} アイテム id
 */
export function rollItemKind(rng, floor = 1) {
  const rates = RARITY_RATES[Math.min(RARITY_RATES.length, Math.max(1, floor)) - 1];
  const rarity = RARITIES[rollIndex(rng, rates)];
  const pool = ITEMS.filter((i) => (i.rarity ?? "common") === rarity && i.weight > 0); // 重み 0 はぬしだけが落とす
  return pool[rollIndex(rng, pool.map((i) => i.weight))].id;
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
 * 1 階分のアイテムを置く。行き止まりの奥（map.nooks）に 1 つずつ置き、残りは部屋の床に（数は階ごとの表、階段・avoid・ほかのアイテムとは重ねない）。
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
  for (let n = items.length; n < count; n++) {
    for (let i = 0; i < FLOORS.itemPlaceAttempts; i++) {
      const p = randomPointInRoom(rng, rng.pick(map.rooms));
      const taken = (p.x === avoid.x && p.y === avoid.y) || tileAt(map, p) !== TILE.floor || items.some((it) => it.x === p.x && it.y === p.y);
      if (taken) continue;
      items.push({ kind: rollItemKind(rng, floor), x: p.x, y: p.y });
      break;
    }
  }
  return items;
}

/**
 * 足元にアイテムがあれば、拾わずにログで知らせる（自動で拾う設定が OFF のとき。GD 26.1）。
 * @param {GameState} draft
 */
export function noticeFoot(draft) {
  const kind = itemAt(draft, draft.player);
  if (kind) pushLog(draft, draft.inventory.length >= INVENTORY_MAX ? MESSAGES.bagFull(itemById(kind).name) : MESSAGES.footNotice(itemById(kind).name));
}

/**
 * 足元のアイテムを拾う（持ち物がいっぱいなら拾わずにログだけ出す）。
 * @param {GameState} draft
 */
export function pickUp(draft) {
  const index = draft.items.findIndex((it) => it.x === draft.player.x && it.y === draft.player.y);
  if (index < 0) return;
  const kind = draft.items[index].kind;
  const name = itemById(kind).name;
  if (draft.inventory.length >= INVENTORY_MAX) { pushLog(draft, MESSAGES.bagFull(name)); return; }
  draft.items.splice(index, 1);
  draft.inventory.push(kind);
  pushLog(draft, MESSAGES.pickUp(name));
}

/**
 * 足元にアイテムがあり、持ち物に空きがあるか（拾う行動ができるか）。
 * @param {GameState} state
 * @returns {boolean}
 */
export function canPickUp(state) {
  return state.inventory.length < INVENTORY_MAX && itemAt(state, state.player) !== null;
}

/**
 * 持ち物の index 番目を足元に置けるか（足元にアイテムも階段もない）。
 * @param {GameState} state
 * @param {number} index
 * @returns {boolean}
 */
export function canDrop(state, index) {
  return state.inventory[index] !== undefined && itemAt(state, state.player) === null && tileAt(state.map, state.player) !== TILE.stairs;
}

/**
 * 持ち物の index 番目を足元に置く（canDrop が true のときだけ呼ぶ）。
 * @param {GameState} draft
 * @param {number} index
 */
export function dropItem(draft, index) {
  const [kind] = draft.inventory.splice(index, 1);
  draft.items.push({ kind, x: draft.player.x, y: draft.player.y });
  pushLog(draft, MESSAGES.dropItem(itemById(kind).name));
}

/**
 * p にあるアイテムの種類。なければ null。
 * @param {GameState} state
 * @param {import("@kit/grid").Point} p
 * @returns {string | null}
 */
export function itemAt(state, p) {
  return state.items.find((it) => it.x === p.x && it.y === p.y)?.kind ?? null;
}

/**
 * 持ち物の index 番目を使えるか。装備品は使えない（equip で着ける）。投げるもの（isAimed）は向き dir が要る。相手を選べるもの（isGiven）の target はいる者だけ（省けば主人公）。
 * @param {GameState} state
 * @param {number} index
 * @param {Dir | undefined} dir
 * @param {"player" | number} [target]
 * @returns {boolean}
 */
export function canUse(state, index, dir, target = "player") {
  const kind = state.inventory[index];
  if (kind === undefined) return false;
  const effect = itemById(kind).effect;
  if (effect === "equip") return false;
  if (isGiven(itemById(kind)) && !wearerOf(state, target)) return false;
  return !isAimed(itemById(kind)) || isDir(dir);
}

/**
 * 持ち物の index 番目を使って効果を出し、持ち物から取り除く（canUse のときだけ呼ぶ）。
 * @param {GameState} draft
 * @param {Rng} rng
 * @param {number} index
 * @param {Dir} [dir] 投げる向き
 * @param {"player" | number} [target] 使う相手（isGiven のものだけ。仲間なら id）
 */
export function useItem(draft, rng, index, dir, target = "player") {
  const [kind] = draft.inventory.splice(index, 1);
  const item = itemById(kind);
  const p = draft.player;
  const maxHp = playerPower(draft).hp;
  const dose = Math.floor(item.amount * Math.max(1, partySpecial(draft, "potionUp"))); // 薬師の指輪で増えた回復量（GD 70 章）
  switch (item.effect) {
    case "heal":
    case "healFull": {
      const ally = draft.allies.find((a) => a.id === target);
      const unit = ally ?? p;
      const before = unit.hp;
      const max = unitPower(draft, unit).hp;
      unit.hp = item.effect === "heal" ? Math.min(max, before + dose) : max;
      const amount = unit.hp - before;
      if (ally) pushLog(draft, MESSAGES.healedAlly(item.name, monsterName(ally), amount));
      else pushLog(draft, item.effect === "heal" ? MESSAGES.healed(item.name, amount) : MESSAGES.healedFull(item.name));
      pushEvent(draft, { kind: "heal", unit: target, amount });
      break;
    }
    case "healParty": {
      const before = p.hp;
      p.hp = Math.min(maxHp, p.hp + dose);
      pushEvent(draft, { kind: "heal", unit: "player", amount: p.hp - before });
      for (const a of draft.allies) {
        const was = a.hp;
        a.hp = Math.min(allyPower(a).hp, a.hp + dose);
        pushEvent(draft, { kind: "heal", unit: a.id, amount: a.hp - was });
      }
      pushLog(draft, MESSAGES.healedParty(item.name, dose));
      break;
    }
    case "food": {
      const before = p.satiety;
      p.satiety = Math.min(SATIETY.max, p.satiety + item.amount);
      pushLog(draft, MESSAGES.fed(item.name, p.satiety - before));
      break;
    }
    case "throw":
      throwItem(draft, rng, item, /** @type {Dir} */ (dir));
      break;
    case "blast": {
      const foes = visibleFoes(draft);
      pushLog(draft, foes.length > 0 ? MESSAGES.blasted(item.name) : MESSAGES.nothingSeen(item.name));
      if (foes.length > 0) pushEvent(draft, { kind: "effect", at: { x: p.x, y: p.y }, effect: "blast" });
      for (const m of foes) itemDamage(draft, rng, m, item.amount);
      break;
    }
    case "sleep": {
      const foes = visibleFoes(draft);
      for (const m of foes) {
        m.sleep = Math.max(m.sleep, turnsOn(item, m));
        pushEvent(draft, { kind: "effect", at: centerOf(m), effect: "sleep" });
      }
      pushLog(draft, foes.length > 0 ? MESSAGES.slept(item.name, foes.length) : MESSAGES.nothingSeen(item.name));
      break;
    }
    case "boost": {
      const turns = item.turns ?? 0;
      draft.boost = addBoost(draft.boost, { turns, rate: item.amount });
      for (const u of [p, ...draft.allies]) pushEvent(draft, { kind: "effect", at: { x: u.x, y: u.y }, effect: "boost" });
      pushLog(draft, MESSAGES.boosted(item.name, turns));
      break;
    }
    case "warp": {
      const to = randomFreeFloor(draft, rng);
      pushLog(draft, MESSAGES.leapt(item.name));
      if (!to) break;
      pushEvent(draft, { kind: "effect", at: { x: p.x, y: p.y }, effect: "warp" });
      p.x = to.x;
      p.y = to.y;
      pushEvent(draft, { kind: "effect", at: { x: p.x, y: p.y }, effect: "warp" });
      pickUp(draft);
      break;
    }
    case "lure": // ぬしの出現率（GD 32 章）
      draft.nushiLure = Math.max(draft.nushiLure ?? 1, item.amount);
      pushLog(draft, MESSAGES.nushiLure(item.name));
      break;
    case "recruit":
      draft.recruitBonus = Math.max(draft.recruitBonus, item.amount);
      pushLog(draft, MESSAGES.recruitUp(item.name));
      break;
    case "reveal":
      draft.seen = revealAll(draft.map, draft.seen);
      pushLog(draft, MESSAGES.revealed(item.name));
      break;
    default:
      applyExtraEffect(draft, rng, item, dir, target);
  }
}

/**
 * 通れるマスと、それに隣り合う壁をすべて既知にした新しい配列。
 * @param {import("./dungeon.js").DungeonMap} map
 * @param {readonly number[]} seen
 * @returns {number[]}
 */
export function revealAll(map, seen) {
  const next = seen.slice();
  for (let y = 0; y < map.height; y++) {
    for (let x = 0; x < map.width; x++) {
      if (!isWalkable(map, { x, y })) continue;
      for (let dy = -1; dy <= 1; dy++) {
        for (let dx = -1; dx <= 1; dx++) {
          const q = { x: x + dx, y: y + dy };
          if (inBounds(q, map.width, map.height)) next[toIndex(q, map.width)] = 1;
        }
      }
    }
  }
  return next;
}
