// 8 方向グリッドの A* 経路探索。マスの中身は知らず、通れるかは呼び出し側の関数で決める。

/** @typedef {{ x: number, y: number }} Point */

/**
 * @typedef {object} PathOptions
 * @property {(from: Point, to: Point) => boolean} canPass from から隣の to へ 1 歩進めるか（範囲外・壁・斜めの角抜けなどは false）。渡す座標は使い回すので、取っておかない
 * @property {boolean} [straight] 歩数が同じ道のうち、斜めの少ない（ふくらまない）ものを選ぶ（既定 false）
 * @property {number} [maxNodes] 調べるマスの上限（既定 10000）。超えたら到達不能として null
 */

const STEPS = Object.freeze([
  [0, -1], [1, -1], [1, 0], [1, 1], [0, 1], [-1, 1], [-1, 0], [-1, -1],
]);
/** STEPS の横と縦（findPath の内側で配列を開かずに引く） */
const DX = STEPS.map(([dx]) => dx);
const DY = STEPS.map(([, dy]) => dy);

/** straight のときに斜めの 1 歩へ足す重み。2 の累乗なので誤差が出ず、1024 歩までは歩数の短さより優先されない */
const DIAGONAL = 1 / 1024;

/**
 * start から goal までの最短経路（1 歩のコストはすべて 1）。結果は start を含まず goal を含む座標の列。
 * start と goal が同じなら []、届かなければ null。同じ入力からは常に同じ経路を返す。
 * goal に何かが居て通れない扱いのときは、canPass で goal だけ通れるようにする。
 * @param {Point} start
 * @param {Point} goal
 * @param {PathOptions} options
 * @returns {Point[] | null}
 */
export function findPath(start, goal, options) {
  if (start.x === goal.x && start.y === goal.y) return [];
  const work = spare ?? createWork(WINDOW);
  spare = null; // canPass の中から呼ばれても、作業用の入れ物を取り合わない
  try {
    for (;;) {
      const path = search(work, start, goal, options);
      if (path !== undefined) return path;
      Object.assign(work, createWork(work.reach * 2)); // 窓からはみ出した: 広げて最初から
    }
  } finally {
    spare = work;
  }
}

/** 作業用の配列が覆う範囲（start から縦横それぞれこのマス数まで） */
const WINDOW = 128;
/** 調べたマスがこの数になるたびに、goal の側が閉じていないかを同じ数まで調べる */
const CHECKS = Object.freeze([16, 64, 256, 1024, 4096]);

/**
 * 使い回す作業用の入れ物（マスの番号は start を真ん中にした窓の行優先）。run は何回目の探索か、mark が run ならそのマスに g・parent があり、done が run なら調べ終わり、seen が run なら goal から逆にたどれる。
 * f・h・cell は追加順の番号で引く。heap はその番号の二分ヒープで、size 個だけが有効。queue は goal から逆にたどったマス（count 個、at が次に調べる番目）。
 * from・to は canPass に渡す座標で、1 マスごとに書き換えて使い回す。
 * @typedef {{ reach: number, run: number, mark: Int32Array, done: Int32Array, seen: Int32Array, g: Float64Array, parent: Int32Array, f: number[], h: number[], cell: number[], heap: number[], size: number, queue: number[], count: number, at: number, from: Point, to: Point }} Work
 */

/** @param {number} reach @returns {Work} */
function createWork(reach) {
  const n = (reach * 2 + 1) ** 2;
  return {
    reach, run: 0, mark: new Int32Array(n), done: new Int32Array(n), seen: new Int32Array(n), g: new Float64Array(n), parent: new Int32Array(n),
    f: [], h: [], cell: [], heap: [], size: 0, queue: [], count: 0, at: 0, from: { x: 0, y: 0 }, to: { x: 0, y: 0 },
  };
}

/** 次の呼び出しで使い回す入れ物 @type {Work | null} */
let spare = null;

