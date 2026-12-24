// 敵が眠っている間の仲間（GD 250 章）: 起きている敵がいないとき、補助の技が届くマスか、起きたらすぐ戦えるマスへ動いて待つ。眠った敵は攻撃しない。乱数は使わない。
import { distanceField, findPath } from "@kit/pathfinding";
import { CLASS_RULES } from "../data/classes.js";
import { ALLY_MOVE, ALLY_WATCH } from "../data/rules.js";
import { allowed, around, canHitFrom, canShootFrom, isChoke, shotRange, stepTo } from "./ally-fight.js";
import { safeAt } from "./ally-gimmick.js";
import { canReach, covers, distance } from "./body.js";
import { wantsBuff } from "./buffs.js";
import { unitPower } from "./effective.js";
import { canStep, isWalkable } from "./map.js";
import { aimable } from "./midboss-guard.js";
import { KIND_ORDER, canAil, canHex } from "./skill-ai.js";
import { isAiling, slotSkill } from "./skills.js";
import { priority, unsafe } from "./tank.js";
import { canSee, roomAt } from "./vision.js";

/** @typedef {import("./reduce.js").GameState} GameState */
/** @typedef {import("./monster.js").Monster} Monster */
/** @typedef {import("./monster.js").Ally} Ally */
/** @typedef {import("@kit/grid").Point} Point */
/** @typedef {(p: Point) => boolean} Cell */
/** 眠った敵、今のマスから使う技の種類、回復を始める HP の割合 @typedef {{ foes: Monster[], kinds: readonly import("./skill-ai.js").SkillKindOrder[], healBelow: number }} Watch */

/** 攻撃で覚める眠りの敵か @param {Monster} m */
const asleep = (m) => m.ail.sleep > 0;

/**
 * 眠った敵を囲んで待つ間か。戦える範囲（ally-fight.js の foesFor と同じ距離と見え方）に眠った敵がいて、起きている敵が 1 体もいないときだけ。
 * 撤退中と足止め中は null。主人公に届かない強化は、届くマスへ行けるなら kinds から外して後に回す。
 * @param {GameState} state
 * @param {Ally} a
 * @returns {Watch | null}
 */
export function sleepWatch(state, a) {
  if (a.ail.bind > 0 || state.retreat.turns > 0) return null;
  const foes = state.monsters.filter((m) => aimable(m) && inFight(state, a, a, m));
  if (foes.length === 0 || !foes.every(asleep)) return null;
  const hold = ready(a, "buff").some((k) => (k.range ?? 1) > 0 && wantsBuff(state.player, k) && !near(state, a, state.player, k.range ?? 1))
    && buffStep(state, a, foes, walker(state, a, foes)) !== null;
  return { foes, kinds: hold ? KIND_ORDER.filter((k) => k !== "buff") : KIND_ORDER, healBelow: ALLY_WATCH.healBelow[a.role === "support" ? "support" : "normal"] };
}

/**
 * 今のマスから使える技がないときの 1 歩: 回復・治す → 状態異常・弱体 → 強化が届くマス → 起きたらすぐ戦えるマス。
 * @param {GameState} state
 * @param {Ally} a
 * @param {Watch} watch
 * @returns {Point | "stay" | "follow"} stay はもう着いているか、部屋の中で行ける所がない。follow は部屋の外で行ける所がない
 */
export function watchStep(state, a, { foes, healBelow }) {
  const go = walker(state, a, foes);
  return aidStep(state, a, healBelow, go) ?? hinderStep(state, a, foes, go) ?? buffStep(state, a, foes, go) ?? standStep(state, a, foes, go);
}

/** p にいるとき、敵 m が a の戦える範囲にいて見えているか（foesFor と同じ決まり） @param {GameState} state @param {Ally} a @param {Point} p @param {Monster} m */
function inFight(state, a, p, m) {
  return distance(m, a.tactic === "free" ? p : state.player) <= ALLY_MOVE.engageRange && (canSee(state.map, state.player, m) || canSee(state.map, p, m));
}

