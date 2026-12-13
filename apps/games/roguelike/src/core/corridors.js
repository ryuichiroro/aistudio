// 部屋のつなぎ方（GD 53 章）: 近い部屋どうしを木の形につないで全部を連結し、回り道・折れ曲がり・奥に宝のある行き止まりを足す。tiles を書き換える。
import { CORRIDORS, TILE } from "../data/dungeon.js";

/** @typedef {import("@kit/rng").Rng} Rng */
/** @typedef {import("@kit/grid").Point} Point */
/** @typedef {{ width: number, height: number, tiles: number[] }} Grid */
/** @typedef {{ a: number, b: number, w: number }} Edge 点の番号の組と、つなぎにくさ */

/**
 * 点どうしをつなぐ線を選ぶ: 距離に乱数を掛けた重みの最小全域木（必ず全部がつながる）と、近い組から選ぶ回り道。
 * @param {Rng} rng
 * @param {readonly Point[]} points 2 つ以上
 * @returns {{ tree: Edge[], loops: Edge[] }}
 */
export function planLinks(rng, points) {
  /** @type {Edge[]} */
  const all = [];
  for (let a = 0; a < points.length; a++) for (let b = a + 1; b < points.length; b++) {
    const d = Math.abs(points[a].x - points[b].x) + Math.abs(points[a].y - points[b].y);
    all.push({ a, b, w: d * (1 + rng.float() * CORRIDORS.jitter) });
  }
  all.sort((p, q) => p.w - q.w);
  const group = points.map((_, i) => i);
  /** @type {Edge[]} */
  const tree = [];
  for (const e of all) {
    const [from, to] = [group[e.a], group[e.b]];
    if (from === to) continue;
    tree.push(e);
    group.forEach((g, i) => { if (g === from) group[i] = to; });
  }
  /** その部屋から近い順に loopNeighbors 番目までの組か @param {Edge} e @param {number} i */
  const near = (e, i) => all.filter((o) => o.a === i || o.b === i).slice(0, CORRIDORS.loopNeighbors).includes(e);
  const spare = all.filter((e) => !tree.includes(e) && (near(e, e.a) || near(e, e.b)));
  return { tree, loops: rng.shuffle(spare).slice(0, Math.round(points.length * CORRIDORS.loopRate)) };
}

/**
 * from から to へ 1 マス幅の通路を掘る。crooked の割合で途中で 2 回折れ（かぎ形）、ほかは 1 回折れる（L 字）。
 * @param {Rng} rng
 * @param {Grid} map
 * @param {Point} from
 * @param {Point} to
 */
export function digCorridor(rng, map, from, to) {
  const sideways = rng.chance(0.5);
  /** @type {Point[]} */
  let turns;
  if (rng.chance(CORRIDORS.crooked)) {
    const mid = sideways ? between(rng, from.x, to.x) : between(rng, from.y, to.y);
    turns = sideways ? [{ x: mid, y: from.y }, { x: mid, y: to.y }] : [{ x: from.x, y: mid }, { x: to.x, y: mid }];
  } else {
    turns = [sideways ? { x: to.x, y: from.y } : { x: from.x, y: to.y }];
  }
  let at = from;
  for (const next of [...turns, to]) {
    for (let y = Math.min(at.y, next.y); y <= Math.max(at.y, next.y); y++) {
      for (let x = Math.min(at.x, next.x); x <= Math.max(at.x, next.x); x++) map.tiles[y * map.width + x] = TILE.floor;
    }
    at = next;
  }
}

/** @param {Rng} rng @param {number} a @param {number} b */
function between(rng, a, b) {
  return rng.int(Math.min(a, b), Math.max(a, b));
}

/**
 * 岩の中へ行き止まりの通路を掘り、その奥のマスを返す（アイテムを置く。items.js）。数は centers × nookRate。掘れる場所がなければ少なくなる。
 * @param {Rng} rng
 * @param {Grid} map
 * @param {readonly Point[]} centers 部屋の真ん中（ここから掘り始める）
 * @returns {Point[]}
 */
export function digNooks(rng, map, centers) {
  /** @type {Point[]} */
  const ends = [];
  const want = Math.round(centers.length * CORRIDORS.nookRate);
  for (let i = 0; i < CORRIDORS.nookAttempts && ends.length < want; i++) {
    const p = { x: rng.int(3, map.width - 4), y: rng.int(3, map.height - 4) };
    if (floorsAround(map, p, 2) > 0) continue;
    const far = (/** @type {Point} */ c) => Math.abs(c.x - p.x) + Math.abs(c.y - p.y);
    const from = centers.reduce((best, c) => (far(c) < far(best) ? c : best));
    if (far(from) > CORRIDORS.nookReach) continue;
    digCorridor(rng, map, from, p);
    ends.push(p);
  }
  return ends.filter((p) => isDeadEnd(map, p)); // あとから掘った道とつながったものは除く
}

/**
 * 行き止まりの奥か（周りの床が、自分と来た道の 1 マスだけ）。
 * @param {Grid} map
 * @param {Point} p
 * @returns {boolean}
 */
export function isDeadEnd(map, p) {
  return floorsAround(map, p, 1) === 2;
}

/** p の周り r マスの床の数（自分を含む） @param {Grid} map @param {Point} p @param {number} r */
function floorsAround(map, p, r) {
  let n = 0;
  for (let y = p.y - r; y <= p.y + r; y++) for (let x = p.x - r; x <= p.x + r; x++) if (map.tiles[y * map.width + x] !== TILE.wall) n += 1;
  return n;
}
