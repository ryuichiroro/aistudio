// 倒れた者を立ち上がらせるアイテム（GD 40 章）: 命つなぎの灯（主人公。持っているだけで効く）と帰り鈴（仲間）。draft を書き換える。
import { heroName } from "./hero-name.js";
import { itemById } from "../data/items.js";
import { RECRUIT } from "../data/rules.js";
import { MESSAGES } from "../data/messages.js";
import { allyFromOffer, freeCellNear, recruitLevel } from "./allies.js";
import { askClass } from "./class-lock.js";
import { endBeat } from "./beat.js";
import { expForNext } from "./progress.js";
import { allyPower, playerPower } from "./effective.js";
import { unitName } from "./unit-name.js";
import { takeOne } from "./bag.js";
import { pushEvent, pushLog } from "./log.js";
import { graveRevivalRate } from "./legend-talents.js";

/** @typedef {import("./reduce.js").GameState} GameState */

/**
 * HP が 0 になった主人公を、持ち物の命つなぎの灯で立ち上がらせる（灯は消える）。持っていなければ何もしない。
 * @param {GameState} draft
 * @returns {boolean} 立ち上がったか
 */
export function reviveHero(draft) {
  const index = draft.inventory.findIndex((k) => itemById(k).effect === "revive");
  if (index < 0) return false;
  const kind = takeOne(draft, index);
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
 * 戦いで倒れて、まだ戻っていない仲間（倒れた順、最大 WAYPOINTS.lostMax 体）。前の版の保存には最後の 1 体しかない。
 * @param {GameState} state
 * @returns {readonly import("./monster.js").Ally[]}
 */
export function lostAllies(state) {
  return state.lost ?? (state.fallen ? [state.fallen] : []);
}

/**
 * 復活時は加入と同じ Lv に合わせ、累計経験値をその Lv の下限にする。覚えたスキルは残す。
 * @param {GameState} draft
 * @param {import("./monster.js").Ally} ally
 * @param {number} rate 最大 HP に対する回復割合
 */
export function reviveAlly(draft, ally, rate) {
  delete ally.role;
  endBeat(ally); // 増えた最大 HP のまま戻さない（GD 249.5）
  ally.level = recruitLevel(draft.player.level);
  ally.exp = expForNext(ally.level - 1);
  ally.hp = Math.max(1, Math.floor(allyPower(ally).hp * rate));
  askClass(draft, { who: ally.id, kind: "class", rate, initialHp: ally.hp });
}

/**
 * 倒れた仲間 old を、主人公のそばへ HP が最大の rate 倍で戻す（スキル・作戦はそのまま、装備なし）。墓は消える。
 * @param {GameState} draft
 * @param {import("./monster.js").Ally} old
 * @param {number} rate
 * @returns {import("./monster.js").Ally | null} 戻った仲間。そばに空きがなければ null
 */
export function bringBack(draft, old, rate) {
  const at = freeCellNear(draft, draft.player);
  if (!at) return null;
  const hpRate = graveRevivalRate(draft, old.id, rate);
  const ally = allyFromOffer(draft, { ...old, x: at.x, y: at.y });
  Object.assign(ally, { ...(old.luckUp ? { luckUp: old.luckUp } : {}), ...(old.fuse ? { fuse: old.fuse } : {}), ...(old.owedPicks ? { owedPicks: old.owedPicks } : {}), useSkills: old.useSkills, tactic: old.tactic });
  if (old.joinedIvs) ally.joinedIvs = { ...old.joinedIvs };
  if (old.stockId !== undefined) ally.stockId = old.stockId;
  draft.nextId += 1;
  draft.lost = lostAllies(draft).filter((a) => a.id !== old.id);
  if (draft.fallen?.id === old.id) draft.fallen = null;
  if (draft.graves) draft.graves = draft.graves.filter((g) => g.id !== old.id);
  draft.allies.push(ally);
  reviveAlly(draft, ally, hpRate);
  pushEvent(draft, { kind: "effect", at, effect: "warp", partySize: draft.allies.length });
  return ally;
}

/**
 * いちばん最後に倒れた仲間を、主人公のそばへ HP が最大の amount 倍で呼び戻す。
 * @param {GameState} draft
 * @param {Readonly<import("../data/items.js").ItemKind>} item
 */
export function callBack(draft, item) {
  const ally = draft.fallen && bringBack(draft, draft.fallen, item.amount);
  if (ally) pushLog(draft, MESSAGES.calledBack(item.name, unitName(draft, ally)));
}
