// 敵と仲間の行動（GD 7・15 章）。共通部分: 見えている相手から最も近いものを選び、隣なら攻撃、でなければ @kit/pathfinding で近づく。
import { distanceField, findPath } from "@kit/pathfinding";
import { tauntedTarget } from "./ally-class.js";
import { ALLY_MOVE, MIDBOSS, MIDBOSS_PLACE } from "../data/rules.js";
import { canReach, canStepBody, cellsOf, centerOf, distance, sizeOf } from "./body.js";
import { randomPointInRoom, roomCenter } from "./dungeon.js";
import { speciesById } from "../data/monsters.js";
import { canStep } from "./map.js";
import { canSee, roamRooms, roomAt } from "./vision.js";
import { enlarge, isBlocked, isOccupied, occupancy } from "./units.js";
import { keepOpen, leaveDoor, roomToOpen } from "./doors.js";
import { allyAttack, enemyAttack } from "./actions.js";
import { trySkill } from "./skill-ai.js";
import { helpStep } from "./ally-gimmick.js";
import { allyMode, retreatSpot } from "./tactics.js";
import { advanceTank, rankThreats } from "./tank.js";
import { keepsDistance, midBossLine, uniqueTurn } from "./midboss-ai.js";
import { lurkTurn, puppetTurn, styleTurn } from "./midboss-styles.js";
import { allyMayHit } from "./combo.js";
import { canHitFrom, foesFor, holdsPlace, moveTo, stepAside, stepBack, stepToAttack, supportTarget } from "./ally-fight.js";
import { bossAction } from "./boss-ai.js";
import { lordTurn } from "./lords.js";
import { monsterStats } from "./monster.js";
import { pushEvent } from "./log.js";
import { enchantedAllyTurn, enchantedFoeTurn } from "./enchant.js";
import { allyStyleTurn } from "./ally-styles.js";
import { calmStyle, foeStyleTurn } from "./foe-styles.js";
import { dormantTurn, fleeTurn, holdsAim } from "./traits.js";
import { stopForVinnagiFreeze } from "./vinnagi-combat.js";
import { breakIce, canBreakIce } from "./vinnagi-terrain.js";
/** @typedef {import("./reduce.js").GameState} GameState */
/** @typedef {import("./monster.js").Monster} Monster */
/** @typedef {import("./monster.js").Ally} Ally */
/** @typedef {import("@kit/rng").Rng} Rng */
/** @typedef {import("@kit/grid").Point} Point */
/** 魅了された者の動き方（GD 83 章） */
const MOVES = Object.freeze({ nearest: nearestVisible, stepToward: (/** @type {GameState} */ draft, /** @type {any} */ unit, /** @type {Point} */ goal) => stepToward(draft, unit, goal) });
/**
 * 敵 m の 1 回の行動。眠っていれば残りターンを 1 減らして何もしない。最初から眠っている敵は起きるまで動かない。HP が減ると逃げる敵は逃げる。使えるスキルがあれば使う。離れて撃つ敵は狙える間は寄らない（GD 28 章）。見えているプレイヤーか仲間のうち最も近い相手へ向かって攻撃し、いなければ部屋から部屋へ徘徊する。ぬしは、主人公が部屋の外にいる間は入口をあける（doors.js）。
 * @param {GameState} draft
 * @param {Rng} rng
 * @param {Monster} m
 */
