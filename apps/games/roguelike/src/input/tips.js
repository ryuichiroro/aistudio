import { createStore } from "@kit/storage";
import { DIRECTIONS } from "@kit/grid";
import { ATTACK_BUMP_TIP, ITEM_AUTO_TIP, MOVE_BUMP_TIP, PC_TIPS, TIPS, TIP_RULES, TIP_URGENCY } from "../data/tips.js";
import { HP_DANGER_RATIO } from "../data/view.js";
import { heroSight } from "../core/vision.js";
import { canReach } from "../core/body.js";
import { cornerFoe } from "../core/command.js";
import { playerPower } from "../core/effective.js";
import { aimable } from "../core/midboss-guard.js";
import { currentChoice } from "../core/choices.js";
import { stairsFound } from "../core/objective.js";
import { stairsSealed } from "../core/units.js";

/** @typedef {import("../core/reduce.js").GameState} GameState */
/** @typedef {keyof typeof TIPS} Tip */
/** @typedef {import("../ui/render.js").ViewState} View */

/** 未表示で、今の状況に合う案内を一つ選ぶ。隠れた敵は知らせない。道しるべと階段は、通り過ぎたあとでも見つけていれば案内する。
 * @param {GameState} s @param {readonly Tip[]} seen @returns {Tip | null} */
function nextTip(s, seen) {
  const guard = !seen.includes("guard") && s.allies.some((a) => a.warned) ? "guard" : null;
  const support = !seen.includes("support") && s.allies.length > 0 ? "support" : null;
  if (s.floor !== TIP_RULES.floor) return guard ?? support;
  const sees = heroSight(s);
  if (!seen.includes("attack") && s.monsters.some(m => aimable(m) && canReach(s.map, s.player, m) && sees(m))) return "attack";
  if (!seen.includes("corner") && DIRECTIONS.some(d => cornerFoe(s, d))) return "corner";
  if (guard ?? support) return guard ?? support;
  if (!seen.includes("rest") && s.player.hp <= playerPower(s).hp * HP_DANGER_RATIO) return "rest";
  if (!seen.includes("move")) return "move";
  if (!seen.includes("stairs") && stairsSealed(s) && stairsFound(s)) return "stairs";
  if (!seen.includes("waypoint") && s.waypoints?.some(w => !w.lit && (sees(w) || s.seen[w.y * s.map.width + w.x] === 1))) return "waypoint";
  if (!seen.includes("ally") && s.allies.length) return "ally";
  if (!seen.includes("skill") && s.player.skills.length) return "skill";
  if (!seen.includes("item") && s.items.some(i => sees(i))) return "item";
  return null;
}

/** 1 階のヒントの表示期間と既読を管理する。画面の開閉だけでは次の案内に進まない。
 * @param {Pick<Storage, "getItem" | "setItem">} [storage] @param {() => number} [now] ミリ秒の時計 */
export function createTips(storage, now = () => performance.now()) {
  const store = createStore({
    key: TIP_RULES.key, version: TIP_RULES.version, defaults: /** @type {Tip[]} */ ([]), storage,
    validate: /** @returns {v is Tip[]} */ (/** @type {unknown} */ v) => Array.isArray(v) && v.every(k => typeof k === "string" && Object.hasOwn(TIPS, k)),
  });
  const seen = store.load();
  const total = Object.keys(TIPS).length;
  /** @type {{ seed: number, turn: number, at: number, id: Tip } | null} */
  let active = null;
  /** @param {GameState} s @param {View} v @param {boolean} enabled @param {boolean} [bump] 設定「ぶつかると攻撃」 @param {boolean} [auto] 設定「アイテムに乗ったとき」が「自動で拾う」か */
  return function tip(s, v, enabled, bump = false, auto = false) {
    if (!enabled || !v.started || s.status !== "playing") {
      active = null;
      return null;
    }
    if (currentChoice(s) || v.help !== null || typeof v.pause === "number" || v.levelUp || v.foot || v.soundOpen || v.mapOpen || v.dexOpen ||
        v.naming || v.sheet || v.compare || v.fuse || v.givePick || v.equipPick !== null || v.skillAim !== null ||
        v.aiming !== null || v.turning || v.inventoryOpen || v.alliesOpen) return null;
    const text = (/** @type {Tip} */ id) => {
      if (id === "attack" && bump) return ATTACK_BUMP_TIP[v.phone ? "touch" : "pc"];
      if (id === "move" && bump && !v.phone) return MOVE_BUMP_TIP;
      if (id === "item" && auto) return ITEM_AUTO_TIP;
      return (v.phone ? null : PC_TIPS[id]) ?? TIPS[id];
    };
    const showing = active && active.seed === s.seed && s.turn >= active.turn && (s.turn - active.turn < TIP_RULES.turns || now() - active.at < TIP_RULES.readMs) ? active : null;
    const id = seen.length === total ? null : nextTip(s, seen);
    if (showing && !(id && (TIP_URGENCY[id] ?? 0) > (TIP_URGENCY[showing.id] ?? 0))) return text(showing.id);
    if (!id) return null;
    active = { id, seed: s.seed, turn: s.turn, at: now() };
    seen.push(id);
    store.save(seen);
    return text(id);
  };
}
