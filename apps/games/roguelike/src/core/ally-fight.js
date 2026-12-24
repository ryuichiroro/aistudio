// 戦闘中の仲間の立ち位置（GD 39 章）: 攻撃できるマスへの回り込み、入口で止まらない、後ろの仲間に道をあける。乱数は使わない。
import { distanceField, findPath } from "@kit/pathfinding";
import { ALLY_MOVE, ALLY_TACTICS } from "../data/rules.js";
import { MESSAGES } from "../data/messages.js";
import { skillById } from "../data/skills.js";
import { canReach, covers, distance, sizeOf } from "./body.js";
import { canStep, isWalkable } from "./map.js";
import { canSee, roomAt } from "./vision.js";
import { isOccupied } from "./units.js";
import { aimable } from "./midboss-guard.js";
import { allyMayHit } from "./combo.js";
import { supportTarget } from "./ally-support.js";
import { quarryOf } from "./quarry.js";
import { inLine } from "./skill-ai.js";
import { unsafe } from "./tank.js";
import { allyMode } from "./tactics.js";
import { pushLog } from "./log.js";

/** @typedef {import("./reduce.js").GameState} GameState */
/** @typedef {import("./monster.js").Monster} Monster */
/** @typedef {import("./monster.js").Ally} Ally */
/** @typedef {import("@kit/grid").Point} Point */
/** 仲間の 1 回の行動の結果: 攻撃かスキル / 敵へ向かって動いた / 敵はいるのに近づけない / 戦っていない @typedef {"acted" | "moved" | "stuck" | "idle"} AllyResult */

/**
 * 仲間 a が戦う敵: 主人公から engageRange 以内（作戦が「自由に戦う」なら a から）で、a か主人公から見えているもの。眠っている敵は起こさないよう除く（GD 134 章）。
 * @param {GameState} state
 * @param {Ally} a
 * @returns {Monster[]}
 */
export function foesFor(state, a) {
  const center = a.tactic === "free" ? a : state.player;
  return state.monsters.filter((m) => allyMayHit(m) && distance(m, center) <= ALLY_MOVE.engageRange
    && (canSee(state.map, a, m) || canSee(state.map, state.player, m)));
}

/**
 * p から攻撃できる敵（隣で、壁の角を挟まない）がいるか。
 * @param {GameState} state
 * @param {Point} p
 * @param {readonly Monster[]} foes
 * @returns {boolean}
 */
export function canHitFrom(state, p, foes) {
  return foes.some((m) => canReach(state.map, p, m));
}

/**
 * 部屋の入口・通路の出口のマスか（部屋の外で、縦か横の隣が部屋の中）。
 * @param {GameState} state
 * @param {Point} p
 * @returns {boolean}
 */
export function isDoorway(state, p) {
  return isWalkable(state.map, p) && !roomAt(state.map, p) && besides(p).some((q) => isWalkable(state.map, q) && roomAt(state.map, q) !== null);
}

/**
 * ふさぐと後ろが通れなくなるマスか: 入口と、入口のすぐ内側（入口からは角を挟むので斜めに入れない）。
 * @param {GameState} state
 * @param {Point} p
 * @returns {boolean}
 */
export function isChoke(state, p) {
  return isDoorway(state, p) || (roomAt(state.map, p) !== null && besides(p).some((q) => isDoorway(state, q)));
}

/** 隣の空きマスへ動く。
 * @param {Ally} a 書き換える（x, y）
 * @param {Point} p
 * @returns {"moved"}
 */
export function moveTo(a, p) {
  a.x = p.x;
  a.y = p.y;
  return "moved";
}

/** @param {Point} p @returns {Point[]} 縦と横の隣 */
function besides(p) {
  return [{ x: p.x, y: p.y - 1 }, { x: p.x + 1, y: p.y }, { x: p.x, y: p.y + 1 }, { x: p.x - 1, y: p.y }];
}

