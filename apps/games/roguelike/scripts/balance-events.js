// 計測専用。ゲームのイベントとターン境界の状態から観測できることを数える。
import { playerPower } from "../src/core/effective.js";

/** @typedef {import("../src/core/reduce.js").GameState} GameState */
/** @typedef {import("../src/core/log.js").UnitRef} UnitRef */
/** @typedef {import("../src/core/log.js").GameEvent} GameEvent */
/** @typedef {"enemyAttack" | "enemySkill" | "partySkill" | "other"} DownCause */
/** @typedef {{ id: number, floor: number, cause: DownCause, hpAfterTurn: number }} AllyDown */
/** @typedef {{ partyHits: number, friendlyHits: number, playerBoundTurns: number, allyBoundTurns: number, unmatchedHits: number }} ZapRecord */

const at = (/** @type {{ x: number, y: number }} */ a, /** @type {{ x: number, y: number }} */ b) => a.x === b.x && a.y === b.y;

/** @param {GameState} before @param {GameState} after @param {UnitRef} id */
function onParty(before, after, id) {
  return id === "player" || before.allies.some((a) => a.id === id) || after.allies.some((a) => a.id === id);
}

/** @param {GameState} before @param {GameState} after @param {GameEvent | undefined} hit @param {boolean} blast @returns {DownCause} */
function downCause(before, after, hit, blast) {
  if (hit?.kind !== "attack") return "other";
  if (onParty(before, after, hit.attacker)) return hit.skill ? "partySkill" : "other";
  if (!before.monsters.some((m) => m.id === hit.attacker) && !after.monsters.some((m) => m.id === hit.attacker)) return "other";
  return hit.skill || blast ? "enemySkill" : "enemyAttack";
}

/**
 * allyDown を 1 件ずつ数える。HP はイベントにないので処理後の値を記録する。
 * @param {GameState} before @param {GameState} after @returns {AllyDown[]}
 */
export function allyDowns(before, after) {
  if (!after.events.some((e) => e.kind === "allyDown")) return [];
  /** @type {Map<UnitRef, GameEvent>} */
  const last = new Map();
  /** @type {Set<GameEvent>} */
  const blastHits = new Set();
  /** @type {Set<UnitRef>} */
  const blastTargets = new Set();
  /** @type {import("@kit/grid").Point[]} */
  let blastCells = [];
  /** @type {AllyDown[]} */
  const downs = [];
  const hpAfterTurn = Math.max(0, after.player.hp) / playerPower(after).hp;
  for (const e of after.events) {
    if (e.kind === "blast") { blastCells = e.cells; blastTargets.clear(); }
    else if (e.kind === "attack") {
      if (e.hit && e.damage > 0) last.set(e.target, e);
      if (!e.skill && e.hit && !blastTargets.has(e.target) && blastCells.some((p) => at(p, e.to))) {
        blastHits.add(e);
        blastTargets.add(e.target);
      } else blastCells = [];
    } else if (e.kind !== "allyDown") blastCells = [];
    if (e.kind === "venom") last.set(e.unit, e);
    if (e.kind === "damage") last.set(e.target, e);
    if (e.kind === "allyDown") {
      const hit = last.get(e.id);
      downs.push({ id: e.id, floor: before.floor, cause: downCause(before, after, hit, hit !== undefined && blastHits.has(hit)), hpAfterTurn });
      last.delete(e.id);
    }
  }
  return downs;
}

/** @param {GameState} before @param {GameState} after @param {Set<UnitRef>} bound @param {ZapRecord} result */
export function recordZap(before, after, bound, result) {
  // ターンの始めに放電の足止めが残っていた駒を数える。攻撃や回復の有無にはよらない。
  for (const id of bound) {
    const unit = id === "player" ? before.player : before.allies.find((a) => a.id === id);
    if (before.floor !== after.floor || !unit?.ail.bind) bound.delete(id);
    else if (after.turn > before.turn) {
      if (id === "player") result.playerBoundTurns++;
      else result.allyBoundTurns++;
      bound.delete(id); // zap は 2 ターン。付与したターンの終わりに残り 1 になる。
    }
  }
  if (!after.events.some((e) => e.kind === "effect" && e.effect === "bind" && e.skill === "zap")) return;
  /** @type {boolean | undefined} */
  let partyCast;
  /** @type {[UnitRef, GameState["player"] | GameState["allies"][number]][]} */
  const alive = [["player", after.player], ...after.allies.map((a) => [a.id, a])];
  for (const e of after.events) {
    if (e.kind === "skill") partyCast = e.skill === "zap" ? onParty(before, after, e.unit) : undefined;
    if (e.kind !== "effect" || e.effect !== "bind" || e.skill !== "zap" || partyCast === undefined) continue;
    const targets = alive.filter(([, unit]) => unit.ail.bind && at(unit, e.at));
    if (partyCast) {
      // 現仕様では技の対象は敵だけ。対象位置だけを根拠に同士討ちとみなさない。
      continue;
    }
    result.partyHits++;
    if (targets.length === 1) bound.add(targets[0][0]);
    else result.unmatchedHits++;
  }
}

/** @param {GameState} before @param {GameState} after @returns {GameState["monsters"][number] | null} 分かる場合だけとどめを刺した敵。 */
export function heroKiller(before, after) {
  const last = after.events.findLast((e) => (e.kind === "attack" && e.target === "player" && e.hit && e.damage > 0)
    || (e.kind === "venom" && e.unit === "player"));
  if (last?.kind !== "attack" || onParty(before, after, last.attacker)) return null;
  return before.monsters.find((m) => m.id === last.attacker) ?? after.monsters.find((m) => m.id === last.attacker) ?? null;
}
