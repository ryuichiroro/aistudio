import { delta, equals, step } from "@kit/grid";
import { VINNAGI } from "../data/bosses.js";
import { canReach, canStepBody, cellsOf, contact, distance, sizeOf } from "./body.js";
import { hurtParty } from "./actions.js";
import { strikeCells, walkSteps } from "./boss-danger.js";
import { rollDamage } from "./combat.js";
import { monsterPower, unitPower } from "./effective.js";
import { monsterStats } from "./monster.js";
import { canStep, isWalkable } from "./map.js";
import { pushEvent, pushLog } from "./log.js";
import { dirToward } from "./midboss-guard.js";
import { canStand } from "./units.js";
import { hurtByVinnagiFire, lightVinnagiTrail, onVinnagiWater, raiseIce } from "./vinnagi-terrain.js";

/** @typedef {import("./reduce.js").GameState} GameState */
/** @typedef {import("./reduce.js").Player | import("./monster.js").Ally} PartyUnit */
/** @typedef {import("./monster.js").Monster} Monster */
/** @typedef {import("@kit/grid").Point} Point */
/** @typedef {import("@kit/rng").Rng} Rng */

/** @param {GameState} draft @param {PartyUnit} unit */
function freeze(draft, unit) {
  unit.ail.freeze = VINNAGI.ice.freezeTurns;
  unit.ail.freezeAfter = draft.turn;
}

/** 凍結した次のターンの行動をすべて止める。
 * @param {PartyUnit} unit @param {number} turn */
export function isVinnagiFrozen(unit, turn) {
  return unit.ail.frozenTurn === turn || Boolean(unit.ail.freeze && turn > (unit.ail.freezeAfter ?? -1));
}

/** @param {GameState} draft @param {PartyUnit} unit */
export function stopForVinnagiFreeze(draft, unit) {
  if (!isVinnagiFrozen(unit, draft.turn)) return false;
  if (unit.ail.frozenTurn !== draft.turn) {
    unit.ail.freeze = Math.max(0, (unit.ail.freeze ?? 1) - 1);
    unit.ail.frozenTurn = draft.turn;
    pushLog(draft, VINNAGI.text.freeze);
  }
  return true;
}

/** 氷の背後3マスからの攻撃だけを強める。
 * @param {Monster} boss @param {Point} unit */
export function vinnagiRearRate(boss, unit) {
  if (boss.vinnagiForm !== 0 || !boss.facing) return 1;
  const front = delta(boss.facing);
  const edge = sizeOf(boss) - 1;
  const back = { x: boss.x + (front.x > 0 ? -1 : front.x < 0 ? edge + 1 : Math.floor(edge / 2)),
    y: boss.y + (front.y > 0 ? -1 : front.y < 0 ? edge + 1 : Math.floor(edge / 2)) };
  const sides = front.x !== 0 && front.y !== 0
    ? [{ x: back.x + front.x, y: back.y }, { x: back.x, y: back.y + front.y }]
    : [{ x: back.x + front.y, y: back.y + front.x }, { x: back.x - front.y, y: back.y - front.x }];
  return [back, ...sides].some((p) => equals(p, unit)) ? VINNAGI.ice.rearRate : 1;
}

/** 氷炎の外側に隣接した攻撃を記録し、反撃または胸の星の露出を起こす。
 * @param {GameState} draft @param {Monster} boss @param {PartyUnit} unit */
export function hitVinnagiWing(draft, boss, unit) {
  if (boss.vinnagiForm !== 2 || boss.vinnagiDefDown || !canReach(draft.map, unit, boss)) return;
  const side = unit.x < boss.x ? "left" : unit.x >= boss.x + sizeOf(boss) ? "right" : null;
  if (!side) return;
  const before = boss.vinnagiWings?.turn === draft.turn ? boss.vinnagiWings : { turn: draft.turn, left: false, right: false };
  const wings = boss.vinnagiWings = { ...before, [side]: true };
  if (side === "left") freeze(draft, unit);
  else {
    unit.ail.burn = VINNAGI.final.burnTurns;
    unit.ail.burnAfter = draft.turn;
  }
  if (!before[side]) pushLog(draft, VINNAGI.text[side]);
  if (wings.left && wings.right) {
    boss.vinnagiDefDown = VINNAGI.final.openTurns + 1;
    pushLog(draft, VINNAGI.text.open);
  }
}

