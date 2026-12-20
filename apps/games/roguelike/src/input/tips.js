import { createStore } from "@kit/storage";
import { TIPS, TIP_RULES } from "../data/tips.js";
import { HP_DANGER_RATIO } from "../data/view.js";
import { heroSight } from "../core/vision.js";
import { canReach } from "../core/body.js";
import { playerPower } from "../core/effective.js";
import { aimable } from "../core/midboss-guard.js";
import { currentChoice } from "../core/choices.js";

/** @typedef {import("../core/reduce.js").GameState} GameState */
/** @typedef {keyof typeof TIPS} Tip */
/** @typedef {import("../ui/render.js").ViewState} View */

/** 未表示で、今の状況に合う案内を一つ選ぶ。隠れた敵は知らせない。
 * @param {GameState} s @param {readonly Tip[]} seen @returns {Tip | null} */
function nextTip(s, seen) {
  const sees = heroSight(s);
  if (!seen.includes("attack") && s.monsters.some(m => aimable(m) && canReach(s.map, s.player, m) && sees(m))) return "attack";
  if (!seen.includes("rest") && s.player.hp <= playerPower(s).hp * HP_DANGER_RATIO) return "rest";
  if (!seen.includes("move")) return "move";
  if (!seen.includes("ally") && s.allies.length) return "ally";
  if (!seen.includes("skill") && s.player.skills.length) return "skill";
  if (!seen.includes("waypoint") && s.waypoints?.some(w => !w.lit && sees(w))) return "waypoint";
  if (!seen.includes("stairs") && s.midRoom && s.omen) return "stairs";
  if (!seen.includes("item") && s.items.some(i => sees(i))) return "item";
  return null;
}

/** 1 階のヒントの表示期間と既読を管理する。画面の開閉だけでは次の案内に進まない。
 * @param {Pick<Storage, "getItem" | "setItem">} [storage] */
export function createTips(storage) {
  const store = createStore({
    key: TIP_RULES.key, version: TIP_RULES.version, defaults: /** @type {Tip[]} */ ([]), storage,
    validate: /** @returns {v is Tip[]} */ (/** @type {unknown} */ v) => Array.isArray(v) && v.every(k => typeof k === "string" && Object.hasOwn(TIPS, k)),
  });
  const seen = store.load();
  const total = Object.keys(TIPS).length;
  /** @type {{ seed: number, turn: number, id: Tip } | null} */
  let active = null;
  /** @param {GameState} s @param {View} v @param {boolean} enabled */
  return function tip(s, v, enabled) {
    if (!enabled || !v.started || s.status !== "playing" || s.floor !== TIP_RULES.floor) {
      active = null;
      return null;
    }
    if (currentChoice(s) || v.help !== null || typeof v.pause === "number" || v.levelUp || v.foot || v.soundOpen || v.mapOpen || v.dexOpen ||
        v.naming || v.sheet || v.compare || v.fuse || v.givePick || v.equipPick !== null || v.skillAim !== null ||
        v.aiming !== null || v.turning || v.inventoryOpen || v.alliesOpen) return null;
    if (active && active.seed === s.seed && s.turn >= active.turn && s.turn - active.turn < TIP_RULES.turns) return TIPS[active.id];
    if (seen.length === total) return null;
    const id = nextTip(s, seen);
    if (!id) return null;
    active = { id, seed: s.seed, turn: s.turn };
    seen.push(id);
    store.save(seen);
    return TIPS[id];
  };
}
