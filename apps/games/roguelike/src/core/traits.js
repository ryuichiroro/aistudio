// 敵の行動の特徴（GD 28 章）: 最初は眠っている / 離れて撃つ / HP が減ると逃げる。群れで出るのは出現（monster.js）で決める。数値は data/rules.js の BEHAVIOR。
import { DIRECTIONS, chebyshev, step } from "@kit/grid";
import { speciesById } from "../data/monsters.js";
import { skillById } from "../data/skills.js";
import { BEHAVIOR } from "../data/rules.js";
import { MESSAGES } from "../data/messages.js";
import { canSee } from "./vision.js";
import { canStep } from "./map.js";
import { isOccupied } from "./units.js";
import { inLine } from "./skill-ai.js";
import { monsterName, monsterStats } from "./monster.js";
import { pushEvent, pushLog } from "./log.js";

/** @typedef {import("./reduce.js").GameState} GameState */
/** @typedef {import("./monster.js").Monster} Monster */
/** @typedef {import("@kit/grid").Point} Point */

/**
 * m の相手（主人公と仲間）のうち m から見えているもの。
 * @param {GameState} draft
 * @param {Monster} m
 * @returns {Point[]}
 */
function seenFoes(draft, m) {
  return [draft.player, ...draft.allies].filter((f) => canSee(draft.map, m, f));
}

/**
 * 眠っている敵のターン。見えている相手が wakeRange マス以内に来たか、傷を負っていたら起きる（ログと頭上の「！」。起きたターンは動かない）。
 * 眠っていなければ何もせず false、眠っていた（起きたターンも含む）なら true。
 * @param {GameState} draft
 * @param {Monster} m
 * @returns {boolean}
 */
export function dormantTurn(draft, m) {
  if (!m.dormant) return false;
  const near = seenFoes(draft, m).some((f) => chebyshev(m, f) <= BEHAVIOR.wakeRange);
  if (near || m.hp < monsterStats(m).hp) {
    m.dormant = false;
    pushLog(draft, MESSAGES.wake(monsterName(m)));
    pushEvent(draft, { kind: "notice", at: { x: m.x, y: m.y }, id: m.id });
  }
  return true;
}

/**
 * 離れて撃つ敵（shooter）は、見えている相手を遠距離のスキルで狙える位置にいて隣に相手がいなければ、寄らずにその場で待つ（クールタイム明けに撃つ）。待つなら true。
 * @param {GameState} draft
 * @param {Monster} m
 * @returns {boolean}
 */
export function holdsAim(draft, m) {
  if (speciesById(m.species).trait !== "shooter") return false;
  const ranges = m.skills.map((s) => skillById(s.id)).filter((k) => k.kind === "ranged").map((k) => k.range ?? 1);
  if (ranges.length === 0) return false;
  const range = Math.max(...ranges);
  const foes = [draft.player, ...draft.allies];
  const seen = seenFoes(draft, m);
  if (seen.some((f) => chebyshev(m, f) === 1)) return false;
  return seen.some((f) => inLine(draft, m, /** @type {any} */ (f), range, /** @type {any} */ (foes)));
}

/**
 * HP が減ると逃げる敵（coward）: HP が最大の fleeBelow 以下で相手が見えていれば、見えている相手からいちばん遠ざかる隣のマスへ 1 歩。
 * 初めて逃げたときにログを出す。遠ざかれない（追い詰められた）ときは false（ふつうに戦う）。
 * @param {GameState} draft
 * @param {Monster} m
 * @returns {boolean}
 */
export function fleeTurn(draft, m) {
  if (speciesById(m.species).trait !== "coward" || m.hp > monsterStats(m).hp * BEHAVIOR.fleeBelow || m.ail.bind > 0) return false;
  const seen = seenFoes(draft, m);
  if (seen.length === 0) return false;
  /** @param {Point} p */
  const gap = (p) => Math.min(...seen.map((f) => chebyshev(p, f)));
  let best = null;
  let bestGap = gap(m);
  for (const d of DIRECTIONS) {
    const q = step(m, d);
    if (!canStep(draft.map, m, q) || isOccupied(draft, q)) continue;
    const g = gap(q);
    if (g > bestGap) { best = q; bestGap = g; }
  }
  if (!best) return false;
  if (!m.fled) { m.fled = true; pushLog(draft, MESSAGES.flee(monsterName(m))); }
  m.x = best.x;
  m.y = best.y;
  return true;
}