/** @param {Point} p @param {number} r @returns {Point[]} p を中心にした r マス以内（p を除く。上の行・左から） */
export function around(p, r) {
  /** @type {Point[]} */
  const out = [];
  const far = r + sizeOf(p) - 1;
  for (let dy = -r; dy <= far; dy++) for (let dx = -r; dx <= far; dx++) if (!covers(p, { x: p.x + dx, y: p.y + dy })) out.push({ x: p.x + dx, y: p.y + dy });
  return out;
}

/**
 * 今使える遠距離スキルの届くマス数（なければ 0）。anyTime ならクールタイム中のものも数える。
 * @param {Ally} a
 * @param {boolean} [anyTime]
 * @returns {number}
 */
export function shotRange(a, anyTime = false) {
  if (!a.useSkills) return 0;
  return Math.max(0, ...a.skills.filter((s) => (anyTime || s.cd === 0) && skillById(s.id).kind === "ranged").map((s) => skillById(s.id).range ?? 1));
}

/**
 * p から遠距離スキルで狙えるか（味方越しにも撃てる）。
 * @param {GameState} state
 * @param {Ally} a
 * @param {Point} p
 * @param {readonly Monster[]} foes
 * @param {number} range
 * @returns {boolean}
 */
export function canShootFrom(state, a, p, foes, range) {
  return range > 1 && foes.some((m) => inLine(state, { ...a, x: p.x, y: p.y }, m, range, state.monsters.filter(aimable)) && canSee(state.map, p, m));
}

/**
 * a が空いているマスだけを通って行けるマスのうち、ok を満たす一番近いもの（後ろをふさぐマスは 1 歩遠いとみなす）への 1 歩目。なければ null。
 * 「自由に戦う」以外は主人公から離れすぎないマス（allowed）だけを通る。
 * @param {GameState} state
 * @param {Ally} a
 * @param {readonly Point[]} cells 調べるマス
 * @param {(p: Point) => boolean} ok
 * @param {Ally} [ignore] いないものとして考える仲間
 * @param {typeof allowed} [reach] 通ってよいマスか
 * @returns {Point | null}
 */
export function stepTo(state, a, cells, ok, ignore, reach = allowed) {
  const { width, height } = state.map;
  const world = ignore ? { ...state, allies: state.allies.filter((o) => o !== ignore) } : state;
  /** @param {Point} from @param {Point} to */
  const canPass = (from, to) => canStep(state.map, from, to) && reach(state, a, to) && !isOccupied(world, to);
  const dist = distanceField(a, { width, height, canPass, limit: ALLY_MOVE.detourLimit });
  /** @type {Point | null} */
  let best = null;
  let bestCost = Infinity;
  for (const p of cells) {
    if (p.x < 0 || p.y < 0 || p.x >= width || p.y >= height) continue;
    const d = dist[p.y * width + p.x];
    if (d < 1 || d >= bestCost || !ok(p)) continue;
    const cost = d + (isChoke(state, p) ? 1 : 0);
    if (cost < bestCost) { best = p; bestCost = cost; }
  }
  return best && (findPath(a, best, { canPass })?.[0] ?? null);
}

/** @param {GameState} state @param {Ally} a @param {Point} p @returns {boolean} 主人公から離れすぎないマスか（farDistance まで離れると追従に切り替わって行き来するので、その手前まで） */
export function allowed(state, a, p) {
  return (a.tactic === "free" && a.role !== "tank") || distance(p, state.player) <= Math.min(ALLY_MOVE.chaseLeash, ALLY_TACTICS.farDistance - 1);
}

/**
 * 攻撃できるマス（遠距離スキルが使えるなら、撃てるマスも）へ向かう 1 歩目。行けるマスがなければ null。
 * まだ攻撃できない仲間がほかにいれば、入口とそのすぐ内側は後ろの仲間に残し、それ以外のマスを先に選ぶ。
 * @param {GameState} state
 * @param {Ally} a
 * @param {Ally} [ignore] いないものとして考える仲間
 * @returns {Point | null}
 */
