// 仲間の作戦と撤退（GD 26.6）、中ボスの予兆（GD 26.5）。ターンの流れの中で reduce.js の playTurn から呼ぶ。
import { ALLY_MOVE, ALLY_TACTICS, MIDBOSS_PLACE } from "../data/rules.js";
import { MESSAGES } from "../data/messages.js";
import { TACTIC_NAMES } from "../data/tactic-text.js";
import { distance } from "./body.js";
import { canSee, sightLimit } from "./vision.js";
import { canStep } from "./map.js";
import { isOccupied } from "./units.js";
import { aimable } from "./midboss-guard.js";
import { quarryOf } from "./quarry.js";
import { unitName } from "./unit-name.js";
import { allyPower } from "./effective.js";
import { pushLog } from "./log.js";
import { roomDistance, walkDistances } from "./midboss-place.js";
import { copyState } from "./copy.js";

/** @typedef {import("./reduce.js").GameState} GameState */
/** @typedef {import("./monster.js").Ally} Ally */
/** @typedef {import("../data/rules.js").Tactic} Tactic */
/** @typedef {import("@kit/grid").Point} Point */
/** @typedef {{ streak: number, turns: number }} Retreat 主人公が敵から遠ざかった連続のターン数と、撤退モードの残りターン */
/** @typedef {"fight" | "follow" | "fallBack" | "stay"} AllyMode fight: 戦う / follow: 追従を優先（ふさがれたら攻撃）/ fallBack: HP が減って下がる / stay: 攻撃せず付いてくる */

/**
 * 作戦の並びで次のもの（最後の次は最初）。
 * @param {Tactic} tactic
 * @returns {Tactic}
 */
export function nextTactic(tactic) {
  const list = ALLY_TACTICS.tactics;
  return list[(list.indexOf(tactic) + 1) % list.length];
}

/**
 * 仲間の作戦を変える（ターンを使わない）。id が null なら全員。該当する仲間がいなければ state をそのまま返す。
 * @param {GameState} state
 * @param {number | null} id
 * @param {Tactic} tactic
 * @returns {GameState}
 */
export function setTactic(state, id, tactic) {
  const targets = state.allies.filter((a) => id === null || a.id === id);
  if (targets.length === 0 || !ALLY_TACTICS.tactics.includes(tactic)) return state;
  const draft = copyState(state);
  for (const a of draft.allies) if (id === null || a.id === id) a.tactic = tactic;
  const name = TACTIC_NAMES[tactic].name;
  pushLog(draft, id === null ? MESSAGES.tacticAll(name) : MESSAGES.tacticSet(unitName(draft, targets[0]), name));
  return draft;
}

/**
 * from から foes までの最短の距離（いなければ null）。
 * @param {Point} from
 * @param {Point[]} foes
 * @returns {number | null}
 */
function nearestFoe(from, foes) {
  return foes.reduce((/** @type {number | null} */ best, m) => (best === null || distance(from, m) < best ? distance(from, m) : best), null);
}

/**
 * 主人公から engageRange 以内で、主人公か仲間から見えている敵（主人公が動く前の位置から。化けた敵・影は除く）。playTurn の初めに取る。
 * @param {GameState} state
 * @returns {Point[]}
 */
export function foesInSight(state) {
  const p = state.player;
  return state.monsters.filter((m) => aimable(m) && distance(p, m) <= ALLY_MOVE.engageRange
    && (canSee(state.map, p, m, sightLimit(state)) || state.allies.some((a) => canSee(state.map, a, m)))).map((m) => ({ x: m.x, y: m.y, size: m.size }));
}

/**
 * 主人公の行動のあとに撤退モードを更新する。敵から遠ざかる移動（撤退中は距離の変わらない移動も）なら連続の数を 1 増やし、それ以外は 0 に戻す。
 * 主人公が敵を攻撃するか敵に近づいたら、撤退モードをすぐに終える。
 * 連続が retreatSteps に届いたら撤退モード（retreatTurns ターン）。入ったときだけログを 1 回出す（仲間がいるとき）。
 * @param {GameState} draft
 * @param {Point} start 主人公の動く前の位置
 * @param {Point[]} foes foesInSight の結果
 */
