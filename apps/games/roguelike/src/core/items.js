// アイテム（GD 9 章）: 拾う・使う。置くのは item-place.js。効果の種類ごとの処理はここ、種類と値は data/items.js。
import { addAilment } from "./skills.js";
import { addBoost } from "./buffs.js";
import { addItem, canAdd, stacks, takeOne } from "./bag.js";
import { inBounds, isDir, toIndex } from "@kit/grid";
import { isAimed, isGiven, itemById, withCount } from "../data/items.js";
import { SATIETY, STACK_MAX } from "../data/rules.js";
import { MESSAGES } from "../data/messages.js";
import { TILE } from "../data/dungeon.js";
import { canReach, centerOf } from "./body.js";
import { isWalkable, tileAt } from "./map.js";
import { pushEvent, pushLog } from "./log.js";
import { allyPower, partySpecial, playerPower, unitPower } from "./effective.js";
import { wearerOf } from "./equipment.js";
import { unitName } from "./unit-name.js";
import { applyExtraEffect, itemDamage, randomFreeFloor, throwItem, turnsOn, visibleFoes } from "./item-effects.js";
import { talentAmount } from "./talents.js";
import { monsterIndexAt } from "./units.js";

/** @typedef {import("./reduce.js").GameState} GameState */
/** @typedef {import("@kit/rng").Rng} Rng */
/** @typedef {import("@kit/grid").Point} Point */
/** @typedef {import("@kit/grid").Dir} Dir */
/** @typedef {{ kind: string, x: number, y: number, n?: number }} FloorItem 床に落ちているアイテム（kind はアイテム id、n は重なっている個数。省略は 1） */

/**
 * 足元にアイテムがあれば、拾わずにログで知らせる（自動で拾う設定が OFF のとき。GD 26.1）。
 * @param {GameState} draft
 */
export function noticeFoot(draft) {
  const kind = itemAt(draft, draft.player);
  if (kind) pushLog(draft, !canAdd(draft, kind) ? MESSAGES.bagFull(itemById(kind).name) : MESSAGES.footNotice(itemById(kind).name));
}

/**
 * 足元のアイテムを拾う（持ち物がいっぱいなら拾わずにログだけ出す。重なっているものは、持てる分だけ拾う）。
 * @param {GameState} draft
 */
export function pickUp(draft) {
  const index = draft.items.findIndex((it) => it.x === draft.player.x && it.y === draft.player.y);
  if (index >= 0) takeFloorStack(draft, index);
}

/** 移動時は足元を優先し、空なら先頭の拾い手がいるときに隣の床から拾う。 @param {GameState} draft */
export function pickUpOnMove(draft) {
  if (itemAt(draft, draft.player)) return pickUp(draft);
  const lead = draft.allies[0];
  if (!lead || lead.hp <= 0 || !talentAmount(lead, "formationGather") || !canReach(draft.map, lead, draft.player)) return;
  const index = draft.items.findIndex((it) => canAdd(draft, it.kind) && canReach(draft.map, draft.player, it)
    && monsterIndexAt(draft, it) < 0);
  if (index >= 0) takeFloorStack(draft, index);
}

/** @param {GameState} draft @param {number} index */
function takeFloorStack(draft, index) {
  const kind = draft.items[index].kind;
  const name = itemById(kind).name;
  if (!canAdd(draft, kind)) { pushLog(draft, MESSAGES.bagFull(name)); return; }
  const lying = draft.items[index].n ?? 1;
  let got = 0;
  for (; got < lying && canAdd(draft, kind); got++) addItem(draft, kind);
  if (got < lying) draft.items[index].n = lying - got;
  else draft.items.splice(index, 1);
  pushLog(draft, MESSAGES.pickUp(withCount(name, got)));
}

/**
 * 足元にアイテムがあり、持ち物に空きがあるか（拾う行動ができるか）。
 * @param {GameState} state
 * @returns {boolean}
 */
export function canPickUp(state) {
  const kind = itemAt(state, state.player);
  return kind !== null && canAdd(state, kind);
}

/**
 * 持ち物の index 番目を足元に置けるか（階段ではなく、足元に何もないか、まだ重ねられる同じアイテムがある）。
 * @param {GameState} state
 * @param {number} index
 * @returns {boolean}
 */