export function stepToAttack(state, a, ignore) {
  const foes = foesFor(state, a);
  const range = shotRange(a);
  const cells = foes.flatMap((m) => around(m, Math.max(1, range)));
  /** @param {Point} p */
  const ok = (p) => canHitFrom(state, p, foes) || canShootFrom(state, a, p, foes, range);
  const waiting = state.allies.some((b) => b !== a && allyMode(state, b) === "fight" && !canFightHere(state, b));
  return (waiting ? stepTo(state, a, cells, (p) => ok(p) && !isChoke(state, p), ignore) : null) ?? stepTo(state, a, cells, ok, ignore);
}

/**
 * けしかけた敵（GD 249.4）を攻撃できるマスへ向かう 1 歩目。ほかの敵が隣にいても、主人公から engageRange まで離れても向かう。もう今のマスから狙えるか、行けるマスがなければ null。
 * @param {GameState} state
 * @param {Ally} a
 * @returns {Point | null}
 */
export function huntStep(state, a) {
  const foe = quarryOf(state);
  const foes = foesFor(state, a);
  if (!foe || a.ail.bind || !foes.includes(foe) || canHitFrom(state, a, [foe])) return null;
  const range = shotRange(a);
  const shoots = (/** @type {Point} */ p) => !canHitFrom(state, p, foes) && canShootFrom(state, a, p, [foe], range); // 隣に敵がいると撃たない
  if (shoots(a) || (!canHitFrom(state, a, foes) && supportTarget(state, a) === foe)) return null;
  return stepTo(state, a, around(foe, Math.max(1, range)), (p) => canHitFrom(state, p, [foe]) || shoots(p),
    undefined, (s, ally, p) => allowed(s, ally, p) || distance(p, s.player) <= ALLY_MOVE.engageRange);
}

/** @param {GameState} state @param {Ally} a @returns {Point | null} 味方越しに援護できるマスへ向かう 1 歩目 */
function stepToSupport(state, a) {
  return stepTo(state, a, foesFor(state, a).flatMap((m) => around(m, ALLY_MOVE.supportRows.length + 1)), (p) => supportTarget(state, p, a) !== null);
}

/**
 * 今いるマスから何か攻撃ができるか（隣・援護・遠距離スキル）。
 * @param {GameState} state
 * @param {Ally} a
 * @returns {boolean}
 */
function canFightHere(state, a) {
  const foes = foesFor(state, a);
  // 入口での二列目の援護は一時的。後続が部屋に入れるよう、前の仲間に道をあけてもらう。
  const target = supportTarget(state, a);
  const settled = target !== null && (!isDoorway(state, a) || distance(a, target) === 2);
  return canHitFrom(state, a, foes) || settled || canShootFrom(state, a, a, foes, shotRange(a));
}

/**
 * a がどけば攻撃できるマスへ行ける、詰まっている仲間。
 * @param {GameState} state
 * @param {Ally} a
 * @returns {Ally[]}
 */
export function blockedBy(state, a) {
  return state.allies.filter((b) => b !== a && b.ail.sleep === 0 && b.ail.bind === 0 && allyMode(state, b) === "fight" && foesFor(state, b).length > 0
    && !canFightHere(state, b) && !stepToAttack(state, b) && stepToAttack(state, b, a) !== null);
}

/** @param {GameState} state @param {Ally} a @returns {Point[]} a が 1 歩で動ける空きマス */
function freeSteps(state, a) {
  return around(a, 1).filter((p) => canStep(state.map, a, p) && allowed(state, a, p) && !isOccupied(state, p));
}

/** 入口の a のすぐ後ろ（部屋の外）に、戦うか主人公を追いたいのに攻撃できない仲間がいるか @param {GameState} state @param {Ally} a @returns {boolean} */
function jams(state, a) {
  return state.allies.some((b) => b !== a && b.ail.sleep === 0 && b.ail.bind === 0 && !roomAt(state.map, b) && canReach(state.map, b, a)
    && ["fight", "follow"].includes(allyMode(state, b)) && !canHitFrom(state, b, foesFor(state, b)));
}