/**
 * A* の本体。窓からはみ出したら undefined。
 * @param {Work} work
 * @param {Point} start
 * @param {Point} goal
 * @param {PathOptions} options
 * @returns {Point[] | null | undefined}
 */
function search(work, start, goal, { canPass, straight = false, maxNodes = 10000 }) {
  const { reach, mark, done, g, parent, f, h, cell, from, to } = work;
  const extra = straight ? DIAGONAL : 0;
  const side = reach * 2 + 1;
  const left = start.x - reach;
  const top = start.y - reach;
  const goalX = goal.x - left; // ここから下の col・row・goalX・goalY は、窓の左上から数えたマス
  const goalY = goal.y - top;
  const run = ++work.run;
  const first = reach * side + reach;
  work.size = work.count = work.at = 0;
  mark[first] = run;
  g[first] = 0;
  parent[first] = -1;
  f[0] = h[0] = 0; // start は 1 つだけなので、値は順番に影響しない
  cell[0] = first;
  push(work, 0);
  let seq = 1;
  let check = 0;
  for (let closed = 0; work.size > 0;) {
    const at = cell[pop(work)];
    if (done[at] === run) continue;
    done[at] = run;
    closed += 1;
    if (closed > maxNodes) return null;
    const col = at % side;
    const row = (at - col) / side;
    if (col === goalX && row === goalY) return rebuild(work, at, left, top);
    if (closed === CHECKS[check]) {
      check += 1;
      if (isSealed(work, start, goal, canPass, closed)) return null;
    }
    from.x = left + col;
    from.y = top + row;
    for (let n = 0; n < 8; n++) {
      const nx = col + DX[n];
      const ny = row + DY[n];
      const i = ny * side + nx;
      const inside = nx >= 0 && ny >= 0 && nx < side && ny < side;
      if (inside && done[i] === run) continue;
      const cost = g[at] + 1 + (n % 2 === 1 ? extra : 0); // STEPS の奇数番目が斜め
      if (inside && mark[i] === run && g[i] <= cost) continue;
      to.x = left + nx;
      to.y = top + ny;
      if (!canPass(from, to)) continue;
      if (!inside) return undefined;
      mark[i] = run;
      g[i] = cost;
      parent[i] = at;
      const dx = Math.abs(nx - goalX);
      const dy = Math.abs(ny - goalY);
      const rest = dx > dy ? dx + extra * dy : dy + extra * dx;
      f[seq] = cost + rest;
      h[seq] = rest;
      cell[seq] = i;
      push(work, seq++);
    }
  }
  return null;
}

/**
 * goal へ入ってこられるマスを逆にたどる。前の続きから limit マスまで調べ、尽きても start に届かなければ true（どこまで調べても届かない）。
 * 窓の外へ出る道は、届くかもしれないものとして数える。canPass には work.from・work.to を渡すので、search は呼んだあとに入れ直す。
 * @param {Work} work
 * @param {Point} start
 * @param {Point} goal
 * @param {PathOptions["canPass"]} canPass
 * @param {number} limit
 */
function isSealed(work, start, goal, canPass, limit) {
  const { reach, run, seen, queue, from, to } = work;
  const side = reach * 2 + 1;
  const left = start.x - reach;
  const top = start.y - reach;
  const home = reach * side + reach;
  if (work.count === 0) {
    if (Math.abs(goal.x - start.x) > reach || Math.abs(goal.y - start.y) > reach) return false;
    queue[0] = (goal.y - top) * side + goal.x - left;
    seen[queue[0]] = run;
    work.count = 1;
  }
  for (; work.at < work.count; work.at++) {
    if (work.at >= limit) return false;
    const at = queue[work.at];
    const col = at % side;
    const row = (at - col) / side;
    to.x = left + col;
    to.y = top + row;
    for (let n = 0; n < 8; n++) {
      const nx = col + DX[n];
      const ny = row + DY[n];
      const i = ny * side + nx;
      const inside = nx >= 0 && ny >= 0 && nx < side && ny < side;
      if (inside && seen[i] === run) continue;
      from.x = left + nx;
      from.y = top + ny;
      if (!canPass(from, to)) continue;
      if (!inside || i === home) { work.at = Infinity; return false; }
      seen[i] = run;
      queue[work.count++] = i;
    }
  }
  return work.at !== Infinity;
}

