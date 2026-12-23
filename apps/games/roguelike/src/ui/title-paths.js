import { createRng } from "@kit/rng";
import { TITLE_DIRECTIONS, TITLE_WALK as T } from "../data/title.js";

/** @typedef {import("@kit/grid").Point} Point */
/** @typedef {typeof TITLE_DIRECTIONS[number]} TitleDirection */
/** @typedef {{ width: number, height: number }} TitleViewport */
/** @typedef {{ a: Point, b: Point }} Segment */
/** @typedef {{ left: number, top: number, right: number, bottom: number }} Box */
/** @typedef {ReturnType<typeof makeRoute> & { rest?: number }} TitleRoute */

/** @param {Point[]} points @returns {Segment[]} */
const segmentsOf = points => points.slice(1).map((b, i) => ({ a: points[i], b }));

/** 画面の縁から外へ、境界に垂直な距離で隊列まるごとの余白を取る。
 * @param {Point} edge @param {Point} inside @param {TitleViewport} viewport @param {number} padding */
function outside(edge, inside, viewport, padding) {
  const dx = edge.x - inside.x, dy = edge.y - inside.y;
  const factor = edge.x === 0 || edge.x === viewport.width ? padding / Math.abs(dx) : padding / Math.abs(dy);
  return { x: edge.x + dx * factor, y: edge.y + dy * factor };
}

/** @param {TitleDirection} direction @param {Point[]} points 画面の縁から縁まで
 * @param {TitleViewport} viewport @param {number} cell */
function makeRoute(direction, points, viewport, cell) {
  const spacing = cell * T.gap;
  const train = T.followers * spacing;
  const padding = train + cell * T.edge;
  const start = outside(points[0], points[1], viewport, padding);
  const end = outside(points[points.length - 1], points[points.length - 2], viewport, cell * T.edge);
  let length = 0;
  const segments = segmentsOf([start, ...points, end]).map(({ a, b }) => {
    const dx = b.x - a.x, dy = b.y - a.y, span = Math.hypot(dx, dy);
    const begin = length;
    length += span;
    /** @type {import("@kit/grid").Dir} */
    const facing = dx === 0 ? (dy > 0 ? "s" : "n") : dy === 0 ? (dx > 0 ? "e" : "w") : dy > 0 ? (dx > 0 ? "se" : "sw") : (dx > 0 ? "ne" : "nw");
    return { a, dx: dx / span, dy: dy / span, begin, end: length, facing };
  });
  const travel = length + train;
  return { direction, segments, visible: segmentsOf(points), spacing, travel, duration: travel / (cell * T.speed) * 1000 };
}

/** 画面の縁を出入口にした、全画面の道を抽選する。隊列は文字とメニューの後ろに描くので、どこを通ってもよい。
 * 横・縦・斜めに抜ける道、途中で上下に曲がる道、入った側へ引き返す道を、高さと曲がる場所を変えて routeSets 組作る。
 * @param {TitleViewport} viewport @param {number} cell @param {number} seed */
export function titleRouteCandidates(viewport, cell, seed) {
  const { width, height } = viewport;
  const rng = createRng(seed);
  const pick = (/** @type {number} */ from, /** @type {number} */ to) => from + (to - from) * rng.float();
  const top = cell * T.pathTop, bottom = height - cell * T.pathBottom;
  if (bottom - top < cell * T.clearance) return [];
  const near = Math.min(width / 3, cell * T.turnReach), turn = cell / 2;
  const routes = Array.from({ length: T.routeSets }, () => {
    const a = pick(top, bottom), gap = cell * T.clearance;
    const b = a < (top + bottom) / 2 ? pick(Math.min(a + gap, bottom), bottom) : pick(top, Math.max(a - gap, top));
    const high = Math.min(a, b), low = Math.max(a, b), step = Math.sign(b - a) * turn;
    const x = pick(near, width - near);
    const across = [{ x: 0, y: a }, { x: width, y: a }];
    const bend = [{ x: 0, y: a }, { x: x - turn, y: a }, { x, y: a + step }, { x, y: b - step }, { x: x + turn, y: b }, { x: width, y: b }];
    const loops = [0, width].map(edge => {
      const side = edge === 0 ? -turn : turn;
      return makeRoute("s", [{ x: edge, y: high }, { x: x + side, y: high }, { x, y: high + turn }, { x, y: low - turn }, { x: x + side, y: low }, { x: edge, y: low }], viewport, cell);
    });
    return [
      makeRoute("e", across, viewport, cell), makeRoute("w", across.toReversed(), viewport, cell),
      makeRoute("e", bend, viewport, cell), makeRoute("w", bend.toReversed(), viewport, cell),
      makeRoute("s", [{ x, y: 0 }, { x, y: height }], viewport, cell), ...loops,
      makeRoute("se", [{ x: 0, y: high }, { x: width, y: low }], viewport, cell),
      makeRoute("se", [{ x: 0, y: high }, { x, y: height }], viewport, cell),
      makeRoute("se", [{ x, y: 0 }, { x: width, y: low }], viewport, cell),
    ];
  }).flat();
  // 角をかすめるだけの短い道は、隊列が入りきらないので使わない
  return routes.filter(route => route.visible.reduce((sum, { a, b }) => sum + Math.hypot(b.x - a.x, b.y - a.y), 0) > (T.followers * T.gap + T.clearance) * cell);
}

