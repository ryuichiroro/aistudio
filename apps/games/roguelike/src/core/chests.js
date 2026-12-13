// 宝箱（GD 108 章）: たまに階に 1 つ置かれ、主人公が乗ると開いて、周りにレア以上の装備が散らばる（GD 126 章）。
import { TILE } from "../data/dungeon.js";
import { itemById } from "../data/items.js";
import { MESSAGES } from "../data/messages.js";
import { CHEST } from "../data/rules.js";
import { nearestFree } from "./graves.js";
import { rollGearKind } from "./item-place.js";
import { pushEvent, pushLog } from "./log.js";
import { tileAt } from "./map.js";

/** @typedef {import("./reduce.js").GameState} GameState */
/** @typedef {import("./dungeon.js").DungeonMap} DungeonMap */
/** @typedef {import("./dungeon.js").Room} Room */
/** @typedef {import("@kit/rng").Rng} Rng */
/** @typedef {import("@kit/grid").Point} Point */

/**
 * CHEST.chance の確率で、skip 以外の部屋の空いた床に宝箱を 1 つ置く（置かなければ空の配列）。
 * @param {Rng} rng
 * @param {DungeonMap} map
 * @param {readonly (Room | null)[]} skip 置かない部屋（始まりの部屋と、大物のいる部屋）
 * @param {readonly Point[]} taken 重ねないマス
 * @returns {Point[]}
 */
export function placeChests(rng, map, skip, taken) {
  if (!rng.chance(CHEST.chance)) return [];
  const rooms = map.rooms.filter((r) => !skip.some((s) => s && s.x === r.x && s.y === r.y));
  if (rooms.length === 0) return [];
  const r = rng.pick(rooms);
  /** @type {Point[]} */
  const cells = [];
  for (let y = r.y; y < r.y + r.h; y++) for (let x = r.x; x < r.x + r.w; x++) {
    if (tileAt(map, { x, y }) === TILE.floor && !taken.some((t) => t.x === x && t.y === y)) cells.push({ x, y });
  }
  return cells.length > 0 ? [rng.pick(cells)] : [];
}

/**
 * 主人公が乗った宝箱を開ける: レア以上のちがう装備が CHEST.items 個、近くの空いた床に散らばる。1 つは必ずレジェンダリー以上（GD 149 章）。宝箱は消える。draft を書き換える。
 * @param {GameState} draft
 * @param {Rng} rng
 */
export function openChest(draft, rng) {
  const at = draft.chests?.find((c) => c.x === draft.player.x && c.y === draft.player.y);
  if (!at) return;
  draft.chests = draft.chests?.filter((c) => c !== at);
  /** @type {string[]} */
  const kinds = [];
  for (let n = 0; n < CHEST.items; n++) {
    const p = nearestFree(draft, at);
    if (!p) break;
    const onlyRare = n === CHEST.items - 1 && kinds.every((k) => itemById(k).rarity === "rare"); // 最後の 1 つで埋め合わせる
    const kind = rollGearKind(rng, draft.floor, kinds, onlyRare ? "legendary" : "rare");
    draft.items.push({ kind, x: p.x, y: p.y });
    kinds.push(kind);
  }
  pushLog(draft, MESSAGES.chestOpen(kinds.map((k) => itemById(k).name)));
  pushEvent(draft, { kind: "chest", at: { x: at.x, y: at.y } });
}
