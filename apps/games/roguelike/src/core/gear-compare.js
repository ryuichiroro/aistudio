// 装備の比較（GD 62 章）: 付け替えたときの能力値の変わり方。state を変えない。
import { STAT_KEYS } from "../data/rules.js";
import { itemById } from "../data/items.js";
import { allyPower, playerPower } from "./effective.js";

/** @typedef {import("./reduce.js").GameState} GameState */
/** @typedef {import("./equipment.js").EquipSlot} EquipSlot */
/** worn は同じ枠に今着けている品の id（なければ null）、changes は変わる能力だけ @typedef {{ worn: string | null, changes: { key: (typeof STAT_KEYS)[number], before: number, after: number }[] }} GearCompare */

/**
 * who が装備品 kind を着けたら、能力値（装備・パッシブ・一時的な能力アップ込み）がどう変わるか。who がいないか、装備品でなければ null。
 * @param {GameState} state
 * @param {string} kind
 * @param {import("./equipment.js").Wearer} who
 * @returns {GearCompare | null}
 */
export function compareGear(state, kind, who) {
  const slot = /** @type {EquipSlot | undefined} */ (itemById(kind).slot);
  const ally = who === "player" ? null : state.allies.find((a) => a.id === who);
  if (!slot || ally === undefined) return null;
  const unit = ally ?? state.player;
  const equipment = { ...unit.equipment, [slot]: kind };
  const before = ally ? allyPower(ally) : playerPower(state);
  const after = ally ? allyPower({ ...ally, equipment }) : playerPower({ ...state, player: { ...state.player, equipment } });
  return { worn: unit.equipment[slot], changes: STAT_KEYS.filter((k) => before[k] !== after[k]).map((key) => ({ key, before: before[key], after: after[key] })) };
}
