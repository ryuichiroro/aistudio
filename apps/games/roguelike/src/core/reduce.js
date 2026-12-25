// ゲームの状態遷移。純粋関数: 入力 state を変えず、同じ state と action からは同じ結果を返す。
import { currentChoice } from "./choices.js";
import { heroName } from "./hero-name.js";
import { createRng } from "@kit/rng";
import { isDir, step } from "@kit/grid";
import { TILE } from "../data/dungeon.js";
import { FLOORS } from "../data/rules.js";
import { canMove, tileAt } from "./map.js";
import { heroStrike } from "./enchant.js";
import { setTactic } from "./tactics.js";
import { playTurn } from "./turn.js";
import { allyIndexAt, monsterIndexAt, stairsSealed } from "./units.js";
import { answerOffer, canAnswer, farewell } from "./allies.js";
import { canEquip, equip, handOver, handOverBlock, unequip, wearerOf } from "./equipment.js";
import { eatAlly } from "./eat.js"; import { canMerge, fuseAction, mergeWith } from "./fuse.js";
import { enterFloor } from "./floor.js";
import { pushLog } from "./log.js";
import { MESSAGES } from "../data/messages.js";
import { answerLearn, canForget } from "./skills.js";
import { enterCell } from "./step-in.js"; import { swapPlaces } from "./hero-swap.js";
import { chooseLevel } from "./level-choice.js"; import { applyAllot, canApply } from "./allot.js";
import { answerAllyPick, canAnswerPick } from "./ally-class.js";
import { createGame } from "./new-game.js"; import { declineNew } from "./no-join.js";
import { heroSkillTargets, noTargetText, useHeroSkill } from "./hero-skills.js";
import { artAim, pickArt, useArt } from "./hero-arts.js";
import { skillById } from "../data/skills.js";
import { canDrop, dropItem } from "./drop.js";
import { canPickUp, canUse, isQuick, pickUp, useItem } from "./items.js";
import { useBlocked } from "./revive.js";
import { canSwap, canWear, FOOT_INDEX, footInBag, swapItem, wearItem } from "./footing.js";
import { attackDir, cornerFoe } from "./command.js";
import { answerBossOffer } from "./boss-recruit.js";
import { copyState } from "./copy.js";
import { reveal } from "./midboss-guard.js";
import { rest, restAllowed } from "./rest.js";
import { markTold, nextNotice } from "./nushi-notice.js";
import { mapWarpBlocked, warpToSpot } from "./map-warp.js";
import { warpBlocked, warpToWaypoint } from "./waypoints.js";
export { createGame };
/** @typedef {import("./game-state.js").Player} Player */
/** @typedef {import("./game-state.js").GameState} GameState */
/** @typedef {import("./game-state.js").Action} Action */
/** プレイヤーが眠っていると、眠ったまま 1 ターン過ぎる行動 @type {readonly Action["type"][]} */
const TURN_ACTIONS = Object.freeze(["move", "wait", "use", "attack", "pickup", "drop", "skill", "art", "swap", "eat", "warp", "mapWarp", "rest"]);
/**
 * ターンを使わずに変える（敵も仲間も動かず、乱数も進まない）。
 * @param {GameState} state
 * @param {(draft: GameState) => void} change
 * @returns {GameState}
 */
function instant(state, change) {
  const draft = copyState(state);
  change(draft);
  return draft;
}
/**
 * action を適用した次の状態。行えない action や不明な action は同じ state をそのまま返す（ターンを消費しない）。
 * @param {GameState} state
 * @param {Action} action
 * @returns {GameState}
 */
