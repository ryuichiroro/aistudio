// アイテムの追加出現（GD 72 章）: 冒険の途中で、見えていない部屋の床にアイテムが 1 つ増える。
import { toIndex } from "@kit/grid";
import { TILE, layoutFor } from "../data/dungeon.js";
import { MESSAGES } from "../data/messages.js";
import { FLOORS, RESTOCK } from "../data/rules.js";
import { randomPointInRoom } from "./dungeon.js";
import { rollItemKind } from "./item-place.js";
import { itemAt } from "./items.js";
import { pushLog } from "./log.js";
import { tileAt } from "./map.js";
import { partyView, roomAt } from "./vision.js";

/** @typedef {import("./reduce.js").GameState} GameState */
/** @typedef {import("@kit/rng").Rng} Rng */
/** @typedef {import("./dungeon.js").Room} Room */

/**
 * RESTOCK.interval ターンごとに、chance の確率でアイテムを 1 つ足す（種類は床に最初から落ちているものと同じ確率）。
 * 中ボス・大ボスの部屋と、自分や仲間から見えているマスには出さない。draft を書き換える。
 * @param {GameState} draft
 * @param {Rng} rng
 */
export function restockItems(draft, rng) {
  if (draft.turn % RESTOCK.interval !== 0 || draft.items.length >= layoutFor(draft.floor).itemsMax || !rng.chance(RESTOCK.chance)) return;
  const closed = [draft.bossRoom, ...draft.monsters.map((m) => m.home && roomAt(draft.map, m.home))].flatMap((r) => (r ? [r] : []));
  const rooms = draft.map.rooms.filter((r) => !closed.some((c) => overlaps(r, c)));
  if (rooms.length === 0) return;
  const visible = new Set(partyView(draft));
  for (let i = 0; i < FLOORS.itemPlaceAttempts; i++) {
    const p = randomPointInRoom(rng, rng.pick(rooms));
    if (tileAt(draft.map, p) !== TILE.floor || visible.has(toIndex(p, draft.map.width)) || itemAt(draft, p) !== null) continue;
    draft.items.push({ kind: rollItemKind(rng, draft.floor), x: p.x, y: p.y });
    pushLog(draft, MESSAGES.restock);
    return;
  }
}

/** @param {Room} a @param {Room} b @returns {boolean} 部屋が重なっているか */
function overlaps(a, b) {
  return a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;
}
