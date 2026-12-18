// 仲間が大ボスのギミックを手伝う動き（GD 105 章）: 突風の前に柱の陰へ、突進の通り道からどく、近くの燭台を灯す、隣の卵をつぶす。アシモグリとぬし専用モンスターの予告もよける（GD 139・140 章）。乱数は使わない。
import { DIRECTIONS, step } from "@kit/grid";
import { distanceField, findPath } from "@kit/pathfinding";
import { ALLY_HELP, bossInfo } from "../data/bosses.js";
import { distance } from "./body.js";
import { styleOf } from "./foe-guard.js";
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
 * 作戦が「ついてきて」の仲間と、足止め中の仲間は手伝わない（アシモグリとぬし専用モンスターの予告は、どの作戦でもよける）。
 * @param {GameState} state
 * @param {Ally} a
 * @returns {Point | "hold" | null}
 */
export function helpStep(state, a) {
  if (a.ail.bind > 0) return null;
  const dodge = offTheOmen(state, a);
  if (dodge) return dodge;
  if (!state.bossMet || a.tactic === "follow") return null;
  const boss = state.monsters.find((m) => bossInfo(m.species) !== null);
  if (!boss) return null;
  const shade = galeShelter(state);
  if (shade) return toShelter(state, a, shade);
  const style = bossInfo(boss.species)?.style;
  if (style === "armor" && boss.omen) return offTheTrack(state, a, boss.omen.cells, boss.omen.rocks ?? []);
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
 * アシモグリの飛び出しと、ぬし専用モンスターの予告攻撃: 当たるマスにいれば、打たれるまでに歩いて出られるいちばん近い外のマス（同じ歩数なら主人公に近いほう）へ向かう。
 * すぐ外にいれば、入らないよう動かない。予告がないか、遠いか、間に合わなければ null（いつもどおり戦う）。
 * @param {GameState} state
 * @param {Ally} a
 * @returns {Point | "hold" | null}
 */
function offTheOmen(state, a) {
  /** @type {{ cells: readonly Point[], left: number }[]} left は打たれるまでに動ける回数（今の番を含む） */
  const omens = state.monsters.flatMap((m) => [{ cells: riseCells(state, m), left: 1 }, ...((m.lair || styleOf(m) || m.omen?.at !== undefined) && m.omen ? [{ cells: m.omen.cells, left: m.fuse ?? (m.omen.at !== undefined ? m.omen.at - state.turn + 1 : m.omen.turn - state.turn + 2) }] : [])]);
  const red = (/** @type {Point} */ p) => omens.some((o) => o.cells.some((c) => same(c, p)));
  if (!red(a)) return omens.some((o) => o.cells.some((c) => distance(c, a) <= 1)) ? "hold" : null;
  const left = Math.min(...omens.filter((o) => o.cells.some((c) => same(c, a))).map((o) => o.left));
  const reach = walk(state, a);
  /** @type {Point[]} */
  const exits = [];
  for (let y = a.y - left; y <= a.y + left; y++) for (let x = a.x - left; x <= a.x + left; x++) {
    const p = { x, y };
    if (isWalkable(state.map, p) && !red(p) && !isOccupied(state, p) && reach(p) > 0 && reach(p) <= left) exits.push(p);
  }
  const goal = exits.sort((p, q) => reach(p) - reach(q) || distance(p, state.player) - distance(q, state.player))[0];
  return goal ? stepTo(state, a, goal) : null;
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