/** @param {Work} work @param {number} last @param {number} left @param {number} top @returns {Point[]} */
function rebuild({ parent, reach }, last, left, top) {
  const side = reach * 2 + 1;
  /** @type {Point[]} */
  const path = [];
  for (let i = last; parent[i] >= 0; i = parent[i]) path.push({ x: left + (i % side), y: top + Math.floor(i / side) });
  return path.reverse();
}

/** 追加順の番号 a が b より先か: f → h → 追加順（同点の扱いを固定して結果を決定的にする） @param {number[]} f @param {number[]} h @param {number} a @param {number} b */
function before(f, h, a, b) {
  return f[a] !== f[b] ? f[a] < f[b] : h[a] !== h[b] ? h[a] < h[b] : a < b;
}

/** @param {Work} w @param {number} seq 追加順の番号（f・h・cell は先に入れておく） */
function push(w, seq) {
  const { heap, f, h } = w;
  let i = w.size++;
  while (i > 0) {
    const up = (i - 1) >> 1;
    if (!before(f, h, seq, heap[up])) break;
    heap[i] = heap[up];
    i = up;
  }
  heap[i] = seq;
}

/** いちばん先のものを取り出す（空でないこと） @param {Work} w @returns {number} 追加順の番号 */
function pop(w) {
  const { heap, f, h } = w;
  const top = heap[0];
  const n = --w.size;
  const last = heap[n];
  let i = 0;
  for (let l = 1; l < n; l = i * 2 + 1) {
    const m = l + 1 < n && before(f, h, heap[l + 1], heap[l]) ? l + 1 : l;
    if (!before(f, h, heap[m], last)) break;
    heap[i] = heap[m];
    i = m;
  }
  heap[i] = last;
  return top;
}

/**
 * start から各マスまでの最短の歩数（8 方向・1 歩 1）。幅優先探索。届かないマスと limit を超えるマスは -1。
 * 結果は行優先の配列（index = y × width + x）。start が範囲外なら全部 -1。
 * @param {Point} start
 * @param {{ width: number, height: number, canPass: (from: Point, to: Point) => boolean, limit?: number, until?: (p: Point) => boolean }} options
 *   canPass は from から隣の to へ 1 歩進めるか（範囲内の to だけで呼ぶ）。limit は調べる歩数の上限（既定は無制限）。
 *   until は、true を返すマスに着いたら、同じ歩数のマスまで調べて打ち切る（いちばん近いものだけ知りたいとき。start では呼ばない）
 * @returns {number[]}
 */
export function distanceField(start, { width, height, canPass, limit = Infinity, until }) {
  const dist = new Array(width * height).fill(-1);
  if (start.x < 0 || start.y < 0 || start.x >= width || start.y >= height) return dist;
  dist[start.y * width + start.x] = 0;
  /** 近い順に並ぶ、調べるマス @type {Point[]} */
  const queue = [start];
  let last = limit;
  for (let n = 0; n < queue.length; n++) {
    const p = queue[n];
    const d = dist[p.y * width + p.x] + 1;
    if (d > last) break;
    for (const [dx, dy] of STEPS) {
      const x = p.x + dx;
      const y = p.y + dy;
      if (x < 0 || y < 0 || x >= width || y >= height || dist[y * width + x] >= 0) continue;
      const q = { x, y };
      if (!canPass(p, q)) continue;
      dist[y * width + x] = d;
      queue.push(q);
      if (until?.(q)) last = Math.min(last, d);
    }
  }
  return dist;
}
