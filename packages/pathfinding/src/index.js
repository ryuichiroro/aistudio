// 8 方向グリッドの A* 経路探索。マスの中身は知らず、通れるかは呼び出し側の関数で決める。

/** @typedef {{ x: number, y: number }} Point */

/**
 * @typedef {object} PathOptions
 * @property {(from: Point, to: Point) => boolean} canPass from から隣の to へ 1 歩進めるか（範囲外・壁・斜めの角抜けなどは false）
 * @property {boolean} [straight] 歩数が同じ道のうち、斜めの少ない（ふくらまない）ものを選ぶ（既定 false）
 * @property {number} [maxNodes] 調べるマスの上限（既定 10000）。超えたら到達不能として null
 */

const STEPS = Object.freeze([
  [0, -1], [1, -1], [1, 0], [1, 1], [0, 1], [-1, 1], [-1, 0], [-1, -1],
]);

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
  spare = null; // canPass の中から呼ばれても、作業用の配列を取り合わない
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
 * 使い回す作業用の配列（マスの番号は start を真ん中にした窓の行優先）。run は何回目の探索か、mark が run ならそのマスに g・parent があり、done が run なら調べ終わり、back が run なら goal から逆にたどれる。
 * heap は f・h・追加順・マスの番号の二分ヒープ。
 * @typedef {{ reach: number, run: number, mark: Int32Array, done: Int32Array, back: Int32Array, g: Float64Array, parent: Int32Array, f: number[], h: number[], seq: number[], cell: number[] }} Work
 */

/** @param {number} reach @returns {Work} */
function createWork(reach) {
  const n = (reach * 2 + 1) ** 2;
  return { reach, run: 0, mark: new Int32Array(n), done: new Int32Array(n), back: new Int32Array(n), g: new Float64Array(n), parent: new Int32Array(n), f: [], h: [], seq: [], cell: [] };
}

/** 次の呼び出しで使い回す配列 @type {Work | null} */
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
  const { reach, mark, done, g, parent } = work;
  const extra = straight ? DIAGONAL : 0;
  const side = reach * 2 + 1;
  const left = start.x - reach;
  const top = start.y - reach;
  const run = ++work.run;
  const h = (/** @type {number} */ x, /** @type {number} */ y) => {
    const dx = Math.abs(x - goal.x);
    const dy = Math.abs(y - goal.y);
    return Math.max(dx, dy) + extra * Math.min(dx, dy);
  };
  const first = reach * side + reach;
  work.f.length = work.h.length = work.seq.length = work.cell.length = 0;
  mark[first] = run;
  g[first] = 0;
  parent[first] = -1;
  const back = { queue: /** @type {Point[]} */ ([]), at: 0 };
  let seq = 0;
  push(work, h(start.x, start.y), h(start.x, start.y), seq++, first);
  for (let closed = 0; work.cell.length > 0;) {
    const at = pop(work);
    if (done[at] === run) continue;
    done[at] = run;
    closed += 1;
    if (closed > maxNodes) return null;
    const p = { x: left + (at % side), y: top + Math.floor(at / side) };
    if (p.x === goal.x && p.y === goal.y) return rebuild(work, at, left, top);
    if (CHECKS.includes(closed) && isSealed(work, start, goal, canPass, back, closed)) return null;
    for (const [dx, dy] of STEPS) {
      const next = { x: p.x + dx, y: p.y + dy };
      const i = at + dy * side + dx;
      const inside = next.x >= left && next.y >= top && next.x < left + side && next.y < top + side;
      const cost = g[at] + 1 + (dx !== 0 && dy !== 0 ? extra : 0);
      if (inside && (done[i] === run || (mark[i] === run && g[i] <= cost))) continue;
      if (!canPass(p, next)) continue;
      if (!inside) return undefined;
      mark[i] = run;
      g[i] = cost;
      parent[i] = at;
      const rest = h(next.x, next.y);
      push(work, cost + rest, rest, seq++, i);
    }
  }
  return null;
}