/** @param {Point} a @param {Point} b @param {Point} p */
const cross = (a, b, p) => (b.x - a.x) * (p.y - a.y) - (b.y - a.y) * (p.x - a.x);

/** @param {Point} p @param {Segment} segment */
function pointGap(p, { a, b }) {
  const dx = b.x - a.x, dy = b.y - a.y;
  const t = Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.y - a.y) * dy) / (dx * dx + dy * dy)));
  return Math.hypot(p.x - a.x - t * dx, p.y - a.y - t * dy);
}

/** 画面内の2本の道の最短距離。交差・接触は0。
 * @param {readonly Segment[]} a @param {readonly Segment[]} b */
export function titlePathGap(a, b) {
  let gap = Infinity;
  for (const p of a) {
    for (const q of b) {
      if (cross(p.a, p.b, q.a) * cross(p.a, p.b, q.b) < 0 && cross(q.a, q.b, p.a) * cross(q.a, q.b, p.b) < 0) return 0;
      gap = Math.min(gap, pointGap(p.a, q), pointGap(p.b, q), pointGap(q.a, p), pointGap(q.b, p));
    }
  }
  return gap;
}

/** 1人の次の道を、前回と異なる向きから選ぶ。歩いている人の道から離れた道があればその中から、なければどれでも。出てくるまでの待ち時間も抽選する。
 * @param {ReturnType<typeof titleRouteCandidates>} candidates @param {number} seed @param {number} cell
 * @param {{ previous?: TitleDirection, others?: readonly (readonly Segment[])[], maxDelayMs?: number }} [options] others はほかの人の画面内の道 */
export function chooseTitleRoute(candidates, seed, cell, { previous, others = [], maxDelayMs = T.maxDelayMs } = {}) {
  const rng = createRng(seed);
  const turned = candidates.filter(route => route.direction !== previous);
  const apart = turned.filter(route => others.every(other => titlePathGap(route.visible, other) >= cell * T.clearance));
  const pool = apart.length ? apart : turned;
  const route = pool.length ? rng.pick(pool) : null;
  return { route, delay: rng.int(0, maxDelayMs), seed: rng.getState() };
}

/** 隊列の各駒を、先頭からの歩行距離で別々に道へ置く。
 * @param {TitleRoute} route rest があれば、止まっているときはその距離に置く @param {number} progress @param {number} index @param {boolean} [moving] */
export function titlePosition(route, progress, index, moving = true) {
  const last = route.segments[route.segments.length - 1];
  const lead = moving ? progress * route.travel : route.rest ?? (route.segments[0].end + last.begin + route.spacing * T.followers) / 2;
  const distance = lead - index * route.spacing;
  const step = route.segments.find(segment => distance <= segment.end) ?? last;
  const across = distance - step.begin;
  return { x: step.a.x + step.dx * across, y: step.a.y + step.dy * across, facing: step.facing };
}

/** 隊列の全員が画面の中にいて、文字とメニューのどれにも重ならないか
 * @param {TitleRoute} route @param {number} progress @param {TitleViewport} viewport @param {number} cell @param {readonly Box[]} blocked @param {boolean} [moving] */
export function titlePartyClear(route, progress, viewport, cell, blocked, moving = true) {
  const side = cell * (0.5 + T.openingMargin), above = cell * (1 + T.openingMargin), below = cell * T.openingMargin;
  return Array.from({ length: T.followers + 1 }, (_, i) => titlePosition(route, progress, i, moving)).every(({ x, y }) =>
    x >= side && x <= viewport.width - side && y >= above && y <= viewport.height - below &&
    blocked.every((b) => x + side <= b.left || x - side >= b.right || y + below <= b.top || y - above >= b.bottom));
}

/** 開いた瞬間から見えている隊列の道と、そのときの進み具合を選ぶ。抽選した道と、床の行ごとに横切る道のうち、隠れずに長く歩ける所があるものから選ぶ。なければ null。
 * @param {TitleViewport} viewport @param {number} cell @param {number} seed @param {readonly Box[]} blocked 文字とメニューの場所
 * @returns {{ route: TitleRoute, progress: number } | null} */
export function openingTitleRoute(viewport, cell, seed, blocked) {
  /** @type {TitleRoute[]} */
  const routes = titleRouteCandidates(viewport, cell, seed);
  const step = cell / 2;
  for (let y = cell * T.pathTop; y <= viewport.height - cell * T.pathBottom; y += step) {
    const across = [{ x: 0, y }, { x: viewport.width, y }];
    routes.push(makeRoute("e", across, viewport, cell), makeRoute("w", across.toReversed(), viewport, cell));
  }
  const open = routes.flatMap((route) => {
    let best = 0, from = 0, run = 0;
    for (let lead = 0; lead <= route.travel; lead += step) {
      run = titlePartyClear(route, lead / route.travel, viewport, cell, blocked) ? run + 1 : 0;
      if (run > best) { best = run; from = lead - (run - 1) * step; }
    }
    return best > 0 ? [{ route: { ...route, rest: from }, progress: from / route.travel, span: best * step }] : [];
  });
  if (open.length === 0) return null;
  const enough = Math.min(cell * T.openingSpan, Math.max(...open.map(({ span }) => span)));
  const { route, progress } = createRng(seed).pick(open.filter(({ span }) => span >= enough));
  return { route, progress };
}
