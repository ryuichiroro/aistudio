// 倒れた者を立ち上がらせるアイテム（GD 40 章）: 命つなぎの灯（主人公。持っているだけで効く）と帰り鈴（仲間）。draft を書き換える。
import { heroName } from "./hero-name.js";
import { itemById } from "../data/items.js";
import { RECRUIT } from "../data/rules.js";
import { MESSAGES } from "../data/messages.js";
import { allyFromOffer, freeCellNear } from "./allies.js";
import { playerPower } from "./effective.js";
import { monsterName } from "./monster.js";
import { pushEvent, pushLog } from "./log.js";

/** @typedef {import("./reduce.js").GameState} GameState */

/**
 * HP が 0 になった主人公を、持ち物の命つなぎの灯で立ち上がらせる（灯は消える）。持っていなければ何もしない。
 * @param {GameState} draft
 * @returns {boolean} 立ち上がったか
 */
export function reviveHero(draft) {
  const index = draft.inventory.findIndex((k) => itemById(k).effect === "revive");
  if (index < 0) return false;
  const [kind] = draft.inventory.splice(index, 1);
  const item = itemById(kind);
  const p = draft.player;
  p.hp = Math.max(1, Math.floor(playerPower(draft).hp * item.amount));
  pushLog(draft, MESSAGES.revived(heroName(draft), item.name));
  pushEvent(draft, { kind: "heal", unit: "player", amount: p.hp });
  pushEvent(draft, { kind: "effect", at: { x: p.x, y: p.y }, effect: "boost" });
  return true;
}

/**
 * 今は使っても意味のないアイテムなら、その理由（ログに出す文。ターンは使わず、アイテムも減らない）。使えるなら null。
 * @param {GameState} state
 * @param {number} index 持ち物の番号
 * @returns {string | null}
 */
export function useBlocked(state, index) {
  const kind = state.inventory[index];
  if (kind === undefined) return null;
  const item = itemById(kind);
  if (item.effect === "revive") return MESSAGES.reviveHeld(item.name);
  if (item.effect === "charm" && state.charm) return MESSAGES.charmAlready;
  if (item.effect !== "callback") return null;
  if (!state.fallen) return MESSAGES.callbackNobody;
  return state.allies.length >= RECRUIT.maxAllies ? MESSAGES.callbackFull : null;
}

/**
 * いちばん最後に倒れた仲間を、主人公のそばへ HP が最大の amount 倍で呼び戻す（Lv・経験値・スキル・作戦はそのまま、装備なし）。
 * @param {GameState} draft
 * @param {Readonly<import("../data/items.js").ItemKind>} item
 */
export function callBack(draft, item) {
  const old = draft.fallen;
  const at = freeCellNear(draft, draft.player);
  if (!old || !at) return;
  const ally = allyFromOffer(draft, { ...old, x: at.x, y: at.y });
  Object.assign(ally, { exp: old.exp, useSkills: old.useSkills, tactic: old.tactic, hp: Math.max(1, Math.floor(ally.hp * item.amount)) });
  draft.nextId += 1;
  draft.fallen = null;
  if (draft.graves) draft.graves = draft.graves.filter((g) => g.id !== old.id); // 戻ってきたので墓は消える
  draft.allies.push(ally);
  pushLog(draft, MESSAGES.calledBack(item.name, monsterName(ally)));
  pushEvent(draft, { kind: "effect", at, effect: "warp" });
}