export function updateRetreat(draft, start, foes) {
  const before = nearestFoe(start, foes);
  const after = nearestFoe(draft.player, foes);
  const moved = draft.player.x !== start.x || draft.player.y !== start.y;
  const strikes = draft.events.some((e) => e.kind === "attack" && e.attacker === "player");
  const gap = before !== null && after !== null ? after - before : null;
  if (strikes || (gap !== null && gap < 0)) { draft.retreat.streak = draft.retreat.turns = 0; return; }
  if (draft.events.some((e) => e.kind === "swap" && e.unit !== undefined)) return; // 特性のある主人公の入れ替わりは、撤退の歩数に数えない（GD 249.3）
  const away = moved && gap !== null && (gap > 0 || draft.retreat.turns > 0);
  draft.retreat.streak = away ? draft.retreat.streak + 1 : 0;
  if (draft.retreat.streak < ALLY_TACTICS.retreatSteps) return;
  if (draft.retreat.turns === 0 && draft.allies.length > 0) pushLog(draft, MESSAGES.alliesRetreat);
  draft.retreat.turns = ALLY_TACTICS.retreatTurns;
}

/**
 * ターンの終わりに撤退モードの残りを 1 減らす。
 * @param {GameState} draft
 */
export function tickRetreat(draft) {
  if (draft.retreat.turns > 0) draft.retreat.turns -= 1;
}

/**
 * 撤退中の仲間 a の次の位置: 主人公のそば（retreatGap 以内で主人公が見える）にいれば、そばのまま 1 歩で行けるマスのうち見えている敵から一番遠いもの
 * （同じなら今のマス、次に主人公に近いマス）。撤退中でない・主人公から遠い・敵が見えないなら null（主人公を追う）。
 * @param {GameState} state
 * @param {Ally} a
 * @returns {Point | null}
 */
export function retreatSpot(state, a) {
  const p = state.player;
  /** @param {Point} c */
  const beside = (c) => distance(c, p) <= ALLY_TACTICS.retreatGap && canSee(state.map, c, p);
  if (state.retreat.turns === 0 || !beside(a)) return null;
  const foes = state.monsters.filter((m) => aimable(m) && canSee(state.map, a, m));
  if (foes.length === 0) return null;
  /** @type {Point} */
  let best = { x: a.x, y: a.y };
  if (a.ail.bind > 0) return best;
  /** @param {Point} c */
  const safety = (c) => /** @type {number} */ (nearestFoe(c, foes));
  for (let y = a.y - 1; y <= a.y + 1; y++) for (let x = a.x - 1; x <= a.x + 1; x++) {
    const c = { x, y };
    if (!canStep(state.map, a, c) || isOccupied(state, c) || !beside(c)) continue;
    const gain = safety(c) - safety(best);
    const still = best.x === a.x && best.y === a.y;
    if (gain > 0 || (gain === 0 && !still && distance(c, p) < distance(best, p))) best = c;
  }
  return best;
}

/**
 * 仲間がこのターンどう動くか。HP が lowHpRatio を切っていれば下がる（作戦によらない）。
 * ついてきて: 攻撃しない。いっしょに戦う: 撤退モード中か主人公から farDistance 以上（けしかけた敵を追う間は engageRange より遠くへ。GD 249.4）離れたら追従を優先、それ以外は戦う。自由に戦う: いつも戦う。
 * @param {GameState} state
 * @param {Ally} a
 * @returns {AllyMode}
 */
export function allyMode(state, a) {
  if (a.hp < allyPower(a).hp * ALLY_TACTICS.lowHpRatio) return "fallBack";
  if (a.tactic === "follow") return "stay";
  if (a.tactic === "free") return "fight";
  const far = quarryOf(state) ? ALLY_MOVE.engageRange + 1 : ALLY_TACTICS.farDistance;
  if (state.retreat.turns > 0 || distance(a, state.player) >= far) return "follow";
  return "fight";
}

/**
 * 中ボスの予兆: 中ボスが生きていて、主人公から中ボスの部屋まで道のりで omenDistance マス以内になったら、ログを 1 回だけ出す（出したら omen を true。場所はどこにも出さない。GD 35.3）。
 * @param {GameState} draft
 */
export function checkOmen(draft) {
  if (draft.omen || !draft.midRoom || !draft.monsters.some((m) => m.home)) return;
  const dist = walkDistances(draft.map, draft.player, MIDBOSS_PLACE.omenDistance);
  const d = roomDistance(dist, draft.map, draft.midRoom);
  if (d < 0) return;
  draft.omen = true;
  pushLog(draft, MESSAGES.omen);
}