export function enemyTurn(draft, rng, m) {
  if (m.cramped) enlarge(draft, m, m.home !== null); // 狭くて 1 マスのままだった大物（GD 51 章）
  calmStyle(draft, m);
  if (m.stagger === draft.turn) return; // 足払いのひるみ（GD 144 章）。速い敵の 2 回目も動けない
  if (m.sleep > 0) { m.sleep -= 1; return; }
  if (m.ail.sleep > 0) { m.ail.sleep -= 1; return; }
  if (dormantTurn(draft, m)) return;
  if (enchantedFoeTurn(draft, rng, m, MOVES)) return;
  if (m.lair) { if (!lordTurn(draft, rng, m, stepToward) && !trySkill(draft, rng, m)) bossTurn(draft, rng, m, m.lair); return; }
  if (m.home && lurkTurn(draft, m)) return;
  if (m.home && holdOnNotice(draft, m)) return;
  if (m.home && (uniqueTurn(draft, rng, m) || styleTurn(draft, rng, m))) return;
  if (draft.bossRoom && speciesById(m.species).boss && yieldDoor(draft, m, draft.bossRoom)) return;
  if (draft.bossRoom && speciesById(m.species).boss && bossAction(draft, rng, m)) return;
  const open = m.nushi ? roomToOpen(draft, m) : null;
  if (open && leaveDoor(draft, m, open, stepToward) === "moved") return;
  if (foeStyleTurn(draft, rng, m)) return; // 予告の突進・狙撃・点火・構え（GD 164 章）
  if (!m.home && fleeTurn(draft, m)) return;
  if (trySkill(draft, rng, m)) return;
  if (m.home) { guardTurn(draft, rng, m, m.home); return; }
  if (draft.bossRoom && speciesById(m.species).boss) { bossTurn(draft, rng, m, draft.bossRoom, keepOpen(draft, m, roomToOpen(draft, m))); return; }
  if (holdsAim(draft, m)) return;
  const target = tauntedTarget(draft, m, [draft.player, ...draft.allies]); // タンクは狙われやすい（GD 157 章）
  if (target) {
    if (approach(draft, m, target, () => enemyAttack(draft, rng, m, target))) return;
    m.goal = { x: target.x, y: target.y };
  } else if (!m.goal || distance(m, m.goal) === 0) {
    m.goal = randomPointInRoom(rng, (sizeOf(m) > 1 ? roomAt(draft.map, m) : null) ?? rng.pick(roamRooms(draft))); // 大物は通路を通れないので、今の部屋の中を歩く。ほかはボスの部屋へは向かわない（GD 153 章）
  }
  if (!stepToward(draft, m, m.goal, keepOpen(draft, m, open))) m.goal = null;
}
/**
 * 中ボスの猶予（GD 26.5）: 初めて相手が見えたターンから noticeTurns ターンは動かない。気づいたときに頭上の「！」の事実を出す。動かないなら true。
 * @param {GameState} draft
 * @param {Monster} m
 * @returns {boolean}
 */
function holdOnNotice(draft, m) {
  if (m.alert === undefined) {
    if (!nearestVisible(draft, m, [draft.player, ...draft.allies])) return false;
    m.alert = MIDBOSS_PLACE.noticeTurns;
    pushEvent(draft, { kind: "notice", at: centerOf(m), id: m.id });
    midBossLine(draft, m);
  }
  if (m.alert <= 0) return false;
  m.alert -= 1;
  return true;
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
  const nearHome = (p) => distance(p, home) <= MIDBOSS.leash;
  if (target && keepsDistance(m)) return; // ワープする中ボスは自分から寄らず、相手が見えている間は持ち場へも戻らない
  if (target && stepToward(draft, m, target, nearHome)) return;
  if (m.x !== home.x || m.y !== home.y) stepToward(draft, m, home);
}

/**
 * ボスとぬし専用モンスターの 1 回の行動（GD 4・91 章）: 部屋から出ない。見えている相手が隣なら攻撃、部屋の中で近づけるなら近づき、部屋の外にいたら部屋へ戻る。
 * @param {GameState} draft
 * @param {Rng} rng
 * @param {Monster} m
 * @param {import("./dungeon.js").Room} room
 * @param {(p: Point) => boolean} [open] 進んでよいマスか（入口をふさがないため）
 */
function bossTurn(draft, rng, m, room, open = () => true) {
  /** @param {Point} p */
  const inRoom = (p) => cellsOf({ x: p.x, y: p.y, size: m.size }).every((c) => c.x >= room.x && c.x < room.x + room.w && c.y >= room.y && c.y < room.y + room.h);
  const target = nearestVisible(draft, m, [draft.player, ...draft.allies]);
  if (target && approach(draft, m, target, () => enemyAttack(draft, rng, m, target))) return;
  if (target && stepToward(draft, m, target, (p) => inRoom(p) && open(p))) return;
  if (!inRoom(m)) stepToward(draft, m, roomCenter(room));
}

