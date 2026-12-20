import { createRng } from "@kit/rng";
import { TITLE_DIRECTIONS, TITLE_WALK as T } from "../data/title.js";

/** @typedef {import("@kit/grid").Point} Point */
/** @typedef {typeof TITLE_DIRECTIONS[number]} TitleDirection */
/** @typedef {{ width: number, height: number, downX?: number }} TitleViewport */
/** @typedef {{ top: number, height: number }} TitleBand */
/** @typedef {{ a: Point, b: Point }} Segment */

/** 画面に見えている歩行用の行から、見出しとメニューが占める高さを除く。
 * @param {number} height @param {number} brandBottom
 * @param {{ top: number, bottom: number }} menu @param {{ top: number, bottom: number }} lane */
export function titleWalkBand(height, brandBottom, menu, lane) {
  const menuAbove = menu.top <= lane.top;
  const top = Math.max(0, lane.top, brandBottom, menuAbove ? menu.bottom : 0);
  const bottom = Math.min(height, lane.bottom, menuAbove ? height : menu.top);
  return { top, height: Math.max(0, bottom - top) };
}

/** タイトルの床の1マスの大きさ。駒はこれに actorScale を掛ける。
 * @param {number} width @param {number} height @param {number} bandHeight @param {boolean} compact */
export function titleStageCell(width, height, bandHeight, compact) {
  const preferredHeight = compact ? bandHeight : Math.max(bandHeight, height * T.desktopHeightRatio);
  const limit = compact ? Infinity : bandHeight / (T.pathTop + T.pathBottom + T.clearance);
  const cell = Math.floor(Math.min(width / T.widthCells, preferredHeight / T.heightCells, limit) / T.cellStep) * T.cellStep;
  return Math.max(T.minCell, Math.min(T.maxCell, cell));
}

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
    const facing = dx === 0 ? "s" : dy === 0 ? (dx > 0 ? "e" : "w") : (dx > 0 ? "se" : "sw");
    return { a, dx: dx / span, dy: dy / span, begin, end: length, facing };
  });
  const travel = length + train;
  return { direction, segments, visible: segmentsOf(points), spacing, travel, duration: travel / (cell * T.speed) * 1000 };
}

/** 画面の縁を出入口にし、見出しとメニューの間に作れる道を列挙する。
 * @param {TitleViewport} viewport @param {TitleBand} band @param {number} cell */
export function titleRouteCandidates(viewport, band, cell) {
  const { width, height, downX } = viewport;
  const top = band.top + cell * T.pathTop, bottom = band.top + band.height - cell * T.pathBottom;
  if (bottom <= top) return [];
  const middle = (top + bottom) / 2;
  const reach = Math.min(width / 3, cell * T.turnReach);
  const turn = Math.min((bottom - top) / 4, reach / 3);
  const east = [top, middle, bottom].flatMap(y => {
    const points = [{ x: 0, y }, { x: width, y }];
    return [makeRoute("e", points, viewport, cell), makeRoute("w", points.toReversed(), viewport, cell)];
  });
  const angled = [makeRoute("se", [{ x: 0, y: top }, { x: width, y: bottom }], viewport, cell)];
  const down = downX === undefined ? [] : [makeRoute("s", [{ x: downX, y: 0 }, { x: downX, y: height }], viewport, cell)];
  for (const x of [0, width]) {
    const side = x === 0 ? 1 : -1;
    const inner = x + side * reach, approach = inner - side * turn;
    angled.push(makeRoute("se", [{ x, y: top }, { x: inner, y: middle }, { x, y: bottom }], viewport, cell));
    // 縦に抜ける隙間がなければ、画面の横から入り、下向きに進んでから横へ抜ける。
    if (downX === undefined) {
      down.push(makeRoute("s", [{ x, y: top }, { x: approach, y: top }, { x: inner, y: top + turn },
        { x: inner, y: bottom - turn }, { x: approach, y: bottom }, { x, y: bottom }], viewport, cell));
    }
  }
  return [...east, ...down, ...angled];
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

/** 前回と異なる向きから、離れた道を2本選ぶ。それぞれの出発までの待ち時間も抽選する。
 * @param {ReturnType<typeof titleRouteCandidates>} candidates @param {number} seed @param {number} cell
 * @param {boolean} single @param {readonly (TitleDirection | undefined)[]} previous */
export function chooseTitleRoutes(candidates, seed, cell, single, previous) {
  const rng = createRng(seed);
  const first = rng.shuffle(candidates.filter(route => route.direction !== previous[0]));
  const second = single ? [] : rng.shuffle(candidates.filter(route => route.direction !== previous[1]));
  const pairs = first.flatMap(a => second.filter(b => a.direction !== b.direction &&
    titlePathGap(a.visible, b.visible) >= cell * T.clearance).map(b => [a, b]));
  const selected = pairs.length ? rng.pick(pairs) : first.slice(0, 1);
  const delays = selected.map(() => rng.int(T.minDelayMs, T.maxDelayMs));
  if (delays.length === 2 && delays[0] === delays[1]) delays[1]++;
  return { routes: selected.map((route, i) => ({ ...route, delay: delays[i] })), seed: rng.getState() };
}

/** 隊列の各駒を、先頭からの歩行距離で別々に道へ置く。
 * @param {ReturnType<typeof makeRoute>} route @param {number} progress @param {number} index @param {boolean} [moving] */
export function titlePosition(route, progress, index, moving = true) {
  const last = route.segments[route.segments.length - 1];
  const lead = moving ? progress * route.travel : (route.segments[0].end + last.begin + route.spacing * T.followers) / 2;
  const distance = lead - index * route.spacing;
  const step = route.segments.find(segment => distance <= segment.end) ?? last;
  const across = distance - step.begin;
  return { x: step.a.x + step.dx * across, y: step.a.y + step.dy * across, facing: step.facing };
}
