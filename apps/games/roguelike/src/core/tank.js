// タンクの前進（GD 162 章）。味方と共有した視界を使い、援護より先に前線を引き受ける。
import { CLASS_RULES } from "../data/classes.js";
import { ALLY_MOVE } from "../data/rules.js";
import { skillById } from "../data/skills.js";
import { speciesById } from "../data/monsters.js";
import { allowed, around, moveTo, stepTo } from "./ally-fight.js";
import { canReach, covers, distance } from "./body.js";
import { allyMayHit } from "./combo.js";
import { canStep } from "./map.js";
import { riseCells } from "./midboss-burrow.js";
import { inLine } from "./skill-ai.js";
import { isOccupied } from "./units.js";
import { canSee } from "./vision.js";

/** @typedef {import("./reduce.js").GameState} GameState */
/** @typedef {import("./monster.js").Ally} Ally */
/** @typedef {import("./monster.js").Monster} Monster */
/** @typedef {import("@kit/grid").Point} Point */

/** 守る順: 0 はサポート役と回復を持つ仲間、1 は遠距離の仲間、2 は近づいて戦う仲間 @param {Ally} a @returns {number} */
export function priority(a) {
  if (a.role === "support" || a.skills.some(s => skillById(s.id).kind === "heal")) return 0;
  if (speciesById(a.species).trait === "shooter" || a.skills.some(s => skillById(s.id).kind === "ranged")) return 1;
  return 2;
}

/** @param {GameState} state */
function protectedUnits(state) {
  return [state.player, ...state.allies.filter(a => a.role !== "tank" && priority(a) < 2)];
}

/**
 * 主人公・後衛に攻撃が届く敵、近い敵の順。同点はタンクからの距離順。
 * @param {GameState} state @param {Point} tank @param {Monster[]} foes 新しく作った配列
 */
export function rankThreats(state, tank, foes) {
  const friends = protectedUnits(state);
  const risk = (/** @type {Monster} */ m) => Math.min(...friends.map(f => canReach(state.map, m, f) ? 0 : distance(m, f)));
  return foes.sort((a, b) => risk(a) - risk(b) || distance(tank, a) - distance(tank, b));
}

/** 予告された攻撃の範囲など、踏むと危ないマスか @param {GameState} state @param {Point} p @returns {boolean} */
export function unsafe(state, p) {
  return (state.marks ?? []).some(k => covers(k, p)) || state.monsters.some(m =>
    m.omen?.cells.some(c => covers(c, p)) || riseCells(state, m).some(c => covers(c, p)));
}

/** 交換で別の敵の接近圏や新たな射線に入らない。
 * @param {GameState} state @param {Ally} tank @param {Ally} ally
 */
function safer(state, tank, ally) {
  if (unsafe(state, tank)) return false;
  const others = [state.player, ...state.allies.filter(a => a !== tank && a !== ally)];
  return state.monsters.every(m => {
    if (canReach(state.map, m, tank)) return false;
    if (distance(m, tank) <= CLASS_RULES.tankDangerRange && distance(m, tank) < distance(m, ally)) return false;
    if (!canSee(state.map, m, tank)) return true;
    return !m.skills.some(s => {
      const skill = skillById(s.id);
      return skill.kind === "ranged" && inLine(state, m, tank, skill.range ?? 1, [...others, ally])
        && !inLine(state, m, ally, skill.range ?? 1, [...others, tank]);
    });
  });
}

/**
 * 前線への1歩か交換を実行。動けなければ援護など従来の行動に戻す。
 * @param {GameState} state @param {Ally} tank
 * @returns {boolean} 行動を消費したか
 */
export function advanceTank(state, tank) {
  if (tank.ail.bind) return false;
  const party = [state.player, ...state.allies];
  const foes = state.monsters.filter(m => allyMayHit(m) && distance(m, state.player) <= ALLY_MOVE.engageRange
    && party.some(f => canSee(state.map, f, m)));
  if (!foes.length) return false;
  const friends = protectedUnits(state);
  for (const enemy of rankThreats(state, tank, foes)) {
    const front = around(enemy, 1).filter(p => canReach(state.map, p, enemy) && !unsafe(state, p));
    const gap = (/** @type {Point} */ p) => Math.min(...friends.map(f => distance(p, f) - distance(enemy, f)));
    front.sort((a, b) => gap(a) - gap(b));
    // 敵の隣まで届かないときも、離れすぎない範囲で前に出る。
    const next = stepTo(state, tank, front, () => true) ?? around(tank, 1)
      .filter(p => canStep(state.map, tank, p) && allowed(state, tank, p) && !isOccupied(state, p)
        && distance(p, enemy) < distance(tank, enemy) && !unsafe(state, p))
      .sort((a, b) => gap(a) - gap(b))[0];
    if (next && !unsafe(state, next)) {
      moveTo(tank, next);
      return true;
    }
    if (state.tankSwapTurn !== undefined && state.turn - state.tankSwapTurn < CLASS_RULES.tankSwapInterval) continue;
    const other = state.allies.filter(a => a.role !== "tank" && !a.ail.bind && !a.ail.sleep
      && canStep(state.map, tank, a) && canStep(state.map, a, tank) && allowed(state, tank, a)
      && distance(a, enemy) < distance(tank, enemy) && canSee(state.map, a, enemy)
      && !unsafe(state, a) && safer(state, tank, a))
      .sort((a, b) => priority(a) - priority(b))[0];
    if (!other) continue;
    [tank.x, other.x] = [other.x, tank.x];
    [tank.y, other.y] = [other.y, tank.y];
    state.tankSwapTurn = state.turn;
    return true;
  }
  return false;
}