/** 今使える kind の技 @param {Ally} a @param {string} kind */
function ready(a, kind) {
  return a.useSkills ? a.skills.filter((s) => s.cd === 0).map(slotSkill).filter((k) => k.kind === kind) : [];
}

/** p から相手に range の技が届くか @param {GameState} state @param {Point} p @param {import("./body.js").Body} to @param {number} range */
function near(state, p, to, range) {
  return distance(p, to) <= range && canSee(state.map, p, to);
}

/** @typedef {(cells: readonly Point[], ok: Cell) => Point | null} Walk */

/**
 * ok を満たす、とどまってよいマスへの 1 歩目を返す関数。危ないマスと、眠った敵を見失うマス（見えたり消えたりで行き来しないように）は通らず、主人公の道はほかに行き方がないときだけ通る。
 * @param {GameState} state
 * @param {Ally} a
 * @param {readonly Monster[]} foes
 * @returns {Walk}
 */
function walker(state, a, foes) {
  // 自分を除いて道を決めるので、歩いている間に行き先が変わらない。着いたマスは道に入らず、行き来しない
  const kept = heroWay({ ...state, allies: state.allies.filter((o) => o !== a) }, foes);
  return (cells, ok) => {
    /** @type {Cell} */
    const rest = (p) => ok(p) && mayRest(state, p, kept);
    const pass = (/** @type {boolean} */ clear) => (/** @type {GameState} */ s, /** @type {Ally} */ b, /** @type {Point} */ p) => allowed(s, b, p) && !danger(s, p) && !(clear && inside(kept, p)) && foes.every((m) => inFight(s, a, p, m));
    return stepTo(state, a, cells, rest, undefined, pass(true)) ?? stepTo(state, a, cells, rest, undefined, pass(false));
  };
}

/** @param {readonly Point[]} cells @param {Point} p */
function inside(cells, p) {
  return cells.some((c) => c.x === p.x && c.y === p.y);
}

/** とどまってよいマスか: 主人公の道・通路・入口をふさがず、危なくない @param {GameState} state @param {Point} p @param {readonly Point[]} kept */
function mayRest(state, p, kept) {
  return !inside(kept, p) && !isChoke(state, p) && !plugs(state, p) && !danger(state, p);
}

/** 予告された攻撃の範囲や、敵の糸などのあるマスか（味方の糸と粘液は平気） @param {GameState} state @param {Point} p */
function danger(state, p) {
  return unsafe({ ...state, marks: (state.marks ?? []).filter((k) => !k.ours) }, p) || !safeAt(state, p);
}

/** p に立つと、周りのマスどうしの行き来が切れるか（1 マス幅の通路など） @param {GameState} state @param {Point} p */
function plugs(state, p) {
  const rest = around(p, 1).filter((q) => isWalkable(state.map, q) && canStep(state.map, p, q));
  let edge = rest.splice(0, 1);
  while (edge.length > 0 && rest.length > 0) {
    const next = rest.filter((q) => edge.some((e) => distance(e, q) === 1 && canStep(state.map, e, q)));
    for (const q of next) rest.splice(rest.indexOf(q), 1);
    edge = next;
  }
  return rest.length > 0;
}

/**
 * 主人公が、まだ隣にいない眠った敵それぞれの隣へ行く、いちばん短い道（着くマスを含む）。同じ歩数なら、仲間のいない道を選ぶ。
 * @param {GameState} state
 * @param {readonly Monster[]} foes
 * @returns {Point[]}
 */
function heroWay(state, foes) {
  const { player, map } = state;
  const { width, height } = map;
  /** 仲間とは場所を入れ替われるので、敵だけをよける @param {Point} from @param {Point} to */
  const canPass = (from, to) => canStep(map, from, to) && !state.monsters.some((m) => covers(m, to));
  const field = distanceField(player, { width, height, canPass });
  const steps = (/** @type {Point} */ p) => field[p.y * width + p.x];
  return foes.filter((m) => !canReach(map, player, m)).flatMap((m) => {
    const spots = around(m, 1).filter((p) => canReach(map, p, m) && steps(p) > 0);
    const least = Math.min(...spots.map(steps));
    const ends = spots.filter((p) => steps(p) === least);
    for (const end of ends) {
      const way = findPath(player, end, { canPass: (from, to) => canPass(from, to) && !state.allies.some((o) => covers(o, to)) });
      if (way?.length === least) return way;
    }
    return ends.length > 0 ? findPath(player, ends[0], { canPass }) ?? [] : [];
  });
}