/**
 * 攻撃より先に 1 歩動くマス（なければ null）。
 * - 入口にいて、部屋の中に攻撃を続けられるマスがあれば、そこへ入る
 * - 後ろの仲間を詰まらせているなら、その仲間が攻撃しに行けるようになるマスへよける。自分も攻撃できる（別の攻撃できるマスへ行ける）ときだけで、場所をゆずり合い続けない
 * タンクは後ろの仲間を詰まらせているときだけ、よけたあとも攻撃できて危険でないマスへ動く（GD 224 章）。
 * @param {GameState} state
 * @param {Ally} a
 * @returns {Point | null}
 */
export function stepAside(state, a) {
  const foes = foesFor(state, a);
  if (a.ail.bind || foes.length === 0) return null;
  const tank = a.role === "tank";
  const steps = freeSteps(state, a).filter((p) => !tank || (canHitFrom(state, p, foes) && !unsafe(state, p)));
  if (isDoorway(state, a) && (!tank || jams(state, a))) {
    const inside = steps.find((p) => roomAt(state.map, p) && canHitFrom(state, p, foes));
    if (inside) return inside;
  }
  const waiting = blockedBy(state, a);
  if (waiting.length === 0) return null;
  /** @param {Point} p */
  const helps = (p) => {
    const moved = { ...a, x: p.x, y: p.y };
    const next = { ...state, allies: state.allies.map((o) => (o === a ? moved : o)) };
    if (!waiting.some((b) => stepToAttack(next, b) !== null)) return false;
    if (canHitFrom(next, p, foes)) return true;
    const filled = { ...next, allies: [...next.allies, { ...waiting[0], x: a.x, y: a.y }] }; // 空けたマスは後ろの仲間が使う
    return stepToAttack(filled, moved) !== null;
  };
  const good = steps.filter(helps);
  return good.find((p) => canHitFrom(state, p, foes) && !isChoke(state, p)) ?? good.find((p) => canHitFrom(state, p, foes)) ?? good[0] ?? null;
}

/**
 * 攻撃できるマスが埋まっているときの 1 歩: 援護できるマス、なければ入口とそのすぐ内側から部屋の中へよける。
 * @param {GameState} state
 * @param {Ally} a
 * @returns {{ step: Point, support: boolean } | null} support は援護できるマスへ向かっているか
 */
export function stepBack(state, a) {
  const support = stepToSupport(state, a);
  if (support) return { step: support, support: true };
  if (!isChoke(state, a)) return null;
  const rooms = freeSteps(state, a).filter((p) => roomAt(state.map, p));
  const step = rooms.find((p) => !isChoke(state, p)) ?? (isDoorway(state, a) ? rooms[0] : undefined);
  return step ? { step, support: false } : null;
}

/**
 * 近づけないとき、その場で待つか: 部屋の中にいる（入口へ戻ってふさがない）か、遠距離スキルの届く位置にいる（クールタイムを待つ）。
 * @param {GameState} state
 * @param {Ally} a
 * @returns {boolean}
 */
export function holdsPlace(state, a) {
  return roomAt(state.map, a) !== null || canShootFrom(state, a, a, foesFor(state, a), shotRange(a, true));
}

/**
 * ターンの終わりに、仲間が誰も攻撃できず近づけもしないターンを数え、stuckTurns ターン続いたらログに 1 回だけ出す。
 * @param {GameState} draft
 * @param {readonly AllyResult[]} results このターンの仲間の行動の結果
 */
export function tickStuck(draft, results) {
  const stuck = results.includes("stuck") && !results.includes("acted") && !results.includes("moved");
  draft.stuck = stuck ? (draft.stuck ?? 0) + 1 : 0;
  if (draft.stuck === ALLY_MOVE.stuckTurns) pushLog(draft, MESSAGES.alliesStuck);
}