/** 炎の形態が水たまりに入った時だけ弱体を更新する。
 * @param {GameState} draft @param {Monster} boss @param {boolean} wasWet */
export function wetVinnagi(draft, boss, wasWet) {
  if (boss.vinnagiForm !== 1 || wasWet || !onVinnagiWater(draft, boss)) return;
  const turns = VINNAGI.fire.waterTurns + 1;
  if (boss.vinnagiDefDown === turns) return;
  boss.vinnagiDefDown = turns;
  pushLog(draft, VINNAGI.text.damp);
}

/** @param {GameState} draft @param {Monster} boss */
function nearestParty(draft, boss) {
  return [draft.player, ...draft.allies].reduce((nearest, u) => distance(boss, u) < distance(boss, nearest) ? u : nearest, draft.player);
}

/** @param {GameState} draft @param {Rng} rng @param {Monster} boss @param {PartyUnit} target */
function iceBreath(draft, rng, boss, target) {
  if (distance(boss, target) > VINNAGI.ice.breathRange) return false;
  const dir = dirToward(boss, target);
  if (!dir) return false;
  const origin = contact(boss, target).from;
  /** @type {Point[]} */
  const cells = [];
  let from = origin;
  for (let i = 0; i < VINNAGI.ice.breathRange; i++) {
    const p = step(from, dir);
    if (!canStep(draft.map, from, p)) break;
    cells.push(p);
    from = p;
  }
  if (!cells.some((p) => equals(p, target))) return false;
  boss.facing = dir;
  pushLog(draft, VINNAGI.text.breath);
  strikeCells(draft, rng, boss, cells, VINNAGI.ice.breathPower);
  for (const unit of [draft.player, ...draft.allies]) if (unit.hp > 0 && cells.some((p) => equals(p, unit))) freeze(draft, unit);
  return true;
}

/** @param {GameState} draft @param {Rng} rng @param {Monster} boss @param {PartyUnit} target */
function fireDash(draft, rng, boss, target) {
  const dir = dirToward(boss, target);
  if (!dir) return false;
  const room = draft.bossRoom;
  if (!room) return false;
  /** @type {Point[]} */
  const trail = [];
  for (let i = 0; i < VINNAGI.fire.dashRange; i++) {
    const p = step(boss, dir);
    const body = { ...p, size: boss.size };
    const cells = cellsOf(body);
    if (!cells.every((c) => c.x >= room.x && c.x < room.x + room.w && c.y >= room.y && c.y < room.y + room.h) || !canStepBody(draft.map, boss, p)) break;
    if (!canStand(draft, boss, p)) {
      const hits = [draft.player, ...draft.allies].filter((u) => distance(body, u) === 0);
      for (const u of hits) {
        if (draft.status !== "playing") break;
        const damage = rollDamage(rng, monsterPower(boss).atk * VINNAGI.fire.dashPower, unitPower(draft, u).def);
        hurtByVinnagiFire(draft, u, damage);
      }
      if (hits.length > 0 && trail.length === 0) { boss.facing = dir; pushLog(draft, VINNAGI.text.dash); return true; }
      break;
    }
    const wet = onVinnagiWater(draft, boss);
    trail.push(...cellsOf(boss));
    Object.assign(boss, p);
    wetVinnagi(draft, boss, wet);
  }
  if (trail.length === 0) return false;
  boss.facing = dir;
  lightVinnagiTrail(draft, boss, trail);
  pushLog(draft, VINNAGI.text.dash);
  return true;
}