/**
 * 仲間 a（並びの index 番目）の 1 回の行動（GD 15・16・26.6・39 章）。主人公が何をしたターンでも毎ターン動く。眠っていれば何もしない。
 * 作戦と状況（tactics.js の allyMode）で分ける: fallBack は回復スキルがあれば使い、なければ後ろへ下がる。stay は回復だけ使って付いてくる（攻撃しない）。
 * 撤退中に主人公のそばにいるなら、そばのまま敵から遠いマスへ動く（tactics.js の retreatSpot）。follow と fallBack は付いていき、動けなかったとき（道をふさがれた・もう下がれない）だけ隣の敵を攻撃する。fight は次の順（立ち位置は ally-fight.js）:
 * 0. 入口にいるか、後ろの仲間を詰まらせているなら、攻撃を続けられる位置へ 1 歩よける
 * 1. 使えるスキルがあれば使う（skill-ai.js の判断）
 * 2. 隣に敵がいれば攻撃する
 * 3. タンクは前進・交換を試す。その場に残る仲間は直線上の味方越しに援護する
 * 4. 主人公から engageRange 以内に見えている敵がいれば、攻撃できる一番近い空きマスへ回り込む。埋まっていれば援護できるマスへ、それもなければ通り道を空ける
 * 5. それ以外は主人公の通った跡 trail の index 番目のマスへ向かい、真後ろに一列で付いていく
 * @param {GameState} draft
 * @param {Rng} rng
 * @param {Ally} a
 * @param {number} index
 * @returns {import("./ally-fight.js").AllyResult}
 */
export function allyTurn(draft, rng, a, index) {
  if (stopForVinnagiFreeze(draft, a)) return "idle";
  if (a.ail.sleep > 0) { a.ail.sleep -= 1; return "idle"; }
  if (puppetTurn(draft, rng, a, stepToward) || enchantedAllyTurn(draft, rng, a, MOVES)) return "idle";
  const help = helpStep(draft, a);
  if (help && help !== "hold") return moveTo(a, help);
  const mode = help ? "fight" : allyMode(draft, a); // ギミックのために動かない間（GD 105 章）は、その場で戦う
  const adjacent = () => {
    const foes = draft.monsters.filter(m => allyMayHit(m) && canHitFrom(draft, a, [m]));
    return a.role === "tank" ? rankThreats(draft, a, foes)[0] : foes[0];
  };
  if (mode !== "fight") {
    if ((mode === "fallBack" || mode === "stay") && trySkill(draft, rng, a, ["heal"])) return "idle";
    const from = { x: a.x, y: a.y };
    const spot = retreatSpot(draft, a);
    if (spot) moveTo(a, spot);
    else follow(draft, a, index);
    if (mode === "stay" || a.x !== from.x || a.y !== from.y) return "idle";
    const blocker = adjacent();
    if (!blocker) return "idle";
    allyAttack(draft, rng, a, draft.monsters.indexOf(blocker)); // 動けない（ふさがれた・もう下がれない）ときだけ隣の敵を攻撃
    return "acted";
  }
  const aside = help || a.role === "tank" ? null : stepAside(draft, a);
  if (aside) return moveTo(a, aside);
  if (!help && allyStyleTurn(draft, rng, a)) return "acted";
  const behind = help ? null : supportTarget(draft, a);
  if (trySkill(draft, rng, a, undefined, help === "hold", roomAt(draft.map, a) ? null : behind)) return "acted";
  const target = adjacent();
  if (target) { allyAttack(draft, rng, a, draft.monsters.indexOf(target)); return "acted"; }
  if (help) return "idle";
  if (a.role === "tank" && advanceTank(draft, a)) return "moved";
  if (behind) {
    const rate = ALLY_MOVE.supportRate * ALLY_MOVE.supportRows[distance(a, behind) - 2];
    allyAttack(draft, rng, a, draft.monsters.indexOf(behind), rate);
    return "acted";
  }
  if (foesFor(draft, a).length === 0) { follow(draft, a, index); return "idle"; }
  if (a.ail.bind) return "idle"; // 足止め中は動けない
  const toward = stepToAttack(draft, a);
  if (toward) return moveTo(a, toward);
  const ice = draft.vinnagi?.ice.find((p) => canBreakIce(draft, a, p));
  if (ice && breakIce(draft, rng, a, ice)) return "acted";
  const back = stepBack(draft, a);
  if (back) { moveTo(a, back.step); return back.support ? "moved" : "stuck"; }
  if (!holdsPlace(draft, a)) follow(draft, a, index);
  return "stuck";
}

