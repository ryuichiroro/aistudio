import { createStore } from "@kit/storage";
import { DIRECTIONS } from "@kit/grid";
import { ATTACK_BUMP_TIP, ITEM_AUTO_TIP, MOVE_BUMP_TIP, MOVE_PAD_TIP, PC_TIPS, SETTING_TIPS, TIPS, TIP_RULES, TIP_URGENCY, WINDOW_TIPS } from "../data/tips.js";
import { HP_DANGER_RATIO } from "../data/view.js";
import { heroSight } from "../core/vision.js";
import { canReach } from "../core/body.js";
import { bumpsBraced, cornerFoe } from "../core/command.js";
import { playerPower } from "../core/effective.js";
import { aimable } from "../core/midboss-guard.js";
import { currentChoice } from "../core/choices.js";
import { stairsFound } from "../core/objective.js";
import { stairsSealed } from "../core/units.js";

/** @typedef {import("../core/reduce.js").GameState} GameState */
/** @typedef {keyof typeof TIPS} Tip */
/** @typedef {Tip | keyof typeof SETTING_TIPS | typeof WINDOW_TIPS[number]} SeenTip 見たことを覚える案内 */
/** @typedef {import("../ui/render.js").ViewState} View */

/** 未表示で、今の状況に合う案内を一つ選ぶ。隠れた敵は知らせない。道しるべと階段は、通り過ぎたあとでも見つけていれば案内する。
 * @param {GameState} s @param {readonly SeenTip[]} seen @param {boolean} phone 指で操作する端末か @returns {Tip | null} */
function nextTip(s, seen, phone) {
  const guard = !seen.includes("guard") && s.allies.some((a) => a.warned) ? "guard" : null;
  const support = !seen.includes("support") && s.allies.length > 0 ? "support" : null;
  if (s.floor !== TIP_RULES.floor) return guard ?? support;
  const sees = heroSight(s);
  if (!seen.includes("attack") && s.monsters.some(m => aimable(m) && canReach(s.map, s.player, m) && sees(m))) return "attack";
  if (!seen.includes("corner") && DIRECTIONS.some(d => cornerFoe(s, d))) return "corner";
  if (guard ?? support) return guard ?? support;
  if (!seen.includes("rest") && s.player.hp <= playerPower(s).hp * HP_DANGER_RATIO) return "rest";
  if (!seen.includes("move")) return "move";
  if (phone && !seen.includes("hold")) return "hold";
  if (!seen.includes("stairs") && stairsSealed(s) && stairsFound(s)) return "stairs";
  if (!seen.includes("waypoint") && s.waypoints?.some(w => !w.lit && (sees(w) || s.seen[w.y * s.map.width + w.x] === 1))) return "waypoint";
  if (!seen.includes("ally") && s.allies.length) return "ally";
  if (!seen.includes("skill") && s.player.skills.length) return "skill";
  if (!seen.includes("item") && s.items.some(i => sees(i))) return "item";
  return null;
}

/** 1 階のヒントの表示期間と既読を管理する。画面の開閉だけでは次の案内に進まない。
 * 返す関数の bumped は「ぶつかると攻撃」が OFF で敵の方へ動こうとしたとき、equipped は装備したときに呼ぶ。初めてなら案内を出す（描き直しが要れば true）。
 * stops は、構えている敵へ初めてぶつかろうとしたら案内を出して true（その攻撃は始めない。GD 228 章）。
 * @param {Pick<Storage, "getItem" | "setItem">} [storage] @param {() => number} [now] ミリ秒の時計 */
