// 仲間が大ボスのギミックを手伝う動き（GD 105 章）: 突風の前に柱の陰へ、突進の通り道からどく、近くの燭台を灯す、隣の卵をつぶす。アシモグリとぬし専用モンスターの予告もよける（GD 139・140 章）。乱数は使わない。
import { DIRECTIONS, step } from "@kit/grid";
import { distanceField, findPath } from "@kit/pathfinding";
import { ALLY_HELP, bossInfo } from "../data/bosses.js";
import { uniqueMidBoss } from "../data/midbosses.js";
import { distance } from "./body.js";
import { canStep, isWalkable } from "./map.js";
import { riseCells } from "./midboss-burrow.js";
import { galeShelter } from "./pillars.js";
import { allyMode } from "./tactics.js";
import { isOccupied } from "./units.js";

/** @typedef {import("./reduce.js").GameState} GameState */
/** @typedef {import("./monster.js").Ally} Ally */
/** @typedef {import("@kit/grid").Point} Point */

const same = (/** @type {Point} */ a, /** @type {Point} */ b) => a.x === b.x && a.y === b.y;

/**
 * 仲間 a がギミックのために次に踏むマス。"hold" なら今のマスを離れない（攻撃はしてよい）。null ならいつもの動き。
 * 作戦が「ついてきて」の仲間と、足止め中の仲間は手伝わない（赤く光る予告は、どの作戦でもよける。GD 216 章）。
 * @param {GameState} state
 * @param {Ally} a
 * @returns {Point | "hold" | null}
 */
export function helpStep(state, a) {
  if (a.ail.bind > 0) return null;
  const boss = state.monsters.find((m) => bossInfo(m.species) !== null);
  const style = boss && bossInfo(boss.species)?.style;
  const dodge = offTheOmen(state, a, style === "armor" ? boss : undefined);
  if (dodge) return dodge;
  if (boss?.omen && style === "armor") return offTheTrack(state, a, boss.omen.cells, boss.omen.rocks ?? []);
  if (!state.bossMet || a.tactic === "follow") return null;
  if (!boss) return null;
  const shade = galeShelter(state);
  if (shade) return toShelter(state, a, shade);
  if (allyMode(state, a) !== "fight") return null;
  if (style === "brood") return DIRECTIONS.map((d) => step(a, d)).find((p) => (state.marks ?? []).some((k) => k.kind === "egg" && same(k, p)) && free(state, a, p)) ?? null;
  if (style === "dark" && boss.locked) return toCandle(state, a);
  return null;
}

/**
 * 柱の陰へ向かう 1 歩。もういれば動かない。主人公にいちばん近い陰は、主人公がまだ入っていなければ空けておく（ほかに行ける陰がないときは使う）。
 * @param {GameState} state
 * @param {Ally} a
 * @param {readonly Point[]} shade
 * @returns {Point | "hold" | null}
 */
function toShelter(state, a, shade) {
  const { player } = state;
  const kept = shade.some((c) => same(c, player)) ? null : shade.filter((c) => !isOccupied(state, c)).sort((p, q) => distance(p, player) - distance(q, player))[0] ?? null;
  if (shade.some((c) => same(c, a))) return "hold"; // 主人公が踏み込めば場所が入れ替わるので、どかなくてよい
  const reach = walk(state, a);
  const open = shade.filter((c) => !isOccupied(state, c) && reach(c) > 0).sort((p, q) => Number(kept !== null && same(p, kept)) - Number(kept !== null && same(q, kept)) || reach(p) - reach(q));
  return open.length > 0 ? stepTo(state, a, open[0]) : null;
}

/**
 * 突進の通り道か岩の落ちるマスにいれば、隣の空いた外のマスへ。外にいれば、入らないよう動かない。通り道にいて外へ出られなければ、突進よりはましな岩のマスへ（GD 115 章）。
 * @param {GameState} state
 * @param {Ally} a
 * @param {readonly Point[]} cells 通り道と岩のマス
 * @param {readonly Point[]} rocks そのうち岩のマス
 * @returns {Point | "hold" | null}
 */
function offTheTrack(state, a, cells, rocks) {
  const inside = (/** @type {Point} */ p) => cells.some((c) => same(c, p));
  if (!inside(a)) return "hold";
  const rocky = (/** @type {Point} */ p) => rocks.some((c) => same(c, p));
  const exits = DIRECTIONS.map((d) => step(a, d)).filter((p) => free(state, a, p));
  return exits.find((p) => !inside(p)) ?? (rocky(a) ? "hold" : exits.find(rocky) ?? null);
}

/**
 * 赤く光る予告（敵・中ボス・大ボス・ぬし専用モンスターすべて。鎧のボスの突進は offTheTrack）: 当たるマスにいれば、打たれるまでに歩いて出られるいちばん近い外のマスへ向かう。
 * 同じ歩数なら、ほかの仲間が逃げ込みにくくならないほう、太鼓の次の音からも出やすいほう、主人公に近いほうの順。すぐ外にいれば、入らないよう動かない（次の音から出にくい所なら、先にずれる）。予告がないか、遠いか、間に合わなければ null（いつもどおり戦う）。
 * @param {GameState} state
 * @param {Ally} a
 * @param {import("./monster.js").Monster} [skip] 予告を数えない敵
 * @returns {Point | "hold" | null}
 */
