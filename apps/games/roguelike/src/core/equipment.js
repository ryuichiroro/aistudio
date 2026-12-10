// 装備（GD 9.1。中身は P9）。P8 では空の装備欄と、外した装備を持ち物に戻す入口だけ。
import { EQUIP_SLOTS, INVENTORY_MAX } from "../data/rules.js";

/** @typedef {import("./reduce.js").GameState} GameState */
/** @typedef {(typeof EQUIP_SLOTS)[number]} EquipSlot */
/** @typedef {Record<EquipSlot, string | null>} Equipment 枠 → アイテム id（なしは null） */

/**
 * 何も装備していない装備欄。
 * @returns {Equipment}
 */
export function emptyEquipment() {
  const out = /** @type {Equipment} */ ({});
  for (const slot of EQUIP_SLOTS) out[slot] = null;
  return out;
}

/**
 * unit の装備をすべて外して持ち物へ戻す（お別れ・入れ替え・離脱のとき）。いっぱいならプレイヤーの足元に置く。unit と draft を書き換える。
 * @param {GameState} draft
 * @param {{ equipment: Equipment }} unit
 */
export function returnEquipment(draft, unit) {
  for (const slot of EQUIP_SLOTS) {
    const kind = unit.equipment[slot];
    if (!kind) continue;
    unit.equipment[slot] = null;
    if (draft.inventory.length < INVENTORY_MAX) draft.inventory.push(kind);
    else draft.items.push({ kind, x: draft.player.x, y: draft.player.y });
  }
}
