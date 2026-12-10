// 敵と仲間の行動（GD 7・10 章）。共通部分: 見えている相手から最も近いものを選び、隣なら攻撃、でなければ @kit/pathfinding で近づく。
import { chebyshev } from "@kit/grid";
import { findPath } from "@kit/pathfinding";
import { ALLY, MIDBOSS } from "../data/rules.js";
import { randomPointInRoom } from "./dungeon.js";
import { canStep } from "./map.js";
import { canSee, roomAt } from "./vision.js";
import { isOccupied } from "./units.js";
import { allyAttack, enemyAttack } from "./actions.js";

/** @typedef {import("./reduce.js").GameState} GameState */
/** @typedef {import("./monster.js").Monster} Monster */
/** @typedef {import("./monster.js").Ally} Ally */
/** @typedef {import("@kit/rng").Rng} Rng */
/** @typedef {import("@kit/grid").Point} Point */

/**
 * 敵 m の 1 回の行動。眠っていれば残りターンを 1 減らして何もしない。見えているプレイヤーか仲間のうち最も近い相手へ向かって攻撃し、いなければ部屋から部屋へ徘徊する。
 * @param {GameState} draft
 * @param {Rng} rng
 * @param {Monster} m
 */
export function enemyTurn(draft, rng, m) {
  if (m.sleep > 0) { m.sleep -= 1; return; }
  if (m.home) { guardTurn(draft, rng, m, m.home); return; }
  const target = nearestVisible(draft, m, [draft.player, ...draft.allies]);
  if (target) {
    if (approach(draft, m, target, () => enemyAttack(draft, rng, m, target))) return;
    m.goal = { x: target.x, y: target.y };
  } else if (!m.goal || (m.goal.x === m.x && m.goal.y === m.y)) {
    m.goal = randomPointInRoom(rng, rng.pick(draft.map.rooms));
  }
  if (!stepToward(draft, m, m.goal)) m.goal = null;
}

/**
 * 中ボスの 1 回の行動（GD 4.1）: 見えている相手が隣なら攻撃、持ち場から leash マス以内で近づけるなら近づき、そうでなければ持ち場へ戻る。
 * @param {GameState} draft
 * @param {Rng} rng
 * @param {Monster} m
 * @param {Point} home
 */
function guardTurn(draft, rng, m, home) {
  const target = nearestVisible(draft, m, [draft.player, ...draft.allies]);
  if (target && approach(draft, m, target, () => enemyAttack(draft, rng, m, target))) return;
  /** @param {Point} p */
  const nearHome = (p) => chebyshev(p, home) <= MIDBOSS.leash;
  if (target && stepToward(draft, m, target, nearHome)) return;
  if (m.x !== home.x || m.y !== home.y) stepToward(draft, m, home);
}

/**
 * 仲間 a の 1 回の行動（GD 10 章）。
 * 1. プレイヤーから keepDistance 以内なら、engageRange 以内の見えている敵のうち最も近いものを攻撃するか、keepDistance を超えない範囲で近づく
 * 2. プレイヤーが通路にいれば、前の者（1 体目はプレイヤー、以降は 1 つ前の仲間）がターンの初めにいたマス leader へ向かい一列に並ぶ
 * 3. keepDistance より離れていれば最短経路でプレイヤーへ近づく。どれもなければその場で待つ
 * @param {GameState} draft
 * @param {Rng} rng
 * @param {Ally} a
 * @param {Point | null} leader
 */
export function allyTurn(draft, rng, a, leader) {
  const player = draft.player;
  /** @param {Point} p */
  const withinKeep = (p) => chebyshev(p, player) <= ALLY.keepDistance;
  if (withinKeep(a)) {
    const near = draft.monsters.filter((m) => chebyshev(a, m) <= ALLY.engageRange);
    const foe = nearestVisible(draft, a, near);
    if (foe && approach(draft, a, foe, () => allyAttack(draft, rng, a, draft.monsters.indexOf(foe)))) return;
    if (foe && stepToward(draft, a, foe, withinKeep)) return;
  }
  const inCorridor = roomAt(draft.map, player) === null;
  if (inCorridor && leader && (leader.x !== a.x || leader.y !== a.y) && stepToward(draft, a, leader)) return;
  if (!withinKeep(a)) stepToward(draft, a, player);
}

/**
 * candidates のうち from から見えていて最も近いもの（同じ距離なら並びの先）。いなければ null。
 * @template {Point} T
 * @param {GameState} draft
 * @param {Point} from
 * @param {T[]} candidates
 * @returns {T | null}
 */
export function nearestVisible(draft, from, candidates) {
  /** @type {T | null} */
  let best = null;
  for (const c of candidates) {
    if (best && chebyshev(from, c) >= chebyshev(from, best)) continue;
    if (canSee(draft.map, from, c)) best = c;
  }
  return best;
}

/**
 * target が隣で角に阻まれていなければ attack を呼んで true。そうでなければ何もせず false。
 * @param {GameState} draft
 * @param {Point} unit
 * @param {Point} target
 * @param {() => void} attack
 * @returns {boolean}
 */
function approach(draft, unit, target, attack) {
  if (chebyshev(unit, target) !== 1 || !canStep(draft.map, unit, target)) return false;
  attack();
  return true;
}

/**
 * goal へ 1 歩進む。goal に誰かいても、その手前までの経路で考える。進めなければ false。
 * @param {GameState} draft
 * @param {Point} unit 書き換える（x, y）
 * @param {Point} goal
 * @param {(next: Point) => boolean} [allow] 進む先を許すか（既定はすべて許す）
 * @returns {boolean}
 */
export function stepToward(draft, unit, goal, allow = () => true) {
  const path = findPath(unit, goal, {
    canPass: (from, to) => canStep(draft.map, from, to) && ((to.x === goal.x && to.y === goal.y) || !isOccupied(draft, to)),
  });
  if (!path || path.length === 0 || isOccupied(draft, path[0]) || !allow(path[0])) return false;
  unit.x = path[0].x;
  unit.y = path[0].y;
  return true;
}