function offTheOmen(state, a, skip) {
  /** @type {{ cells: readonly Point[], left: number }[]} left は打たれるまでに動ける回数（今の番を含む） */
  const omens = state.monsters.filter((m) => m !== skip).flatMap((m) => [{ cells: riseCells(state, m), left: 1 }, ...(m.omen ? [{ cells: m.omen.cells, left: m.fuse ?? (m.omen.at !== undefined ? m.omen.at - state.turn + 1 : m.omen.turn - state.turn + 2) }] : [])]);
  const red = (/** @type {Point} */ p) => omens.some((o) => o.cells.some((c) => same(c, p)));
  const ways = nextWays(state, a);
  if (!red(a)) return (ways && shiftFor(state, a, ways, red)) ?? (omens.some((o) => o.cells.some((c) => distance(c, a) <= 1)) ? "hold" : null);
  const left = Math.min(...omens.filter((o) => o.cells.some((c) => same(c, a))).map((o) => o.left));
  const reach = walk(state, a);
  /** @type {Point[]} */
  const exits = [];
  for (let y = a.y - left; y <= a.y + left; y++) for (let x = a.x - left; x <= a.x + left; x++) {
    const p = { x, y };
    if (isWalkable(state.map, p) && !red(p) && !isOccupied(state, p) && reach(p) > 0 && reach(p) <= left) exits.push(p);
  }
  const rivals = state.allies.filter((o) => o !== a && o.ail.bind === 0 && o.ail.sleep === 0 && red(o));
  const wanted = (/** @type {Point} */ p) => rivals.filter((o) => distance(o, p) === 1 && canStep(state.map, o, p)).length;
  const goal = exits.sort((p, q) => reach(p) - reach(q) || wanted(p) - wanted(q) || (ways ? ways(q) - ways(p) : 0) || distance(p, state.player) - distance(q, state.player))[0];
  return goal ? stepTo(state, a, goal) : null;
}

/**
 * 太鼓の中ボスが近くの輪を予告している間、続けて鳴る遠くの輪（2〜range マス）から 1 歩で出られる空きマスの数を返す関数。輪の外なら DIRECTIONS の数。続く予告がなければ null。
 * @param {GameState} state
 * @param {Ally} a
 * @returns {((p: Point) => number) | null}
 */
function nextWays(state, a) {
  const m = state.monsters.find((o) => o.omen?.then === "again");
  if (!m) return null;
  const far = uniqueMidBoss(m.species)?.range ?? 0;
  const hit = (/** @type {Point} */ p) => distance(p, m) >= 2 && distance(p, m) <= far;
  return (p) => (hit(p) ? DIRECTIONS.map((d) => step(p, d)).filter((q) => canStep(state.map, p, q) && !hit(q) && (same(q, a) || !isOccupied(state, q))).length : DIRECTIONS.length);
}

/**
 * 次の輪から出る道が 1 つ以下の所にいるなら、道の多い隣の赤くないマスへ先にずれる。ずれなくてよいか、よい所がなければ null。
 * @param {GameState} state
 * @param {Ally} a
 * @param {(p: Point) => number} ways
 * @param {(p: Point) => boolean} red
 * @returns {Point | null}
 */
function shiftFor(state, a, ways, red) {
  if (ways(a) > 1) return null;
  const better = DIRECTIONS.map((d) => step(a, d)).filter((p) => free(state, a, p) && !red(p) && ways(p) > ways(a));
  return better.sort((p, q) => ways(q) - ways(p) || distance(p, state.player) - distance(q, state.player))[0] ?? null;
}

/**
 * p にいても安全か: 赤く光っておらず、突風の前なら柱の陰。
 * @param {GameState} state
 * @param {Point} p
 * @returns {boolean}
 */
export function safeAt(state, p) {
  const shade = galeShelter(state);
  return (!shade || shade.some((c) => same(c, p))) && !state.monsters.some((m) => [...riseCells(state, m), ...(m.omen?.cells ?? [])].some((c) => same(c, p)));
}

/**
 * 守りが固い間、消えた燭台へ candleRange 歩以内のいちばん近い仲間 1 体だけが灯しに行く。主人公のほうが近い燭台は任せる。
 * @param {GameState} state
 * @param {Ally} a
 * @returns {Point | null}
 */
function toCandle(state, a) {
  /** @type {{ ally: Ally, candle: Point, steps: number } | null} */
  let best = null;
  for (const ally of state.allies) {
    if (ally.tactic === "follow" || ally.ail.bind > 0 || ally.ail.sleep > 0 || allyMode(state, ally) !== "fight") continue;
    const reach = walk(state, ally);
    for (const c of state.candles) {
      const steps = c.lit || isOccupied(state, c) ? -1 : reach(c);
      if (steps <= 0 || steps > ALLY_HELP.candleRange || distance(state.player, c) < steps) continue;
      if (!best || steps < best.steps) best = { ally, candle: c, steps };
    }
  }
  return best && best.ally === a ? stepTo(state, a, best.candle) : null;
}

/**
 * a が歩いて行ける歩数を返す関数（ほかの駒のいるマスは通らない。行けなければ負）。
 * @param {GameState} state
 * @param {Ally} a
 * @returns {(p: Point) => number}
 */
function walk(state, a) {
  const { width, height } = state.map;
  const field = distanceField(a, { width, height, canPass: (p, q) => canStep(state.map, p, q) && !isOccupied(state, q), limit: ALLY_HELP.walkLimit });
  return (p) => field[p.y * width + p.x];
}

/**
 * goal への道の次の 1 歩（なければ null）。
 * @param {GameState} state
 * @param {Ally} a
 * @param {Point} goal
 * @returns {Point | null}
 */
function stepTo(state, a, goal) {
  const path = findPath({ x: a.x, y: a.y }, goal, { canPass: (p, q) => canStep(state.map, p, q) && !isOccupied(state, q) });
  return path?.[0] ?? null;
}

/** @param {GameState} state @param {Ally} a @param {Point} p */
function free(state, a, p) {
  return canStep(state.map, a, p) && !isOccupied(state, p);
}