/**
 * 一列の追従: 主人公の通った跡の index 番目（なければ主人公）へ 1 歩。もう着いていれば動かない。跡へ進めなければ主人公へ近づく（隣なら待つ）。
 * @param {GameState} draft
 * @param {Ally} a
 * @param {number} index
 */
function follow(draft, a, index) {
  const spot = draft.trail[index] ?? draft.player;
  if (spot.x === a.x && spot.y === a.y) return;
  if (stepToward(draft, a, spot)) return;
  if (distance(a, draft.player) > 1) stepToward(draft, a, draft.player);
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
    if (best && distance(from, c) >= distance(from, best)) continue;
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
  if (!canReach(draft.map, unit, target)) return false;
  attack();
  return true;
}

/**
 * goal へ 1 歩進む。goal に誰かいても、その手前までの経路で考える。進めなければ（足止め中も）false。
 * @param {GameState} draft
 * @param {Point} unit 書き換える（x, y）
 * @param {Point} goal
 * @param {(next: Point) => boolean} [allow] 進む先を許すか（既定はすべて許す）
 * @returns {boolean}
 */
export function stepToward(draft, unit, goal, allow = () => true) {
  if ((/** @type {{ ail?: { bind: number } }} */ (unit)).ail?.bind) return false; // 足止め中は動けない
  if (sizeOf(unit) > 1) return bigStep(draft, unit, goal, allow);
  const taken = occupancy(draft);
  const path = findPath(unit, goal, {
    canPass: (from, to) => ((to.x === goal.x && to.y === goal.y) || !taken(to)) && canStep(draft.map, from, to),
  });
  if (!path || path.length === 0 || isOccupied(draft, path[0]) || !allow(path[0])) return false;
  unit.x = path[0].x;
  unit.y = path[0].y;
  return true;
}

/**
 * 主人公が部屋の外にいる間、大ボスは入口をふさいでいればどく（ふさぐと中へ入れないため。GD 33・51・100 章）。まだ出会っていない（傷もない）とき・関門で固まったときは、どいたあとその場で待つ。
 * @param {GameState} draft
 * @param {Monster} m
 * @param {import("./dungeon.js").Room} room ボス部屋
 * @returns {boolean} 待つのに番を使ったか
 */
function yieldDoor(draft, m, room) {
  return !m.aloft && !roomAt({ ...draft.map, rooms: [room] }, draft.player) && waitsClear(draft, m, leaveDoor(draft, m, room, stepToward));
}

/** どいた結果で番を使うか @param {GameState} draft @param {Monster} m @param {"clear" | "moved" | "stuck"} left leaveDoor の結果 */
function waitsClear(draft, m, left) {
  const idle = m.locked || (!draft.bossMet && m.hp >= monsterStats(m).hp);
  return left === "moved" || (left === "clear" && idle);
}

/**
 * 4 マスの大物が goal へ 1 歩近づく。体ごと通れる道だけを進み、goal に体を置けなければ（相手が立っている・通路の中など）、届く所のうちいちばん近い所を目指す。
 * @param {GameState} draft
 * @param {import("./body.js").Body} unit
 * @param {import("./body.js").Body} goal
 * @param {(p: Point) => boolean} allow 進んでよいか（左上のマスで調べる）
 * @returns {boolean} 進んだか
 */
function bigStep(draft, unit, goal, allow) {
  const { width, height } = draft.map;
  const size = sizeOf(unit);
  /** @param {Point} from @param {Point} to */
  const canPass = (from, to) => canStepBody(draft.map, { x: from.x, y: from.y, size }, to) && !isBlocked(draft, unit, to) && allow(to);
  const dist = distanceField(unit, { width, height, canPass });
  /** @type {Point} */
  let best = unit;
  let bestRank = Infinity;
  dist.forEach((d, i) => {
    if (d < 0) return;
    const body = { x: i % width, y: Math.floor(i / width), size };
    const exact = body.x === goal.x && body.y === goal.y;
    const rank = exact ? -1 : (canReach(draft.map, body, goal) ? 0 : distance(body, goal)) * width * height + d;
    if (rank < bestRank) { best = body; bestRank = rank; }
  });
  const next = findPath({ x: unit.x, y: unit.y }, { x: best.x, y: best.y }, { canPass })?.[0];
  if (!next) return false;
  unit.x = next.x;
  unit.y = next.y;
  return true;
}