export function canDrop(state, index) {
  const kind = state.inventory[index];
  const foot = state.items.find((it) => it.x === state.player.x && it.y === state.player.y);
  const fits = !foot || (foot.kind === kind && stacks(kind) && (foot.n ?? 1) < STACK_MAX);
  return kind !== undefined && fits && tileAt(state.map, state.player) !== TILE.stairs;
}

/**
 * 持ち物の index 番目を 1 つ足元に置く（canDrop が true のときだけ呼ぶ）。
 * @param {GameState} draft
 * @param {number} index
 */
export function dropItem(draft, index) {
  const kind = takeOne(draft, index);
  const foot = draft.items.find((it) => it.x === draft.player.x && it.y === draft.player.y);
  if (foot) foot.n = (foot.n ?? 1) + 1;
  else draft.items.push({ kind, x: draft.player.x, y: draft.player.y });
  pushLog(draft, MESSAGES.dropItem(itemById(kind).name));
}

/**
 * p にあるアイテムの種類。なければ null。
 * @param {GameState} state
 * @param {import("@kit/grid").Point} p
 * @returns {string | null}
 */
export function itemAt(state, p) {
  return state.items.find((it) => it.x === p.x && it.y === p.y)?.kind ?? null;
}

/**
 * 持ち物の index 番目を使えるか。装備品は使えない（equip で着ける）。投げるもの（isAimed）は向き dir が要る。相手を選べるもの（isGiven）の target はいる者だけ（省けば主人公）。
 * @param {GameState} state
 * @param {number} index
 * @param {Dir | undefined} dir
 * @param {"player" | number} [target]
 * @returns {boolean}
 */
export function canUse(state, index, dir, target = "player") {
  const kind = state.inventory[index];
  if (kind === undefined) return false;
  const effect = itemById(kind).effect;
  if (effect === "equip") return false;
  if (isGiven(itemById(kind)) && !wearerOf(state, target)) return false;
  return !isAimed(itemById(kind)) || isDir(dir);
}

/**
 * 使ってもターンが進まないアイテムか（data/items.js の quick。GD 148 章）。
 * @param {GameState} state
 * @param {number} index 持ち物の番号（canUse のとき）
 * @returns {boolean}
 */
export function isQuick(state, index) {
  return itemById(state.inventory[index]).quick === true;
}

/**
 * 持ち物の index 番目を使って効果を出し、持ち物から 1 つ減らす（canUse のときだけ呼ぶ）。
 * @param {GameState} draft
 * @param {Rng} rng
 * @param {number} index
 * @param {Dir} [dir] 投げる向き
 * @param {"player" | number} [target] 使う相手（isGiven のものだけ。仲間なら id）
 */
