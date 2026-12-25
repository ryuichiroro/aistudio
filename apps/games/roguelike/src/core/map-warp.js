// 大きい地図の印へのワープ（GD 257 章）: その階で一度着いた、動かない場所（階段・道しるべ・宝箱）のそばへ、仲間ごと飛ぶ。
import { TILE } from "../data/dungeon.js";
import { MAP_WARP_TEXT as T } from "../data/map-warp.js";
import { speciesById } from "../data/monsters.js";
import { freeCellNear } from "./allies.js";
import { covers, distance } from "./body.js";
import { hasFixture } from "./drop.js";
import { pushEvent, pushLog } from "./log.js";
import { canStep, tileAt } from "./map.js";
import { visibleEnemies } from "./walk.js";

/** @typedef {import("./reduce.js").GameState} GameState */
/** @typedef {import("@kit/grid").Point} Point */
/** number は道しるべの番号（ほかは 0） @typedef {{ kind: import("../data/map-warp.js").SpotKind, x: number, y: number, number: number }} MapSpot */

const same = (/** @type {Point} */ a, /** @type {Point} */ b) => a.x === b.x && a.y === b.y;
/** p と周りの 8 マス @param {Point} p @returns {Point[]} */
const around = (p) => [-1, 0, 1].flatMap((dy) => [-1, 0, 1].map((dx) => ({ x: p.x + dx, y: p.y + dy })));

/**
 * 今の大きい地図に印が出ている、行き先になる場所。敵・仲間・落ちているアイテムは入れない。
 * @param {GameState} state
 * @returns {MapSpot[]}
 */
export function mapSpots(state) {
  const { width, tiles } = state.map;
  const seen = (/** @type {Point} */ p) => state.seen[p.y * width + p.x] === 1;
  const stairs = tiles.indexOf(TILE.stairs), at = { x: stairs % width, y: Math.floor(stairs / width) };
  return [
    ...(stairs >= 0 && seen(at) ? [{ kind: /** @type {const} */ ("stairs"), ...at, number: 0 }] : []),
    ...(state.waypoints ?? []).map(({ x, y }, i) => ({ kind: /** @type {const} */ ("waypoint"), x, y, number: i + 1 })),
    ...(state.chests ?? []).filter(seen).map(({ x, y }) => ({ kind: /** @type {const} */ ("chest"), x, y, number: 0 })),
  ];
}

/** 印の名前 @param {MapSpot} spot @returns {string} */
export const spotName = (spot) => T.names[spot.kind](spot.number);

/**
 * 主人公が今いるマスか隣のマスにある場所を、着いた所として覚える（state.reached）。draft を書き換える。
 * @param {GameState} draft
 */
export function noteArrival(draft) {
  const { player, reached = [] } = draft;
  const fresh = around(player).filter((p) => (tileAt(draft.map, p) === TILE.stairs || [draft.waypoints, draft.chests].some((list) => list?.some((o) => same(o, p)))) && !reached.some((r) => same(r, p)));
  if (fresh.length > 0) draft.reached = [...reached, ...fresh];
}

/** 印の隣の、降りられるマス。使うと何かが起きる所と、アイテムのある所は避ける。仲間は一緒に飛ぶので数えない @param {GameState} state @param {Point} spot @returns {Point[]} */
const landings = (state, spot) => around(spot).filter((p) => canStep(state.map, spot, p) && tileAt(state.map, p) !== TILE.stairs
  && !hasFixture(state, p) && !state.items.some((it) => same(it, p)) && !state.monsters.some((m) => covers(m, p)));

/**
 * 大ボス戦が始まってから倒すまで、飛べない理由。それ以外は null。印からのワープと、道しるべへ飛ぶボタン・数字キー（waypoints.js）で共通。
 * @param {GameState} state
 * @returns {string | null}
 */
export const bossFightBlocked = (state) => (state.bossMet && state.monsters.some((m) => speciesById(m.species).boss) ? T.boss : null);

/**
 * at の印のそばへ飛べない理由。飛べるなら null。印のない所は undefined。
 * @param {GameState} state
 * @param {Point} at
 * @returns {string | null | undefined}
 */
export function mapWarpBlocked(state, at) {
  const spot = mapSpots(state).find((s) => same(s, at));
  if (!spot) return undefined;
  if (!state.reached?.some((r) => same(r, spot))) return T.unreached;
  if (distance(spot, state.player) <= 1) return T.near;
  const boss = bossFightBlocked(state);
  if (boss) return boss;
  if (visibleEnemies(state).length > 0) return T.foe;
  if (state.player.ail.bind > 0) return T.bound;
  return landings(state, spot).length > 0 ? null : T.full;
}

/**
 * at の印の隣へ、仲間ごと飛ぶ（mapWarpBlocked が null のときだけ呼ぶ）。降りるマスは乱数で選ぶ（決まった順だと、避けたマスから隠れた敵の居場所が分かる）。draft を書き換える。
 * @param {GameState} draft
 * @param {import("@kit/rng").Rng} rng
 * @param {Point} at
 */
export function warpToSpot(draft, rng, at) {
  const spot = mapSpots(draft).find((s) => same(s, at));
  if (!spot) return;
  const p = draft.player, from = { x: p.x, y: p.y };
  const to = rng.pick(landings(draft, spot));
  pushEvent(draft, { kind: "effect", at: from, effect: "warp" });
  Object.assign(p, { x: to.x, y: to.y });
  const party = draft.allies;
  draft.allies = [];
  for (const a of party) { // 近くに空きがない仲間は、いた所に残る（あとで追いつく）
    const pos = freeCellNear(draft, p) ?? (covers(a, p) ? from : a);
    draft.allies.push({ ...a, x: pos.x, y: pos.y, goal: null, hidden: 0 });
  }
  pushLog(draft, T.done(spotName(spot)));
  pushEvent(draft, { kind: "effect", at: { x: p.x, y: p.y }, effect: "warp" });
}
