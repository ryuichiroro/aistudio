// 仲間の墓（GD 43 章）: 倒れた場所に墓を立て、着けていた装備を墓のまわりに落とす。draft を書き換える。
import { DIRECTIONS, step } from "@kit/grid";
import { EQUIP_SLOTS } from "../data/rules.js";
import { TILE } from "../data/dungeon.js";
import { MESSAGES } from "../data/messages.js";
import { itemById } from "../data/items.js";
import { causeText } from "./ally-danger.js";
import { returnEquipment } from "./equipment.js";
import { canMove, tileAt } from "./map.js";
import { monsterName } from "./monster.js";
import { unitName } from "./unit-name.js";
import { pushEvent, pushLog } from "./log.js";

/** @typedef {import("./reduce.js").GameState} GameState */
/** @typedef {import("@kit/grid").Point} Point */
/** @typedef {{ x: number, y: number, id: number, name: string }} Grave 墓。id と name は倒れた仲間のもの */

/**
 * 倒れた仲間の墓を立て、装備を 1 つずつ墓に一番近い空いたマスに落とす。階段の上やほかの墓と重なるときは、墓も近くのマスに立てる。
 * 落とせるマスがない装備は持ち物へ戻す。
 * @param {GameState} draft
 * @param {import("./monster.js").Ally} ally 仲間の一覧から外したあとの個体（装備は外れる）
 * @param {import("./ally-danger.js").DownCause} [cause] 倒れた原因（ログに出す）
 */
export function buryAlly(draft, ally, cause) {
  const fell = { x: ally.x, y: ally.y };
  const name = monsterName(ally);
  const by = draft.monsters.find((m) => m.id === cause?.by);
  const known = cause && by ? { ...cause, name: unitName({ ...draft, allies: [...draft.allies, ally] }, by) } : cause; // 倒れた仲間と同じ名前の敵なら「敵の」を付ける
  pushLog(draft, MESSAGES.allyDown(unitName(draft, ally), known ? causeText(known) : null));
  pushEvent(draft, { kind: "allyDown", at: fell, id: ally.id, ...(cause ? { cause } : {}) });
  const clear = tileAt(draft.map, fell) === TILE.floor && !graveAt(draft, fell);
  const at = clear ? fell : (nearestFree(draft, fell) ?? fell);
  draft.graves = [...(draft.graves ?? []), { x: at.x, y: at.y, id: ally.id, name }];
  for (const slot of EQUIP_SLOTS) {
    const kind = ally.equipment[slot];
    const cell = kind ? nearestFree(draft, at) : null;
    if (!kind || !cell) continue;
    ally.equipment[slot] = null;
    draft.items.push({ kind, x: cell.x, y: cell.y });
    pushLog(draft, MESSAGES.graveDrop(itemById(kind).name));
  }
  returnEquipment(draft, ally);
}

/**
 * p にある墓。なければ undefined。
 * @param {GameState} state
 * @param {Point} p
 * @returns {Grave | undefined}
 */
export function graveAt(state, p) {
  return state.graves?.find((g) => g.x === p.x && g.y === p.y);
}

/**
 * origin から歩いて一番近い、何も置かれていない床（origin・階段・アイテム・墓・主人公のマスは除く）。壁の向こうは選ばない。
 * @param {GameState} state
 * @param {Point} origin
 * @returns {Point | null}
 */
export function nearestFree(state, origin) {
  const seen = new Set([`${origin.x},${origin.y}`]);
  /** @type {Point[]} */
  const queue = [origin];
  for (const from of queue) {
    for (const dir of DIRECTIONS) {
      const p = step(from, dir);
      const key = `${p.x},${p.y}`;
      if (seen.has(key) || !canMove(state.map, from, dir)) continue;
      seen.add(key);
      queue.push(p);
      const taken = graveAt(state, p) || state.items.some((it) => it.x === p.x && it.y === p.y) || (state.player.x === p.x && state.player.y === p.y);
      if (!taken && tileAt(state.map, p) === TILE.floor) return p;
    }
  }
  return null;
}
