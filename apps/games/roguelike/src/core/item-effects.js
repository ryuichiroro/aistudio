// アイテムの効果のうち、敵に向けるものと P16 で足したもの（GD 9 章・19 章）。使う流れ（持ち物から取り除く・ターン）は items.js。
import { step, toIndex } from "@kit/grid";
import { FLOORS } from "../data/rules.js";
import { MESSAGES } from "../data/messages.js";
import { TILE } from "../data/dungeon.js";
import { speciesById } from "../data/monsters.js";
import { randomPointInRoom } from "./dungeon.js";
import { canStep, tileAt } from "./map.js";
import { pushEvent, pushLog } from "./log.js";
import { damageEnemy } from "./actions.js";
import { isStrongFoe, monsterName } from "./monster.js";
import { partyView } from "./vision.js";
import { isOccupied } from "./units.js";
import { allyGainExp, expForNext, gainExp } from "./progress.js";
import { noAilments } from "./skills.js";
import { callBack } from "./revive.js";

/** @typedef {import("./reduce.js").GameState} GameState */
/** @typedef {import("@kit/rng").Rng} Rng */
/** @typedef {import("@kit/grid").Point} Point */
/** @typedef {import("@kit/grid").Dir} Dir */
/** @typedef {import("./monster.js").Monster} Monster */
/** @typedef {Readonly<import("../data/items.js").ItemKind>} Item */

/**
 * P16 で足した効果を出す（items.js の useItem から呼ぶ。持ち物からはもう取り除いてある）。
 * @param {GameState} draft
 * @param {Rng} rng
 * @param {Item} item
 * @param {Dir} [dir] 投げる向き（pierce・bomb）
 * @param {"player" | number} [target] 使う相手（exp。仲間なら id）
 */
export function applyExtraEffect(draft, rng, item, dir, target = "player") {
  const party = [draft.player, ...draft.allies];
  switch (item.effect) {
    case "cure":
      for (const u of party) u.ail = noAilments();
      pushLog(draft, MESSAGES.cured(item.name));
      for (const u of party) pushEvent(draft, { kind: "effect", at: { x: u.x, y: u.y }, effect: "boost" });
      break;
    case "guard": {
      const turns = item.turns ?? 0;
      for (const u of party) {
        u.buff = { atk: u.buff?.atk ?? 1, def: item.amount, turns };
        pushEvent(draft, { kind: "effect", at: { x: u.x, y: u.y }, effect: "boost" });
      }
      pushLog(draft, MESSAGES.guarded(item.name, turns));
      break;
    }
    case "weaken":
    case "poisonFog": {
      const foes = visibleFoes(draft);
      const turns = item.turns ?? 0;
      for (const m of foes) {
        if (item.effect === "weaken") m.buff = { atk: item.amount, def: m.buff?.def ?? 1, turns };
        else m.ail.poison = Math.max(m.ail.poison, turns);
        pushEvent(draft, { kind: "effect", at: { x: m.x, y: m.y }, effect: item.effect === "weaken" ? "bind" : "poison" });
      }
      if (foes.length === 0) pushLog(draft, MESSAGES.nothingSeen(item.name));
      else pushLog(draft, item.effect === "weaken" ? MESSAGES.weakened(item.name, foes.length) : MESSAGES.poisonedAll(item.name, foes.length));
      break;
    }
    case "pierce":
      pierceLine(draft, rng, item, /** @type {Dir} */ (dir));
      break;
    case "bomb":
      throwBomb(draft, rng, item, /** @type {Dir} */ (dir));
      break;
    case "banish": {
      const foes = visibleFoes(draft).filter((m) => m.home === null && !speciesById(m.species).boss);
      for (const m of foes) {
        const to = randomFreeFloor(draft, rng);
        if (!to) continue;
        pushEvent(draft, { kind: "effect", at: { x: m.x, y: m.y }, effect: "warp" });
        m.x = to.x;
        m.y = to.y;
        m.goal = null;
      }
      pushLog(draft, foes.length > 0 ? MESSAGES.banished(item.name, foes.length) : MESSAGES.nothingSeen(item.name));
      break;
    }
    case "exp": {
      const ally = draft.allies.find((a) => a.id === target);
      if (ally) {
        pushLog(draft, MESSAGES.studiedAlly(item.name, monsterName(ally), expOf(item, ally.level)));
        allyGainExp(draft, rng, ally, expOf(item, ally.level));
        break;
      }
      pushLog(draft, MESSAGES.studied(item.name, expOf(item, draft.player.level)));
      gainExp(draft, rng, expOf(item, draft.player.level));
      break;
    }
    case "allyExp":
      pushLog(draft, draft.allies.length > 0 ? MESSAGES.alliesGrew(item.name) : MESSAGES.noAllies(item.name));
      for (const a of [...draft.allies]) allyGainExp(draft, rng, a, expOf(item, a.level));
      break;
    case "refresh":
      for (const u of party) if ("skills" in u) for (const s of /** @type {{ cd: number }[]} */ (u.skills)) s.cd = 0;
      for (const u of party) pushEvent(draft, { kind: "effect", at: { x: u.x, y: u.y }, effect: "boost" });
      pushLog(draft, MESSAGES.refreshed(item.name));
      break;
    case "snare": {
      pushLog(draft, MESSAGES.thrown(item.name));
      const target = lineTargets(draft, item, /** @type {Dir} */ (dir))[0];
      if (!target) { pushLog(draft, MESSAGES.thrownMiss(item.name)); break; }
      target.ail.bind = Math.max(target.ail.bind, turnsOn(item, target));
      pushEvent(draft, { kind: "effect", at: { x: target.x, y: target.y }, effect: "bind" });
      pushLog(draft, MESSAGES.snared(monsterName(target)));
      break;
    }
    case "charm":
      draft.charm = true;
      pushLog(draft, MESSAGES.charmReady(item.name));
      break;
    case "callback":
      callBack(draft, item);
      break;
  }
}