export function createTips(storage, now = () => performance.now()) {
  const store = createStore({
    key: TIP_RULES.key, version: TIP_RULES.version, defaults: /** @type {SeenTip[]} */ ([]), storage,
    validate: /** @returns {v is SeenTip[]} */ (/** @type {unknown} */ v) => Array.isArray(v) && v.every(k => typeof k === "string" && (Object.hasOwn(TIPS, k) || Object.hasOwn(SETTING_TIPS, k) || WINDOW_TIPS.some((w) => w === k))),
  });
  const seen = store.load();
  /** @type {{ seed: number, turn: number, at: number, id: Exclude<SeenTip, typeof WINDOW_TIPS[number]> } | null} */
  let active = null;
  /** @param {GameState} s @param {Exclude<SeenTip, typeof WINDOW_TIPS[number]>} id */
  const start = (s, id) => {
    active = { id, seed: s.seed, turn: s.turn, at: now() };
    seen.push(id);
    store.save(seen);
  };
  /** @param {GameState} s @param {View} v @param {boolean} enabled @param {boolean} [bump] 設定「ぶつかると攻撃」 @param {boolean} [auto] 設定「アイテムに乗ったとき」が「自動で拾う」か */
  const tip = (s, v, enabled, bump = false, auto = false) => {
    if (!enabled || !v.started || s.status !== "playing") {
      active = null;
      return null;
    }
    if (currentChoice(s) || v.help !== null || typeof v.pause === "number" || v.foot || v.soundOpen || v.mapOpen || v.dexOpen || v.titleMenu ||
        v.naming || v.sheet || v.compare || v.fuse || v.givePick || v.equipPick !== null || v.skillAim !== null ||
        v.aiming !== null || v.turning || v.inventoryOpen || v.alliesOpen) return null;
    const text = (/** @type {Exclude<SeenTip, typeof WINDOW_TIPS[number]>} */ id) => {
      if (id === "bumpOff" || id === "stance" || id === "unequip") return SETTING_TIPS[id];
      if (id === "move" && v.phone && !v.showPad) return TIPS.move + MOVE_PAD_TIP;
      if (id === "attack" && bump) return ATTACK_BUMP_TIP[v.phone ? "touch" : "pc"];
      if (id === "move" && bump && !v.phone) return MOVE_BUMP_TIP;
      if (id === "item" && auto) return ITEM_AUTO_TIP;
      return (v.phone ? null : PC_TIPS[id]) ?? TIPS[id];
    };
    const showing = active && active.seed === s.seed && s.turn >= active.turn && (s.turn - active.turn < TIP_RULES.turns || now() - active.at < TIP_RULES.readMs) ? active : null;
    const id = Object.keys(TIPS).every((k) => seen.includes(/** @type {Tip} */ (k))) ? null : nextTip(s, seen, v.phone);
    if (showing && !(id && (TIP_URGENCY[id] ?? 0) > (TIP_URGENCY[showing.id] ?? 0))) return text(showing.id);
    if (!id) return null;
    start(s, id);
    return text(id);
  };
  /** まだ見ていなければ出す @param {Exclude<SeenTip, typeof WINDOW_TIPS[number]>} id */
  const once = (id) => (/** @type {GameState} */ s, /** @type {boolean} ヒントを出す設定か */ enabled) => {
    if (!enabled || seen.includes(id)) return false;
    start(s, id);
    return true;
  };
  const warnStance = once("stance");
  let stoppedAt = -Infinity;
  return Object.assign(tip, {
    /** 長押しで説明を開いた: もう知っているので、長押しの案内を出さない（GD 244 章） */
    held() { if (!seen.includes("hold")) { seen.push("hold"); store.save(seen); } },
    /** 窓で 1 回だけ知らせることの、見たことの保存（GD 236 章） @param {typeof WINDOW_TIPS[number]} id */
    window: (id) => ({ seen: () => seen.includes(id), mark() { if (!seen.includes(id)) { seen.push(id); store.save(seen); } } }),
    bumped: once("bumpOff"),
    equipped: once("unequip"),
    /** @param {GameState} s @param {import("../core/reduce.js").Action} action @param {boolean} enabled ヒントを出す設定か */
    stops(s, action, enabled) {
      if (action.type !== "move" || action.bump === false || s.status !== "playing" || currentChoice(s) || !bumpsBraced(s, action.dir)) return false;
      if (!warnStance(s, enabled) && !(enabled && now() - stoppedAt < TIP_RULES.holdMs)) return false; // 押しっぱなしの続きでは攻撃しない
      stoppedAt = now();
      return true;
    },
  });
}