/** @param {GameState} draft @param {Monster} boss */
function wingGust(draft, boss) {
  const near = [draft.player, ...draft.allies].filter((u) => distance(boss, u) === 1);
  if (near.length === 0) return false;
  pushLog(draft, VINNAGI.text.wing);
  for (const u of near) {
    if (draft.status !== "playing") break;
    const dir = dirToward(boss, u);
    if (!dir) continue;
    const p = step(u, dir);
    if (canStep(draft.map, u, p) && canStand(draft, u, p)) Object.assign(u, p);
    else hurtParty(draft, u, VINNAGI.fire.bumpDamage);
  }
  return true;
}

/** 極光で危ない床。部屋の中央の縦一列だけが安全。
 * @param {GameState} state */
export function vinnagiAuroraCells(state) {
  const room = state.bossRoom;
  /** @type {Point[]} */
  const cells = [];
  if (!room) return cells;
  const middle = room.x + Math.floor(room.w / 2);
  for (let y = room.y; y < room.y + room.h; y++) for (let x = room.x; x < room.x + room.w; x++) {
    if (x !== middle && isWalkable(state.map, { x, y })) cells.push({ x, y });
  }
  return cells;
}

/** @param {GameState} draft @param {Rng} rng @param {Monster} boss @param {number} action */
function aurora(draft, rng, boss, action) {
  if (boss.omen) {
    if ((boss.omen.at ?? 0) > draft.turn) return false;
    const cells = boss.omen.cells;
    boss.omen = undefined;
    pushLog(draft, VINNAGI.text.aurora);
    strikeCells(draft, rng, boss, cells, VINNAGI.final.auroraPower);
    return true;
  }
  const room = draft.bossRoom;
  if (!room || action % VINNAGI.final.auroraEvery !== 0) return false;
  const middle = room.x + Math.floor(room.w / 2);
  const p = draft.player;
  const lead = VINNAGI.final.auroraLead;
  const steps = walkSteps(draft, lead);
  const reachesCenter = Array.from({ length: room.h }, (_, i) => ({ x: middle, y: room.y + i }))
    .some((cell) => equals(cell, p) || steps(cell) > 0 && steps(cell) <= lead);
  if (!reachesCenter) return false;
  const cells = vinnagiAuroraCells(draft);
  boss.diagonal = !boss.diagonal;
  boss.omen = { cells, turn: draft.turn, at: draft.turn + lead };
  pushLog(draft, boss.diagonal ? VINNAGI.text.auroraDiagonal : VINNAGI.text.auroraCross);
  pushEvent(draft, { kind: "omen", cells });
  return true;
}

/** @param {Monster} boss */
export function vinnagiRage(boss) {
  return boss.vinnagiForm === 2 && boss.hp < monsterStats(boss).hp * VINNAGI.final.rageHp;
}

/** 各形態の技。使えない場合は普通のボスの移動と攻撃に任せる。
 * @param {GameState} draft @param {Rng} rng @param {Monster} boss */
export function vinnagiTurn(draft, rng, boss) {
  const action = boss.vinnagiAction ?? 0;
  boss.vinnagiAction = action + 1;
  if (boss.vinnagiForm === 2) return aurora(draft, rng, boss, action);
  const target = nearestParty(draft, boss);
  if (boss.vinnagiForm === 0) {
    if (action % VINNAGI.ice.pillarEvery === 0 && raiseIce(draft, rng, boss)) return true;
    if (action % VINNAGI.ice.breathEvery === 0 && iceBreath(draft, rng, boss, target)) return true;
  }
  if (boss.vinnagiForm === 1) {
    if (action % VINNAGI.fire.dashEvery === 0 && fireDash(draft, rng, boss, target)) return true;
    if (action % VINNAGI.fire.wingEvery === 0 && wingGust(draft, boss)) return true;
  }
  boss.facing = dirToward(boss, target) ?? boss.facing;
  return false;
}
