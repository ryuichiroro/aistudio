// 敵と仲間の行動（GD 7・15 章）。共通部分: 見えている相手から最も近いものを選び、隣なら攻撃、でなければ @kit/pathfinding で近づく。
import { chebyshev } from "@kit/grid";
import { findPath } from "@kit/pathfinding";
import { ALLY_MOVE, MIDBOSS, MIDBOSS_PLACE } from "../data/rules.js";
import { randomPointInRoom, roomCenter } from "./dungeon.js";
import { speciesById } from "../data/monsters.js";
import { canStep } from "./map.js";
import { canSee } from "./vision.js";
import { isOccupied } from "./units.js";
import { allyAttack, enemyAttack } from "./actions.js";
import { trySkill } from "./skill-ai.js";
import { allyMode } from "./tactics.js";
import { keepsDistance, midBossLine, uniqueTurn } from "./midboss-ai.js";
import { lurkTurn, puppetTurn, styleTurn } from "./midboss-styles.js";
import { aimable } from "./midboss-guard.js";
import { bossAction } from "./boss-ai.js";
import { pushEvent } from "./log.js";
import { dormantTurn, fleeTurn, holdsAim } from "./traits.js";

/** @typedef {import("./reduce.js").GameState} GameState */
/** @typedef {import("./monster.js").Monster} Monster */
/** @typedef {import("./monster.js").Ally} Ally */
/** @typedef {import("@kit/rng").Rng} Rng */
/** @typedef {import("@kit/grid").Point} Point */

/**
 * 敵 m の 1 回の行動。眠っていれば残りターンを 1 減らして何もしない。最初から眠っている敵は起きるまで動かない。HP が減ると逃げる敵は逃げる。使えるスキルがあれば使う。離れて撃つ敵は狙える間は寄らない（GD 28 章）。見えているプレイヤーか仲間のうち最も近い相手へ向かって攻撃し、いなければ部屋から部屋へ徘徊する。
 * @param {GameState} draft
 * @param {Rng} rng
 * @param {Monster} m
 */
