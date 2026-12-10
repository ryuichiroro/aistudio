// アイテム（GD 9 章）: 配置・拾う・使う。効果の種類ごとの処理はここ、種類と値は data/items.js。
import { inBounds, isDir, step, toIndex } from "@kit/grid";
import { ITEMS, itemById } from "../data/items.js";
import { FLOORS, INVENTORY_MAX, SATIETY } from "../data/rules.js";
import { MESSAGES } from "../data/messages.js";
import { TILE, layoutFor } from "../data/dungeon.js";
import { randomPointInRoom } from "./dungeon.js";
import { canStep, isWalkable, tileAt } from "./map.js";
import { pushEvent, pushLog } from "./log.js";
import { allyPower, playerPower } from "./effective.js";
import { damageEnemy } from "./actions.js";
import { monsterName } from "./monster.js";
import { visibleIndices } from "./vision.js";
import { isOccupied } from "./units.js";

/** @typedef {import("./reduce.js").GameState} GameState */
/** @typedef {import("@kit/rng").Rng} Rng */
/** @typedef {import("@kit/grid").Point} Point */
/** @typedef {import("@kit/grid").Dir} Dir */
/** @typedef {{ kind: string, x: number, y: number }} FloorItem 床に落ちているアイテム（kind はアイテム id） */

/**
 * 出現の重みでアイテムの種類を選ぶ（その階で出るもの: minFloor ≤ floor）。rng は 1 回進む。
 * @param {Rng} rng
 * @param {number} [floor]
 * @returns {string} アイテム id
 */
export function rollItemKind(rng, floor = 1) {
  const pool = ITEMS.filter((i) => (i.minFloor ?? 1) <= floor);
  const total = pool.reduce((sum, i) => sum + i.weight, 0);
  let r = rng.float() * total;
  for (const item of pool) {
    r -= item.weight;
    if (r < 0) return item.id;
  }
  return pool[pool.length - 1].id;
}

/**
 * 1 階分のアイテムを部屋の床に置く（数は階ごとの表、階段・avoid・ほかのアイテムとは重ねない）。
 * @param {Rng} rng
 * @param {import("./dungeon.js").DungeonMap} map
 * @param {Point} avoid プレイヤーの位置
 * @param {number} [floor] 階（出るアイテムを決める）
 * @returns {FloorItem[]}
 */
export function placeItems(rng, map, avoid, floor = 1) {
  /** @type {FloorItem[]} */
  const items = [];
  const layout = layoutFor(floor);
  const count = rng.int(layout.itemsMin, layout.itemsMax);
  for (let n = 0; n < count; n++) {
    for (let i = 0; i < FLOORS.itemPlaceAttempts; i++) {
      const p = randomPointInRoom(rng, rng.pick(map.rooms));
      const taken = (p.x === avoid.x && p.y === avoid.y) || tileAt(map, p) !== TILE.floor || items.some((it) => it.x === p.x && it.y === p.y);
      if (taken) continue;
      items.push({ kind: rollItemKind(rng, floor), x: p.x, y: p.y });
      break;
    }
  }
  return items;
}

/**
 * 足元のアイテムを拾う（持ち物がいっぱいなら拾わずにログだけ出す）。
 * @param {GameState} draft
 */
export function pickUp(draft) {
  const index = draft.items.findIndex((it) => it.x === draft.player.x && it.y === draft.player.y);
  if (index < 0) return;
  const kind = draft.items[index].kind;
  const name = itemById(kind).name;
  if (draft.inventory.length >= INVENTORY_MAX) { pushLog(draft, MESSAGES.bagFull(name)); return; }
  draft.items.splice(index, 1);
  draft.inventory.push(kind);
  pushLog(draft, MESSAGES.pickUp(name));
}

/**
 * 足元にアイテムがあり、持ち物に空きがあるか（拾う行動ができるか）。
 * @param {GameState} state
 * @returns {boolean}
 */
export function canPickUp(state) {
  return state.inventory.length < INVENTORY_MAX && itemAt(state, state.player) !== null;
}

/**
 * 持ち物の index 番目を足元に置けるか（足元にアイテムも階段もない）。
 * @param {GameState} state
 * @param {number} index
 * @returns {boolean}
 */
export function canDrop(state, index) {
  return state.inventory[index] !== undefined && itemAt(state, state.player) === null && tileAt(state.map, state.player) !== TILE.stairs;
}

/**
 * 持ち物の index 番目を足元に置く（canDrop が true のときだけ呼ぶ）。
 * @param {GameState} draft
 * @param {number} index
 */
