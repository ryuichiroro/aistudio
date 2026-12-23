// アイテムの効果のうち、敵に向けるものと P16 で足したもの（GD 9 章・19 章）。使う流れ（持ち物から取り除く・ターン）は items.js。
import { addBuff } from "./buffs.js";
import { step } from "@kit/grid";
import { FLOORS } from "../data/rules.js";
import { MESSAGES } from "../data/messages.js";
import { TILE } from "../data/dungeon.js";
import { cellsOf, centerOf, covers, distance, inCells } from "./body.js";
import { randomPointInRoom } from "./dungeon.js";
import { canStep, tileAt } from "./map.js";
import { pushEvent, pushLog } from "./log.js";
import { damageEnemy } from "./actions.js";
import { realDamage } from "./boss-gate.js";
import { isStrongFoe } from "./monster.js";
import { unitName } from "./unit-name.js";
import { partyView, roamRooms } from "./vision.js";
import { isBlocked } from "./units.js";
import { allyGainExp, expForNext, gainExp } from "./progress.js";
import { addAilment, noAilments } from "./skills.js";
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
        addBuff(u, { atk: 1, def: item.amount, turns });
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
        if (item.effect === "weaken") addBuff(m, { atk: item.amount, def: 1, turns });
        else addAilment(m, "poison", turns, item.id);
        pushEvent(draft, { kind: "effect", at: centerOf(m), effect: item.effect === "weaken" ? "bind" : "poison" });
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
      const foes = visibleFoes(draft).filter((m) => !isStrongFoe(m));
      for (const m of foes) {
        const to = randomFreeFloor(draft, rng, m);
        if (!to) continue;
        pushEvent(draft, { kind: "effect", at: centerOf(m), effect: "warp" });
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
        pushLog(draft, MESSAGES.studiedAlly(item.name, unitName(draft, ally), expOf(item, ally.level)));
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
      const target = launch(draft, item, /** @type {Dir} */ (dir))[0];
      if (!target) { pushLog(draft, MESSAGES.thrownMiss(item.name)); break; }
      target.ail.bind = Math.max(target.ail.bind, turnsOn(item, target));
      pushEvent(draft, { kind: "effect", at: centerOf(target), effect: "bind" });
      pushLog(draft, MESSAGES.snared(unitName(draft, target)));
      break;
    }
    case "lull": {
      const target = launch(draft, item, /** @type {Dir} */ (dir))[0];
      if (!target) { pushLog(draft, MESSAGES.thrownMiss(item.name)); break; }
      addAilment(target, "sleep", turnsOn(item, target), item.id);
      pushEvent(draft, { kind: "effect", at: centerOf(target), effect: "sleep" });
      pushLog(draft, MESSAGES.skillAil(unitName(draft, target), MESSAGES.ailText.sleep));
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
  const target = launch(draft, item, dir)[0];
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
  const targets = launch(draft, item, dir, true);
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
  const first = launch(draft, item, dir)[0];
  if (!first) { pushLog(draft, MESSAGES.thrownMiss(item.name)); return; }
  const r = item.radius ?? 0;
  const hit = draft.monsters.filter((m) => distance(m, first) <= r);
  pushEvent(draft, { kind: "effect", at: centerOf(first), effect: "blast" });
  for (const m of hit) if (draft.monsters.includes(m) && draft.status === "playing") itemDamage(draft, rng, m, item.amount);
}

/**
 * プレイヤーから dir へ投げる: range マスまで（壁で止まる）にいる敵を返す。all でなければ最初の 1 体まで。投げたことのログと事実（throw）も残す。
 * @param {GameState} draft
 * @param {Item} item
 * @param {Dir} dir
 * @param {boolean} [all]
 * @returns {Monster[]}
 */
function launch(draft, item, dir, all = false) {
  /** @type {Monster[]} */
  const out = [];
  let at = { x: draft.player.x, y: draft.player.y };
  for (let i = 0; i < (item.range ?? 0); i++) {
    const next = step(at, dir);
    if (!canStep(draft.map, at, next)) break;
    at = next;
    const target = draft.monsters.find((m) => covers(m, at) && !out.includes(m));
    if (!target) continue;
    out.push(target);
    if (!all) break;
  }
  pushLog(draft, MESSAGES.thrown(item.name));
  pushEvent(draft, { kind: "throw", from: { x: draft.player.x, y: draft.player.y }, to: at, item: item.id });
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
  const dealt = realDamage(draft, target, amount);
  pushLog(draft, MESSAGES.itemHit(unitName(draft, target), dealt));
  pushEvent(draft, { kind: "damage", at: centerOf(target), target: target.id, amount: dealt });
  damageEnemy(draft, rng, target, amount, draft.player);
}

/**
 * プレイヤーから見えている敵（出現順）。
 * @param {GameState} draft
 * @returns {Monster[]}
 */
export function visibleFoes(draft) {
  const seen = new Set(partyView(draft));
  return draft.monsters.filter((m) => inCells(seen, m, draft.map.width));
}

/**
 * 同じ階の空いた床（階段を除く）をランダムに 1 つ。見つからなければ null。
 * @param {GameState} draft
 * @param {Rng} rng
 * @param {import("./body.js").Body} [unit] 移す駒（既定は主人公。大物は体ごと収まる場所の左上のマス）
 * @returns {Point | null}
 */
export function randomFreeFloor(draft, rng, unit = draft.player) {
  const rooms = unit === draft.player ? draft.map.rooms : roamRooms(draft); // 飛ばした敵はボスの部屋へ入れない（GD 153 章）
  for (let i = 0; i < FLOORS.itemPlaceAttempts; i++) {
    const p = randomPointInRoom(rng, rng.pick(rooms));
    if (cellsOf({ ...p, size: unit.size }).every((c) => tileAt(draft.map, c) === TILE.floor) && !isBlocked(draft, unit, p) && (p.x !== draft.player.x || p.y !== draft.player.y)) return p;
  }
  return null;
}