export function reduce(state, action) {
  const next = advance(state, action);
  return action.noJoin ? declineNew(state, next) : next;
}
/** reduce の中身。設定「仲間にしない」は、このあとに reduce が見る @param {GameState} state @param {Action} action @returns {GameState} */
function advance(state, action) {
  if (state.status !== "playing") {
    if (action.type === "recruit" && state.bossOffer) return answerBossOffer(state, action.accept === true); // GD 184 章
    return action.type === "restart" && Number.isFinite(action.seed) ? createGame(action.seed, { hero: state.hero }) : state;
  }
  if (action.type === "allot") return canApply(state.player, action.points) ? instant(state, (draft) => applyAllot(draft, action.points)) : state; // レベルアップの選択より先でもよい（GD 172 章）
  if (action.type === "nushiTold") {
    const notice = nextNotice(state);
    return notice ? instant(state, (draft) => markTold(draft, notice)) : state;
  }
  const choice = currentChoice(state);
  if (choice === "learn") {
    if (action.type !== "learn" || !canForget(state, action.forget)) return state;
    return instant(state, (draft) => answerLearn(draft, action.forget));
  }
  if (choice === "allyPick") return action.type === "allyPick" && canAnswerPick(state, action.index) ? instant(state, (draft) => answerAllyPick(draft, action.index)) : state; // GD 157 章
  if (choice === "art") return action.type === "artPick" && state.artChoice?.options[action.index] ? instant(state, (draft) => pickArt(draft, action.index)) : state; // GD 249.5
  if (choice === "choose") { // レベルアップの選択肢を選ぶまで、ほかの行動は無効（GD 47 章）
    if (action.type !== "choose" || !state.levelChoice?.options[action.index]) return state;
    return instant(state, (draft) => chooseLevel(draft, action.index));
  }
  if (choice === "recruit") {
    if (action.type === "fuse") return fuseAction(state, action); // 申し出の個体を仲間に合成する（GD 176 章）
    if (action.type !== "recruit" || !canAnswer(state, action.accept === true, action.replace) || !canMerge(state, action.replace, action.plan)) return state;
    const draft = copyState(state);
    answerOffer(draft, action.accept === true, action.replace, mergeWith(action.plan, draft.fuseUp));
    return draft;
  }
  if (state.stairsPrompt && action.type !== "descend") {
    const closed = { ...state, stairsPrompt: false, events: [] };
    if (action.type === "stay") return closed;
    const next = advance(closed, action);
    return next === closed ? state : next;
  }
  if (action.type === "pickup" && action.free) {
    return canPickUp(state) ? instant(state, pickUp) : state;
  }
  if (state.player.ail.sleep > 0 && TURN_ACTIONS.includes(action.type)) {
    return playTurn(state, (draft) => { draft.player.ail.sleep -= 1; pushLog(draft, MESSAGES.asleep(heroName(draft))); });
  }
  switch (action.type) {
    case "move": {
      if (!isDir(action.dir) || !canMove(state.map, state.player, action.dir)) return state;
      const to = step(state.player, action.dir);
      const index = monsterIndexAt(state, to);
      const allyIndex = allyIndexAt(state, to);
      if (index >= 0 && action.bump === false) {
        if (!state.monsters[index].disguised) return state;
        return playTurn(state, (draft) => reveal(draft, draft.monsters[index])); // アイテムだと思って踏み込んだ（GD 35.3）
      }
      if (index >= 0) return playTurn(state, (draft, rng) => heroStrike(draft, rng, index));
      if (state.player.ail.bind > 0) return playTurn(state, (draft) => pushLog(draft, MESSAGES.bound(heroName(draft))));
      return playTurn(state, (draft) => {
        if (allyIndex >= 0) swapPlaces(draft, draft.allies[allyIndex], { pickup: action.pickup });
        else enterCell(draft, to, action.pickup);
      });
    }
    case "attack": {
      const dir = "id" in action ? attackDir(state, action.id) : isDir(action.dir) ? action.dir : null;
      if (!dir) return state;
      const index = canMove(state.map, state.player, dir) ? monsterIndexAt(state, step(state.player, dir)) : -1;
      if (index >= 0) return playTurn(state, (draft, rng) => heroStrike(draft, rng, index));
      const draft = copyState(state);
      pushLog(draft, cornerFoe(state, dir) ? MESSAGES.attackCorner : MESSAGES.attackNobody);
      return draft;
    }
    case "wait": return playTurn(state, () => {});
    case "skill": {
      const targets = heroSkillTargets(state, action.slot, action.dir, action.target);
      if (!targets) return state;
      if (targets.length === 0) {
        const draft = copyState(state);
        pushLog(draft, noTargetText(state, skillById(state.player.skills[action.slot].id)));
        return draft;
      }
      return playTurn(state, (draft, rng) => useHeroSkill(draft, rng, action.slot, action.dir, action.target, action.pickup));
    }
    case "art": { // 専用技のあとの大技（GD 249.5）。使えないときは、理由をログに出すだけ
      const aim = artAim(state, action.dir, action.target);
      if (!aim) return state;
      const { why } = aim;
      return why ? instant(state, (draft) => pushLog(draft, why)) : playTurn(state, (draft, rng) => useArt(draft, rng, action.dir, action.target));
    }
    case "use": { // FOOT_INDEX なら足元のアイテムをその場で使う（GD 156 章）
      const held = action.index === FOOT_INDEX ? footInBag(state) : { state, index: action.index };
      if (!held) return state;
      const { state: bag, index } = held, blocked = useBlocked(bag, index);
      if (blocked) return instant(state, (draft) => pushLog(draft, blocked)); // 使えない理由をログで知らせるだけ（ターンもアイテムも使わない）
      if (!canUse(bag, index, action.dir, action.target)) return state;
      if (isQuick(bag, index)) return instant(bag, (draft) => useItem(draft, createRng(draft.rngState), index));
      return playTurn(bag, (draft, rng) => useItem(draft, rng, index, action.dir, action.target));
    }
    case "pickup": return canPickUp(state) ? playTurn(state, pickUp) : state;
    case "swap":
      return canSwap(state, action.give) ? playTurn(state, (draft) => swapItem(draft, action.give)) : state;
    case "wear":
      return canWear(state, action.target) ? instant(state, (draft) => wearItem(draft, action.target)) : state;
    case "drop":
      return canDrop(state, action.index, action.count) ? playTurn(state, (draft) => dropItem(draft, action.index, action.count)) : state;
    case "equip":
      return canEquip(state, action.index, action.target) ? instant(state, (draft) => equip(draft, action.index, action.target)) : state;
    case "unequip": {
      const unit = wearerOf(state, action.target);
      if (!unit || !unit.equipment[action.slot]) return state;
      return instant(state, (draft) => { unequip(draft, action.target, action.slot); }); // いっぱいで外せなければログだけ
    }
    case "handOver": // GD 244 章
      return handOverBlock(state, action.from, action.slot, action.to) === null ? instant(state, (draft) => handOver(draft, action.from, action.slot, action.to)) : state;
    case "skillToggle": {
      const i = state.allies.findIndex((a) => a.id === action.id);
      return i < 0 ? state : instant(state, (draft) => { draft.allies[i].useSkills = !draft.allies[i].useSkills; });
    }
    case "tactic": return setTactic(state, action.id, action.tactic);
    case "farewell": {
      if (!state.allies.some((a) => a.id === action.id)) return state;
      return instant(state, (draft) => farewell(draft, action.id));
    }
    case "fuse": return fuseAction(state, action);
    case "eat": return state.allies.some((a) => a.id === action.id) ? playTurn(state, (draft, rng) => eatAlly(draft, rng, action.id)) : state;
    case "warp": {
      const why = warpBlocked(state, action.index);
      return why ? instant(state, (draft) => pushLog(draft, why)) : playTurn(state, (draft) => warpToWaypoint(draft, action.index));
    }
    case "mapWarp": { // GD 257 章
      const why = mapWarpBlocked(state, action);
      if (why === undefined) return state;
      return why ? instant(state, (draft) => pushLog(draft, why)) : playTurn(state, (draft, rng) => warpToSpot(draft, rng, action));
    }
    case "rest":
      return restAllowed(state, action.ally) ? playTurn(state, (draft) => rest(draft, action.ally)) : state;
    case "descend": {
      if (tileAt(state.map, state.player) !== TILE.stairs || state.floor >= FLOORS.last) return state;
      if (stairsSealed(state)) { // 中ボスが生きている: ログで知らせるだけ（ターンを使わない）
        const sealed = copyState(state);
        sealed.stairsPrompt = false;
        pushLog(sealed, MESSAGES.stairsSealed);
        return sealed;
      }
      const draft = copyState(state);
      const rng = createRng(state.rngState);
      draft.floor += 1;
      enterFloor(draft, rng);
      draft.rngState = rng.getState();
      return draft;
    }
    default:
      return state;
  }
}