export function dropItem(draft, index) {
  const [kind] = draft.inventory.splice(index, 1);
  draft.items.push({ kind, x: draft.player.x, y: draft.player.y });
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
 * 持ち物の index 番目を使えるか。装備品は使えない（equip で着ける）。投げるものは向き dir が要る。
 * @param {GameState} state
 * @param {number} index
 * @param {Dir | undefined} dir
 * @returns {boolean}
 */
export function canUse(state, index, dir) {
  const kind = state.inventory[index];
  if (kind === undefined) return false;
  const effect = itemById(kind).effect;
  if (effect === "equip") return false;
  return effect !== "throw" || isDir(dir);
}

/**
 * 持ち物の index 番目を使って効果を出し、持ち物から取り除く（canUse のときだけ呼ぶ）。
 * @param {GameState} draft
 * @param {Rng} rng
 * @param {number} index
 * @param {Dir} [dir] 投げる向き
 */
export function useItem(draft, rng, index, dir) {
  const [kind] = draft.inventory.splice(index, 1);
  const item = itemById(kind);
  const p = draft.player;
  const maxHp = playerPower(draft).hp;
  switch (item.effect) {
    case "heal":
    case "healFull": {
      const before = p.hp;
      p.hp = item.effect === "heal" ? Math.min(maxHp, p.hp + item.amount) : maxHp;
      pushLog(draft, item.effect === "heal" ? MESSAGES.healed(item.name, p.hp - before) : MESSAGES.healedFull(item.name));
      pushEvent(draft, { kind: "heal", unit: "player", amount: p.hp - before });
      break;
    }
    case "healParty": {
      const before = p.hp;
      p.hp = Math.min(maxHp, p.hp + item.amount);
      pushEvent(draft, { kind: "heal", unit: "player", amount: p.hp - before });
      for (const a of draft.allies) {
        const was = a.hp;
        a.hp = Math.min(allyPower(a).hp, a.hp + item.amount);
        pushEvent(draft, { kind: "heal", unit: a.id, amount: a.hp - was });
      }
      pushLog(draft, MESSAGES.healedParty(item.name, item.amount));
      break;
    }
    case "food": {
      const before = p.satiety;
      p.satiety = Math.min(SATIETY.max, p.satiety + item.amount);
      pushLog(draft, MESSAGES.fed(item.name, p.satiety - before));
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
        m.sleep = Math.max(m.sleep, item.turns ?? 0);
        pushEvent(draft, { kind: "effect", at: { x: m.x, y: m.y }, effect: "sleep" });
      }
      pushLog(draft, foes.length > 0 ? MESSAGES.slept(item.name, foes.length) : MESSAGES.nothingSeen(item.name));
      break;
    }
    case "boost": {
      const turns = item.turns ?? 0;
      draft.boost = { turns, rate: item.amount };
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
    case "recruit":
      draft.recruitBonus = Math.max(draft.recruitBonus, item.amount);
      pushLog(draft, MESSAGES.recruitUp(item.name));
      break;
    case "reveal":
      draft.seen = revealAll(draft.map, draft.seen);
      pushLog(draft, MESSAGES.revealed(item.name));
      break;
  }
}

/**
 * 向き dir へ投げる: range マスまで進み、壁で止まる。仲間は飛び越え、最初の敵に amount ダメージ。
 * @param {GameState} draft
 * @param {Rng} rng
 * @param {Readonly<import("../data/items.js").ItemKind>} item
 * @param {Dir} dir
 */
function throwItem(draft, rng, item, dir) {
  pushLog(draft, MESSAGES.thrown(item.name));
  let at = { x: draft.player.x, y: draft.player.y };
  for (let i = 0; i < (item.range ?? 0); i++) {
    const next = step(at, dir);
    if (!canStep(draft.map, at, next)) break;
    at = next;
    const target = draft.monsters.find((m) => m.x === at.x && m.y === at.y);
    if (target) { itemDamage(draft, rng, target, item.amount); return; }
  }
  pushLog(draft, MESSAGES.thrownMiss(item.name));
}

/**
 * アイテムで敵に固定のダメージを与える（防御は効かない。倒せばプレイヤーが倒したことになる）。
 * @param {GameState} draft
 * @param {Rng} rng
 * @param {import("./monster.js").Monster} target
 * @param {number} amount
 */
function itemDamage(draft, rng, target, amount) {
  pushLog(draft, MESSAGES.itemHit(monsterName(target), amount));
  pushEvent(draft, { kind: "damage", at: { x: target.x, y: target.y }, target: target.id, amount });
  damageEnemy(draft, rng, target, amount, draft.player);
}

/**
 * プレイヤーから見えている敵（出現順）。
 * @param {GameState} draft
 * @returns {import("./monster.js").Monster[]}
 */
function visibleFoes(draft) {
  const seen = new Set(visibleIndices(draft.map, draft.player));
  return draft.monsters.filter((m) => seen.has(toIndex(m, draft.map.width)));
}

/**
 * 同じ階の空いた床（階段を除く）をランダムに 1 つ。見つからなければ null。
 * @param {GameState} draft
 * @param {Rng} rng
 * @returns {Point | null}
 */
function randomFreeFloor(draft, rng) {
  for (let i = 0; i < FLOORS.itemPlaceAttempts; i++) {
    const p = randomPointInRoom(rng, rng.pick(draft.map.rooms));
    if (tileAt(draft.map, p) === TILE.floor && !isOccupied(draft, p) && (p.x !== draft.player.x || p.y !== draft.player.y)) return p;
  }
  return null;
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