/**
 * 経験値のアイテムで得る量: Lv level から次の Lv までの幅 × amount。
 * @param {Item} item
 * @param {number} level
 * @returns {number}
 */
export function expOf(item, level) {
  return Math.round((expForNext(level) - expForNext(level - 1)) * item.amount);
}

/**
 * 眠り・足止めのアイテムが m に効くターン数（中ボス・大ボスには短い）。
 * @param {Item} item
 * @param {Monster} m
 * @returns {number}
 */
export function turnsOn(item, m) {
  return (isStrongFoe(m) ? item.strongTurns : undefined) ?? item.turns ?? 0;
}

/**
 * 向き dir へ投げる: range マスまで進み、壁で止まる。仲間は飛び越え、最初の敵に amount ダメージ。
 * @param {GameState} draft
 * @param {Rng} rng
 * @param {Item} item
 * @param {Dir} dir
 */
export function throwItem(draft, rng, item, dir) {
  pushLog(draft, MESSAGES.thrown(item.name));
  const target = lineTargets(draft, item, dir)[0];
  if (target) itemDamage(draft, rng, target, item.amount);
  else pushLog(draft, MESSAGES.thrownMiss(item.name));
}

/**
 * 向き dir へ放ち、直線上（壁まで、range マスまで）の敵すべてに amount ダメージ。
 * @param {GameState} draft
 * @param {Rng} rng
 * @param {Item} item
 * @param {Dir} dir
 */
function pierceLine(draft, rng, item, dir) {
  pushLog(draft, MESSAGES.thrown(item.name));
  const targets = lineTargets(draft, item, dir, true);
  for (const m of targets) if (draft.monsters.includes(m) && draft.status === "playing") itemDamage(draft, rng, m, item.amount);
  if (targets.length === 0) pushLog(draft, MESSAGES.thrownMiss(item.name));
}

/**
 * 向き dir へ投げ、最初に当たった敵とその周り radius マスの敵に amount ダメージ。
 * @param {GameState} draft
 * @param {Rng} rng
 * @param {Item} item
 * @param {Dir} dir
 */
function throwBomb(draft, rng, item, dir) {
  pushLog(draft, MESSAGES.thrown(item.name));
  const first = lineTargets(draft, item, dir)[0];
  if (!first) { pushLog(draft, MESSAGES.thrownMiss(item.name)); return; }
  const r = item.radius ?? 0;
  const hit = draft.monsters.filter((m) => Math.max(Math.abs(m.x - first.x), Math.abs(m.y - first.y)) <= r);
  pushEvent(draft, { kind: "effect", at: { x: first.x, y: first.y }, effect: "blast" });
  for (const m of hit) if (draft.monsters.includes(m) && draft.status === "playing") itemDamage(draft, rng, m, item.amount);
}

/**
 * プレイヤーから dir へ range マスまで（壁で止まる）にいる敵。all でなければ最初の 1 体まで。
 * @param {GameState} draft
 * @param {Item} item
 * @param {Dir} dir
 * @param {boolean} [all]
 * @returns {Monster[]}
 */
function lineTargets(draft, item, dir, all = false) {
  /** @type {Monster[]} */
  const out = [];
  let at = { x: draft.player.x, y: draft.player.y };
  for (let i = 0; i < (item.range ?? 0); i++) {
    const next = step(at, dir);
    if (!canStep(draft.map, at, next)) break;
    at = next;
    const target = draft.monsters.find((m) => m.x === at.x && m.y === at.y);
    if (!target) continue;
    out.push(target);
    if (!all) break;
  }
  return out;
}

/**
 * アイテムで敵に固定のダメージを与える（防御は効かない。倒せばプレイヤーが倒したことになる）。
 * @param {GameState} draft
 * @param {Rng} rng
 * @param {Monster} target
 * @param {number} amount
 */
export function itemDamage(draft, rng, target, amount) {
  pushLog(draft, MESSAGES.itemHit(monsterName(target), amount));
  pushEvent(draft, { kind: "damage", at: { x: target.x, y: target.y }, target: target.id, amount });
  damageEnemy(draft, rng, target, amount, draft.player);
}

/**
 * プレイヤーから見えている敵（出現順）。
 * @param {GameState} draft
 * @returns {Monster[]}
 */
export function visibleFoes(draft) {
  const seen = new Set(partyView(draft));
  return draft.monsters.filter((m) => seen.has(toIndex(m, draft.map.width)));
}

/**
 * 同じ階の空いた床（階段を除く）をランダムに 1 つ。見つからなければ null。
 * @param {GameState} draft
 * @param {Rng} rng
 * @returns {Point | null}
 */
export function randomFreeFloor(draft, rng) {
  for (let i = 0; i < FLOORS.itemPlaceAttempts; i++) {
    const p = randomPointInRoom(rng, rng.pick(draft.map.rooms));
    if (tileAt(draft.map, p) === TILE.floor && !isOccupied(draft, p) && (p.x !== draft.player.x || p.y !== draft.player.y)) return p;
  }
  return null;
}
