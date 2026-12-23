// 装備（GD 9.1）: 装備する・外す・付け替え、お別れ・入れ替え・離脱のときに持ち物へ戻す。draft を書き換える。
import { heroName } from "./hero-name.js";
import { EQUIP_SLOTS, INVENTORY_MAX, ALLY } from "../data/rules.js";
import { itemById } from "../data/items.js";
import { MESSAGES } from "../data/messages.js";
import { tileAt } from "./map.js";
import { TILE } from "../data/dungeon.js";
import { addItem, setSlot, takeOne } from "./bag.js";
import { pushLog } from "./log.js";
import { unitName } from "./unit-name.js";
import { allyPower, playerPower } from "./effective.js";

/** @typedef {import("./reduce.js").GameState} GameState */
/** @typedef {import("@kit/grid").Point} Point */
/** @typedef {(typeof EQUIP_SLOTS)[number]} EquipSlot */
/** @typedef {Record<EquipSlot, string | null>} Equipment 枠 → アイテム id（なしは null） */
/** @typedef {"player" | number} Wearer 着ける者（プレイヤーか仲間の id） */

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
 * 着ける者（いなければ null）。
 * @param {GameState} state
 * @param {Wearer} who
 * @returns {{ equipment: Equipment } | null}
 */
export function wearerOf(state, who) {
  if (who === "player") return state.player;
  return state.allies.find((a) => a.id === who) ?? null;
}

/**
 * 表示名（ログ用）。
 * @param {GameState} state
 * @param {Wearer} who
 * @returns {string}
 */
export function wearerName(state, who) {
  const ally = who === "player" ? null : state.allies.find((a) => a.id === who);
  return ally ? unitName(state, ally) : heroName(state);
}

/**
 * 持ち物の index 番目の装備品を who に着けられるか。
 * @param {GameState} state
 * @param {number} index
 * @param {Wearer} who
 * @returns {boolean}
 */
export function canEquip(state, index, who) {
  const kind = state.inventory[index];
  return kind !== undefined && wearable(state, kind, who);
}

/**
 * who が装備品 kind を着けられるか（canEquip と handOverBlock の条件）。
 * @param {GameState} state @param {string} kind @param {Wearer} who @param {(kind: string) => boolean} [canWear] 仲間が着けられるか
 * @returns {boolean}
 */
function wearable(state, kind, who, canWear = allyCanWear) {
  return itemById(kind).effect === "equip" && wearerOf(state, who) !== null && (who === "player" || canWear(kind));
}

/**
 * 仲間が着けられる装備か（主人公専用 heroOnly でない）。
 * @param {string} kind
 * @returns {boolean}
 */
export function allyCanWear(kind) {
  return itemById(kind).heroOnly !== true;
}

/**
 * 入れ替えでお別れする from の装備を、新しく仲間になる to に着せる（GD 156 章）。to が着けられない装備（canWear が false か、同じ枠が埋まっている）だけ、
 * returnEquipment と同じく持ち物へ戻す（いっぱいなら足元か近くの床）。from の装備欄は空になる。
 * @param {GameState} draft
 * @param {{ equipment: Equipment }} from
 * @param {{ equipment: Equipment }} to
 * @param {(kind: string) => boolean} [canWear] 着けられるか（省けば allyCanWear）
 */
export function inheritEquipment(draft, from, to, canWear = allyCanWear) {
  for (const slot of EQUIP_SLOTS) {
    const kind = from.equipment[slot];
    if (!kind || to.equipment[slot] || !canWear(kind)) continue;
    to.equipment[slot] = kind;
    from.equipment[slot] = null;
  }
  returnEquipment(draft, from);
}

/**
 * 持ち物の index 番目を who に着ける（canEquip のときだけ呼ぶ）。同じ枠に装備があれば、外した品が持ち物の同じ位置に入る（付け替え）。
 * @param {GameState} draft
 * @param {number} index
 * @param {Wearer} who
 */
export function equip(draft, index, who) {
  const unit = /** @type {{ equipment: Equipment }} */ (wearerOf(draft, who));
  const kind = draft.inventory[index];
  const item = itemById(kind);
  const slot = /** @type {EquipSlot} */ (item.slot);
  const old = unit.equipment[slot];
  unit.equipment[slot] = kind;
  if (old) setSlot(draft, index, old);
  else takeOne(draft, index);
  pushLog(draft, MESSAGES.equipped(wearerName(draft, who), item.name));
  clampHp(draft, who);
}

/**
 * who の slot の装備を外して持ち物の最後に入れる。持ち物がいっぱいなら外さずにログだけ出して false。
 * @param {GameState} draft
 * @param {Wearer} who
 * @param {EquipSlot} slot
 * @returns {boolean} 外せたか
 */
