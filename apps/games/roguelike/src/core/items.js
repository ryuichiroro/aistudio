// アイテム（GD 9 章）: 配置・拾う・使う。効果の種類ごとの処理はここ、種類と値は data/items.js。
import { inBounds, toIndex } from "@kit/grid";
import { ITEMS, itemById } from "../data/items.js";
import { FLOORS, INVENTORY_MAX, SATIETY } from "../data/rules.js";
import { MESSAGES } from "../data/messages.js";
import { TILE } from "../data/dungeon.js";
import { randomPointInRoom } from "./dungeon.js";
import { isWalkable, tileAt } from "./map.js";
import { playerStats } from "./stats.js";
import { pushEvent, pushLog } from "./log.js";

/** @typedef {import("./reduce.js").GameState} GameState */
/** @typedef {import("@kit/rng").Rng} Rng */
/** @typedef {import("@kit/grid").Point} Point */
/** @typedef {{ kind: string, x: number, y: number }} FloorItem 床に落ちているアイテム（kind はアイテム id） */

/**
 * 出現の重みでアイテムの種類を選ぶ。rng は 1 回進む。
 * @param {Rng} rng
 * @returns {string} アイテム id
 */
export function rollItemKind(rng) {
  const total = ITEMS.reduce((sum, i) => sum + i.weight, 0);
  let r = rng.float() * total;
  for (const item of ITEMS) {
    r -= item.weight;
    if (r < 0) return item.id;
  }
  return ITEMS[ITEMS.length - 1].id;
}

/**
 * 1 階分のアイテムを部屋の床に置く（3〜5 個、階段・avoid・ほかのアイテムとは重ねない）。
 * @param {Rng} rng
 * @param {import("./dungeon.js").DungeonMap} map
 * @param {Point} avoid プレイヤーの位置
 * @returns {FloorItem[]}
 */
export function placeItems(rng, map, avoid) {
  /** @type {FloorItem[]} */
  const items = [];
  const count = rng.int(FLOORS.itemsMin, FLOORS.itemsMax);
  for (let n = 0; n < count; n++) {
    for (let i = 0; i < FLOORS.itemPlaceAttempts; i++) {
      const p = randomPointInRoom(rng, rng.pick(map.rooms));
      const taken = (p.x === avoid.x && p.y === avoid.y) || tileAt(map, p) !== TILE.floor || items.some((it) => it.x === p.x && it.y === p.y);
      if (taken) continue;
      items.push({ kind: rollItemKind(rng), x: p.x, y: p.y });
      break;
    }
  }
  return items;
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
 * 持ち物の index 番目を使って効果を出し、持ち物から取り除く。
 * @param {GameState} draft
 * @param {number} index
 */
export function useItem(draft, index) {
  const [kind] = draft.inventory.splice(index, 1);
  const item = itemById(kind);
  const p = draft.player;
  switch (item.effect) {
    case "heal": {
      const before = p.hp;
      p.hp = Math.min(playerStats(p.level).hp, p.hp + item.amount);
      pushLog(draft, MESSAGES.healed(item.name, p.hp - before));
      pushEvent(draft, { kind: "heal", unit: "player", amount: p.hp - before });
      break;
    }
    case "food": {
      const before = p.satiety;
      p.satiety = Math.min(SATIETY.max, p.satiety + item.amount);
      pushLog(draft, MESSAGES.fed(item.name, p.satiety - before));
      break;
    }
    case "recruit":
      draft.recruitBonus = Math.max(draft.recruitBonus, item.amount);
      pushLog(draft, MESSAGES.recruitUp(item.name));
      break;
    case "reveal":
      draft.seen = revealAll(draft.map, draft.seen);
      pushLog(draft, MESSAGES.revealed(item.name));
      break;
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