/**
 * goal へ入ってこられるマスを逆にたどる。続きから limit マスまで調べ、尽きても start に届かなければ true（どこまで調べても届かない）。
 * 窓の外へ出る道は、届くかもしれないものとして数える。
 * @param {Work} work
 * @param {Point} start
 * @param {Point} goal
 * @param {PathOptions["canPass"]} canPass
 * @param {{ queue: Point[], at: number }} back 逆にたどったマスと、次に調べる番目（呼ぶたびに進む）
 * @param {number} limit
 */
function isSealed({ reach, run, back: seen }, start, goal, canPass, back, limit) {
  const side = reach * 2 + 1;
  /** start からの差で数えたマスの番号。窓の外は -1 @param {number} x @param {number} y */
  const cell = (x, y) => (Math.abs(x - start.x) > reach || Math.abs(y - start.y) > reach ? -1 : (y - start.y + reach) * side + (x - start.x + reach));
  const home = cell(start.x, start.y);
  if (back.queue.length === 0) {
    const i = cell(goal.x, goal.y);
    if (i < 0) return false;
    seen[i] = run;
    back.queue.push({ x: goal.x, y: goal.y });
  }
  for (; back.at < back.queue.length; back.at++) {
    if (back.at >= limit) return false;
    const to = back.queue[back.at];
    for (const [dx, dy] of STEPS) {
      const i = cell(to.x + dx, to.y + dy);
      if (i >= 0 && seen[i] === run) continue;
      const from = { x: to.x + dx, y: to.y + dy };
      if (!canPass(from, to)) continue;
      if (i < 0 || i === home) { back.at = Infinity; return false; }
      seen[i] = run;
      back.queue.push(from);
    }
  }
  return back.at !== Infinity;
}

/** @param {Work} work @param {number} last @param {number} left @param {number} top @returns {Point[]} */
function rebuild({ parent, reach }, last, left, top) {
  const side = reach * 2 + 1;
  /** @type {Point[]} */
  const path = [];
  for (let i = last; parent[i] >= 0; i = parent[i]) path.push({ x: left + (i % side), y: top + Math.floor(i / side) });
  return path.reverse();
}

/** ヒープの a 番目が b 番目より先か: f → h → 追加順（同点の扱いを固定して結果を決定的にする） @param {Work} w @param {number} a @param {number} b */
function before({ f, h, seq }, a, b) {
  return f[a] !== f[b] ? f[a] < f[b] : h[a] !== h[b] ? h[a] < h[b] : seq[a] < seq[b];
}

/** @param {Work} w @param {number} a @param {number} b */
function swap({ f, h, seq, cell }, a, b) {
  let t = f[a]; f[a] = f[b]; f[b] = t;
  t = h[a]; h[a] = h[b]; h[b] = t;
  t = seq[a]; seq[a] = seq[b]; seq[b] = t;
  t = cell[a]; cell[a] = cell[b]; cell[b] = t;
}

/** @param {Work} w @param {number} f @param {number} h @param {number} seq @param {number} cell */
function push(w, f, h, seq, cell) {
  let i = w.cell.length;
  w.f.push(f); w.h.push(h); w.seq.push(seq); w.cell.push(cell);
  while (i > 0) {
    const up = (i - 1) >> 1;
    if (!before(w, i, up)) return;
    swap(w, i, up);
    i = up;
  }
}

/** いちばん先のものを取り出す（空でないこと） @param {Work} w @returns {number} マスの番号 */
function pop(w) {
  const top = w.cell[0];
  const n = w.cell.length - 1;
  swap(w, 0, n);
  w.f.pop(); w.h.pop(); w.seq.pop(); w.cell.pop();
  for (let i = 0; ;) {
    const l = i * 2 + 1;
    let m = i;
    if (l < n && before(w, l, m)) m = l;
    if (l + 1 < n && before(w, l + 1, m)) m = l + 1;
    if (m === i) return top;
    swap(w, i, m);
    i = m;
  }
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