export function unequip(draft, who, slot) {
  const unit = /** @type {{ equipment: Equipment }} */ (wearerOf(draft, who));
  const kind = /** @type {string} */ (unit.equipment[slot]);
  const name = itemById(kind).name;
  if (draft.inventory.length >= INVENTORY_MAX) { pushLog(draft, MESSAGES.unequipFull(name)); return false; }
  unit.equipment[slot] = null;
  addItem(draft, kind);
  pushLog(draft, MESSAGES.unequipped(wearerName(draft, who), name));
  clampHp(draft, who);
  return true;
}

/**
 * from が slot に着けている装備を to に渡せない理由（渡せるなら null。GD 244 章）。
 * @param {GameState} state
 * @param {Wearer} from
 * @param {EquipSlot} slot
 * @param {Wearer} to
 * @param {(kind: string) => boolean} [canWear] 仲間が着けられるか（省けば allyCanWear）
 * @returns {"none" | "item" | "back" | null} none は渡す物か相手がない、item は相手が着けられない、back は入れ替わりに戻る装備を from が着けられない
 */
export function handOverBlock(state, from, slot, to, canWear = allyCanWear) {
  const kind = wearerOf(state, from)?.equipment[slot];
  const other = wearerOf(state, to);
  if (!kind || !other || from === to) return "none";
  if (!wearable(state, kind, to, canWear)) return "item";
  const back = other.equipment[slot];
  return back && !wearable(state, back, from, canWear) ? "back" : null;
}

/**
 * from の slot の装備を to に渡す（handOverBlock が null のときだけ呼ぶ）。to が同じ枠に着けていた装備は from に付く。持ち物の欄は使わない。
 * @param {GameState} draft
 * @param {Wearer} from
 * @param {EquipSlot} slot
 * @param {Wearer} to
 */
export function handOver(draft, from, slot, to) {
  const giver = /** @type {{ equipment: Equipment }} */ (wearerOf(draft, from));
  const taker = /** @type {{ equipment: Equipment }} */ (wearerOf(draft, to));
  const kind = /** @type {string} */ (giver.equipment[slot]);
  const back = taker.equipment[slot];
  taker.equipment[slot] = kind;
  giver.equipment[slot] = back;
  pushLog(draft, MESSAGES.handedOver(wearerName(draft, from), wearerName(draft, to), itemById(kind).name, back && itemById(back).name));
  clampHp(draft, from);
  clampHp(draft, to);
}

/**
 * 外して最大 HP が下がったとき、HP を最大までに収める。
 * @param {GameState} draft
 * @param {Wearer} who
 */
export function clampHp(draft, who) {
  const ally = who === "player" ? null : draft.allies.find((a) => a.id === who);
  const unit = ally ?? draft.player;
  const max = ally ? allyPower(ally).hp : playerPower(draft).hp;
  unit.hp = Math.min(unit.hp, max);
}

/**
 * unit の装備をすべて外して持ち物へ戻す（お別れ・入れ替え・離脱のとき）。いっぱいならプレイヤーの足元、埋まっていれば近くの空いた床に置く。
 * @param {GameState} draft
 * @param {{ equipment: Equipment }} unit
 */
export function returnEquipment(draft, unit) {
  for (const slot of EQUIP_SLOTS) {
    const kind = unit.equipment[slot];
    if (!kind) continue;
    unit.equipment[slot] = null;
    if (draft.inventory.length < INVENTORY_MAX) { addItem(draft, kind); continue; }
    const at = dropCellNear(draft, draft.player);
    if (at) {
      draft.items.push({ kind, x: at.x, y: at.y });
      pushLog(draft, MESSAGES.droppedNear(itemById(kind).name));
    }
  }
}

/**
 * origin から近い順（チェビシェフ距離、同じ距離は上の行・左から）に、床（階段は除く）でアイテムが置かれていないマス。半径 ALLY.placeRadius × 2 までになければ null。
 * @param {GameState} state
 * @param {Point} origin
 * @returns {Point | null}
 */
export function dropCellNear(state, origin) {
  for (let r = 0; r <= ALLY.placeRadius * 2; r++) {
    for (let dy = -r; dy <= r; dy++) {
      for (let dx = -r; dx <= r; dx++) {
        if (Math.max(Math.abs(dx), Math.abs(dy)) !== r) continue;
        const p = { x: origin.x + dx, y: origin.y + dy };
        if (tileAt(state.map, p) === TILE.floor && !state.items.some((it) => it.x === p.x && it.y === p.y)) return p;
      }
    }
  }
  return null;
}