export function enemyTurn(draft, rng, m) {
  if (m.sleep > 0) { m.sleep -= 1; return; }
  if (m.ail.sleep > 0) { m.ail.sleep -= 1; return; }
  if (dormantTurn(draft, m)) return;
  if (m.home && lurkTurn(draft, m)) return;
  if (m.home && holdOnNotice(draft, m)) return;
  if (m.home && (uniqueTurn(draft, rng, m) || styleTurn(draft, rng, m))) return;
  if (draft.bossRoom && speciesById(m.species).boss && bossAction(draft, rng, m)) return;
  if (!m.home && fleeTurn(draft, m)) return;
  if (trySkill(draft, rng, m)) return;
  if (m.home) { guardTurn(draft, rng, m, m.home); return; }
  if (draft.bossRoom && speciesById(m.species).boss) { bossTurn(draft, rng, m, draft.bossRoom); return; }
  if (holdsAim(draft, m)) return;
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
 * 中ボスの猶予（GD 26.5）: 初めて相手が見えたターンから noticeTurns ターンは動かない。気づいたときに頭上の「！」の事実を出す。動かないなら true。
 * @param {GameState} draft
 * @param {Monster} m
 * @returns {boolean}
 */
function holdOnNotice(draft, m) {
  if (m.alert === undefined) {
    if (!nearestVisible(draft, m, [draft.player, ...draft.allies])) return false;
    m.alert = MIDBOSS_PLACE.noticeTurns;
    pushEvent(draft, { kind: "notice", at: { x: m.x, y: m.y }, id: m.id });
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
  const nearHome = (p) => chebyshev(p, home) <= MIDBOSS.leash;
  if (target && keepsDistance(m)) return; // ワープする中ボスは自分から寄らず、相手が見えている間は持ち場へも戻らない
  if (target && stepToward(draft, m, target, nearHome)) return;
  if (m.x !== home.x || m.y !== home.y) stepToward(draft, m, home);
}

/**
 * ボスの 1 回の行動（GD 4 章）: ボス部屋から出ない。見えている相手が隣なら攻撃、部屋の中で近づけるなら近づき、部屋の外にいたら部屋へ戻る。
 * @param {GameState} draft
 * @param {Rng} rng
 * @param {Monster} m
 * @param {import("./dungeon.js").Room} room
 */
function bossTurn(draft, rng, m, room) {
  /** @param {Point} p */
  const inRoom = (p) => p.x >= room.x && p.x < room.x + room.w && p.y >= room.y && p.y < room.y + room.h;
  const target = nearestVisible(draft, m, [draft.player, ...draft.allies]);
  if (target && approach(draft, m, target, () => enemyAttack(draft, rng, m, target))) return;
  if (target && stepToward(draft, m, target, inRoom)) return;
  if (!inRoom(m)) stepToward(draft, m, roomCenter(room));
}

/**
 * 仲間 a（並びの index 番目）の 1 回の行動（GD 15・16・26.6 章）。主人公が何をしたターンでも毎ターン動く。眠っていれば何もしない。
 * 作戦と状況（tactics.js の allyMode）で分ける: fallBack は回復スキルがあれば使い、なければ後ろへ下がる。stay は回復だけ使って付いてくる（攻撃しない）。
 * follow と fallBack は付いていき、動けなかったとき（道をふさがれた・もう下がれない）だけ隣の敵を攻撃する。fight は次の順:
 * 0. 使えるスキルがあれば使う（skill-ai.js の判断）
 * 1. 隣に敵がいれば攻撃する
 * 2. 前の味方（主人公か仲間）1 体越しの直線 2 マス先に敵がいれば、後ろから援護する（威力は supportRate 倍）
 * 3. 主人公から engageRange 以内に、自分か主人公から見えている敵がいれば、主人公から chaseLeash を超えない範囲で近づく
 * 4. それ以外（近づけないときも）は主人公の通った跡 trail の index 番目のマスへ向かい、真後ろに一列で付いていく
 * @param {GameState} draft
 * @param {Rng} rng
 * @param {Ally} a
 * @param {number} index
 */
export function allyTurn(draft, rng, a, index) {
  if (a.ail.sleep > 0) { a.ail.sleep -= 1; return; }
  if (puppetTurn(draft, rng, a, stepToward)) return;
  const mode = allyMode(draft, a);
  const adjacent = draft.monsters.find((m) => aimable(m) && chebyshev(a, m) === 1 && canStep(draft.map, a, m));
  if (mode !== "fight") {
    if ((mode === "fallBack" || mode === "stay") && trySkill(draft, rng, a, ["heal"])) return;
    const from = { x: a.x, y: a.y };
    follow(draft, a, index);
    if (mode === "stay" || a.x !== from.x || a.y !== from.y) return;
    const blocker = draft.monsters.find((m) => aimable(m) && chebyshev(a, m) === 1 && canStep(draft.map, a, m));
    if (blocker) allyAttack(draft, rng, a, draft.monsters.indexOf(blocker)); // 動けない（ふさがれた・もう下がれない）ときだけ隣の敵を攻撃
    return;
  }
  if (trySkill(draft, rng, a)) return;
  const player = draft.player;
  if (adjacent) { allyAttack(draft, rng, a, draft.monsters.indexOf(adjacent)); return; }
  const behind = supportTarget(draft, a);
  if (behind) { allyAttack(draft, rng, a, draft.monsters.indexOf(behind), ALLY_MOVE.supportRate); return; }
  const foe = foeFor(draft, a);
  /** @param {Point} p */
  const leashed = (p) => a.tactic === "free" || chebyshev(p, player) <= ALLY_MOVE.chaseLeash; // 自由に戦うなら離れても追う
  if (foe && stepToward(draft, a, foe, leashed)) return;
  follow(draft, a, index);
}

/**
 * 仲間 a が戦う敵: 主人公から engageRange 以内（作戦が「自由に戦う」なら a から）で、a か主人公から見えているもののうち a に最も近いもの。いなければ null。
 * @param {GameState} draft
 * @param {Ally} a
 * @returns {Monster | null}
 */
export function foeFor(draft, a) {
  const center = a.tactic === "free" ? a : draft.player;
  const near = draft.monsters.filter((m) => aimable(m) && chebyshev(m, center) <= ALLY_MOVE.engageRange
    && (canSee(draft.map, a, m) || canSee(draft.map, draft.player, m)));
  return near.reduce((/** @type {Monster | null} */ best, m) => (!best || chebyshev(a, m) < chebyshev(a, best) ? m : best), null);
}

/**
 * 後ろからの援護で狙える敵: a から直線（縦・横・斜め）で 2 マス先にいて、間のマスに味方（主人公か仲間）が 1 体だけいる敵。なければ null。
 * @param {GameState} draft
 * @param {Point} a
 * @returns {Monster | null}
 */
export function supportTarget(draft, a) {
  for (const m of draft.monsters.filter(aimable)) {
    const dx = m.x - a.x;
    const dy = m.y - a.y;
    if (Math.max(Math.abs(dx), Math.abs(dy)) !== 2 || (dx !== 0 && Math.abs(dx) !== 2) || (dy !== 0 && Math.abs(dy) !== 2)) continue;
    const mid = { x: a.x + dx / 2, y: a.y + dy / 2 };
    const friend = (mid.x === draft.player.x && mid.y === draft.player.y) || draft.allies.some((o) => o.x === mid.x && o.y === mid.y);
    if (friend && canStep(draft.map, a, mid) && canStep(draft.map, mid, m)) return m;
  }
  return null;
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
  if (chebyshev(a, draft.player) > 1) stepToward(draft, a, draft.player);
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
 * goal へ 1 歩進む。goal に誰かいても、その手前までの経路で考える。進めなければ（足止め中も）false。
 * @param {GameState} draft
 * @param {Point} unit 書き換える（x, y）
 * @param {Point} goal
 * @param {(next: Point) => boolean} [allow] 進む先を許すか（既定はすべて許す）
 * @returns {boolean}
 */
export function stepToward(draft, unit, goal, allow = () => true) {
  if ((/** @type {{ ail?: { bind: number } }} */ (unit)).ail?.bind) return false; // 足止め中は動けない
  const path = findPath(unit, goal, {
    canPass: (from, to) => canStep(draft.map, from, to) && ((to.x === goal.x && to.y === goal.y) || !isOccupied(draft, to)),
  });
  if (!path || path.length === 0 || isOccupied(draft, path[0]) || !allow(path[0])) return false;
  unit.x = path[0].x;
  unit.y = path[0].y;
  return true;
}