/** 回復か治す技が要る、届かない所の味方へ @param {GameState} state @param {Ally} a @param {number} healBelow @param {Walk} go */
function aidStep(state, a, healBelow, go) {
  const friends = [state.player, ...state.allies.filter((o) => o !== a)];
  const ratio = (/** @type {Ally | import("./reduce.js").Player} */ f) => f.hp / unitPower(state, f).hp;
  const hurt = friends.filter((f) => ratio(f) < healBelow).sort((p, q) => ratio(p) - ratio(q));
  for (const [kind, needy] of /** @type {const} */ ([["heal", hurt], ["cure", friends.filter(isAiling)]])) {
    for (const { range = 1 } of ready(a, kind)) for (const f of needy) {
      const step = go(around(f, range), (p) => near(state, p, f, range));
      if (step) return step;
    }
  }
  return null;
}

/** 状態異常か弱体の技が、まだかかっていない眠った敵に届くマスへ @param {GameState} state @param {Ally} a @param {readonly Monster[]} foes @param {Walk} go */
function hinderStep(state, a, foes, go) {
  for (const skill of [...ready(a, "status"), ...ready(a, "hex")]) {
    const range = skill.range ?? 1;
    const open = foes.filter((m) => (skill.kind === "hex" ? canHex(m) : canAil(m, skill)));
    const step = go(open.flatMap((m) => around(m, range)), (p) => open.some((m) => near(state, p, m, range)));
    if (step) return step;
  }
  return null;
}

/** 強化の技を使える距離で、主人公にも届くマスへ（自分だけの強化は敵との距離だけ） @param {GameState} state @param {Ally} a @param {readonly Monster[]} foes @param {Walk} go */
function buffStep(state, a, foes, go) {
  const { buffWithin } = CLASS_RULES.ai[a.role === "support" ? "support" : "normal"];
  for (const skill of ready(a, "buff").filter((k) => wantsBuff(a, k))) {
    const range = skill.range ?? 1;
    const cells = range > 0 ? around(state.player, range) : foes.flatMap((m) => around(m, buffWithin));
    const step = go(cells, (p) => (range === 0 || near(state, p, state.player, range)) && foes.some((m) => near(state, p, m, buffWithin)));
    if (step) return step;
  }
  return null;
}

/**
 * 起きたらすぐ戦えるマスへ。タンクと近づいて戦う仲間は敵の隣（埋まっていれば、いちばん近い所）。サポート役と遠距離の仲間は、敵から離れた所（撃てる所が先）。
 * @param {GameState} state
 * @param {Ally} a
 * @param {readonly Monster[]} foes
 * @param {Walk} go
 * @returns {Point | "stay" | "follow"}
 */
function standStep(state, a, foes, go) {
  const kept = heroWay(state, foes);
  const settled = mayRest(state, a, kept);
  const gap = (/** @type {Point} */ p) => Math.min(...foes.map((m) => distance(p, m)));
  const back = a.role !== "tank" && (a.role === "support" || (a.useSkills && priority(a) < 2));
  const range = shotRange(a, true);
  const clear = (/** @type {Point} */ p) => gap(p) >= ALLY_WATCH.backGap;
  /** よい順の、待つ所の条件 @type {Cell[]} */
  const wishes = back
    ? [(p) => clear(p) && canShootFrom(state, a, p, foes, range), clear]
    : [(p) => canHitFrom(state, p, foes), ...Array.from({ length: ALLY_MOVE.engageRange - 1 }, (_, i) => (/** @type {Point} */ p) => gap(p) === i + 2)];
  const cells = foes.flatMap((m) => around(m, ALLY_MOVE.engageRange));
  for (const wish of wishes) {
    if (settled && wish(a)) return "stay";
    const step = go(cells, wish);
    if (step) return step;
  }
  return roomAt(state.map, a) ? "stay" : "follow";
}