export function useItem(draft, rng, index, dir, target = "player") {
  const item = itemById(takeOne(draft, index));
  const p = draft.player;
  const maxHp = playerPower(draft).hp;
  const dose = Math.floor(item.amount * Math.max(1, partySpecial(draft, "potionUp"))); // 薬師の指輪で増えた回復量（GD 70 章）
  switch (item.effect) {
    case "heal":
    case "healFull": {
      const ally = draft.allies.find((a) => a.id === target);
      const unit = ally ?? p;
      const before = unit.hp;
      const max = unitPower(draft, unit).hp;
      unit.hp = item.effect === "heal" ? Math.min(max, before + dose) : max;
      const amount = unit.hp - before;
      if (ally) pushLog(draft, MESSAGES.healedAlly(item.name, unitName(draft, ally), amount));
      else pushLog(draft, item.effect === "heal" ? MESSAGES.healed(item.name, amount) : MESSAGES.healedFull(item.name));
      pushEvent(draft, { kind: "heal", unit: target, amount });
      break;
    }
    case "healParty": {
      const before = p.hp;
      p.hp = Math.min(maxHp, p.hp + dose);
      pushEvent(draft, { kind: "heal", unit: "player", amount: p.hp - before });
      for (const a of draft.allies) {
        const was = a.hp;
        a.hp = Math.min(allyPower(a).hp, a.hp + dose);
        pushEvent(draft, { kind: "heal", unit: a.id, amount: a.hp - was });
      }
      pushLog(draft, MESSAGES.healedParty(item.name, dose));
      break;
    }
    case "food": {
      const before = p.satiety;
      p.satiety = Math.min(SATIETY.max, p.satiety + item.amount);
      pushLog(draft, MESSAGES.fed(item.name, p.satiety - before));
      break;
    }
    case "snack": {
      const [hp, satiety] = [p.hp, p.satiety];
      p.hp = Math.min(maxHp, hp + dose);
      p.satiety = Math.min(SATIETY.max, satiety + item.amount);
      pushLog(draft, MESSAGES.fed(item.name, p.satiety - satiety));
      pushLog(draft, MESSAGES.healed(item.name, p.hp - hp));
      pushEvent(draft, { kind: "heal", unit: "player", amount: p.hp - hp });
      break;
    }
    case "throw":
      throwItem(draft, rng, item, /** @type {Dir} */ (dir));
      break;
    case "blast": {
      const foes = visibleFoes(draft);
      pushLog(draft, foes.length > 0 ? MESSAGES.blasted(item.name) : MESSAGES.nothingSeen(item.name));
      if (foes.length > 0) pushEvent(draft, { kind: "effect", at: { x: p.x, y: p.y }, effect: "blast" });
      for (const m of foes) itemDamage(draft, rng, m, item.amount);
      break;
    }
    case "sleep": {
      const foes = visibleFoes(draft);
      for (const m of foes) {
        addAilment(m, "sleep", turnsOn(item, m), item.id); // 攻撃で覚める眠り（GD 147 章）
        pushEvent(draft, { kind: "effect", at: centerOf(m), effect: "sleep" });
      }
      pushLog(draft, foes.length > 0 ? MESSAGES.slept(item.name, foes.length) : MESSAGES.nothingSeen(item.name));
      break;
    }
    case "boost": {
      const turns = item.turns ?? 0;
      draft.boost = addBoost(draft.boost, { turns, rate: item.amount });
      for (const u of [p, ...draft.allies]) pushEvent(draft, { kind: "effect", at: { x: u.x, y: u.y }, effect: "boost" });
      pushLog(draft, MESSAGES.boosted(item.name, turns));
      break;
    }
    case "warp": {
      const to = randomFreeFloor(draft, rng);
      pushLog(draft, MESSAGES.leapt(item.name));
      if (!to) break;
      pushEvent(draft, { kind: "effect", at: { x: p.x, y: p.y }, effect: "warp" });
      p.x = to.x;
      p.y = to.y;
      pushEvent(draft, { kind: "effect", at: { x: p.x, y: p.y }, effect: "warp" });
      pickUp(draft);
      break;
    }
    case "lure": // ぬしの出現率（GD 32 章）
      draft.nushiLure = Math.max(draft.nushiLure ?? 1, item.amount);
      pushLog(draft, MESSAGES.nushiLure(item.name));
      break;
    case "recruit":
      draft.recruitBonus = Math.max(draft.recruitBonus, item.amount);
      pushLog(draft, MESSAGES.recruitUp(item.name));
      break;
    case "reveal":
      draft.seen = revealAll(draft.map, draft.seen);
      pushLog(draft, MESSAGES.revealed(item.name));
      break;
    default:
      applyExtraEffect(draft, rng, item, dir, target);
  }
}

/**
 * 通れるマスと、それに隣り合う壁をすべて既知にした新しい配列。
 * @param {import("./dungeon.js").DungeonMap} map
 * @param {readonly number[]} seen
 * @returns {number[]}
 */
export function revealAll(map, seen) {
  const next = seen.slice();
  for (let y = 0; y < map.height; y++) {
    for (let x = 0; x < map.width; x++) {
      if (!isWalkable(map, { x, y })) continue;
      for (let dy = -1; dy <= 1; dy++) {
        for (let dx = -1; dx <= 1; dx++) {
          const q = { x: x + dx, y: y + dy };
          if (inBounds(q, map.width, map.height)) next[toIndex(q, map.width)] = 1;
        }
      }
    }
  }
  return next;
}
