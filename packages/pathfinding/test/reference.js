// 突き合わせの基準: 速くする前の素直な実装。速い版の結果がこれと完全に同じことを index.test.js で確かめる。使うのはテストだけ。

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
  const { canPass, straight = false, maxNodes = 10000 } = options;
  const extra = straight ? DIAGONAL : 0;
  if (start.x === goal.x && start.y === goal.y) return [];
  /** @param {Point} p */
  const key = (p) => `${p.x},${p.y}`;
  /** @param {Point} p */
  const h = (p) => {
    const dx = Math.abs(p.x - goal.x);
    const dy = Math.abs(p.y - goal.y);
    return Math.max(dx, dy) + extra * Math.min(dx, dy);
  };

  /** @type {Map<string, { p: Point, g: number, parent: string | null }>} */
  const nodes = new Map([[key(start), { p: start, g: 0, parent: null }]]);
  const closed = new Set();
  const open = createHeap();
  let seq = 0;
  open.push({ f: h(start), h: h(start), seq: seq++, k: key(start) });

  while (open.size() > 0) {
    const { k } = /** @type {HeapItem} */ (open.pop());
    if (closed.has(k)) continue;
    closed.add(k);
    if (closed.size > maxNodes) return null;
    const node = /** @type {{ p: Point, g: number, parent: string | null }} */ (nodes.get(k));
    if (node.p.x === goal.x && node.p.y === goal.y) return rebuild(nodes, k);
    for (const [dx, dy] of STEPS) {
      const next = { x: node.p.x + dx, y: node.p.y + dy };
      const nk = key(next);
      if (closed.has(nk) || !canPass(node.p, next)) continue;
      const g = node.g + 1 + (dx !== 0 && dy !== 0 ? extra : 0);
      const known = nodes.get(nk);
      if (known && known.g <= g) continue;
      nodes.set(nk, { p: next, g, parent: k });
      open.push({ f: g + h(next), h: h(next), seq: seq++, k: nk });
    }
  }
  return null;
}

/**
 * @param {Map<string, { p: Point, parent: string | null }>} nodes
 * @param {string} last
 * @returns {Point[]}
 */
function rebuild(nodes, last) {
  /** @type {Point[]} */
  const path = [];
  /** @type {string | null} */
  let k = last;
  while (k !== null) {
    const node = /** @type {{ p: Point, parent: string | null }} */ (nodes.get(k));
    if (node.parent === null) break;
    path.push({ x: node.p.x, y: node.p.y });
    k = node.parent;
  }
  return path.reverse();
}

/** @typedef {{ f: number, h: number, seq: number, k: string }} HeapItem */

/**
 * f → h → 追加順 の小さい順に取り出す二分ヒープ（同点の扱いを固定して結果を決定的にする）。
 */
function createHeap() {
  /** @type {HeapItem[]} */
  const items = [];
  /** @param {HeapItem} a @param {HeapItem} b */
  const less = (a, b) => a.f - b.f || a.h - b.h || a.seq - b.seq;
  /** @param {number} i @param {number} j */
  const swap = (i, j) => { [items[i], items[j]] = [items[j], items[i]]; };
  return {
    size: () => items.length,
    /** @param {HeapItem} item */
    push(item) {
      items.push(item);
      for (let i = items.length - 1; i > 0;) {
        const parent = (i - 1) >> 1;
        if (less(items[parent], items[i]) <= 0) break;
        swap(i, parent);
        i = parent;
      }
    },
    pop() {
      const top = items[0];
      const last = items.pop();
      if (items.length > 0 && last) {
        items[0] = last;
        for (let i = 0; ;) {
          const l = i * 2 + 1;
          const r = l + 1;
          let m = i;
          if (l < items.length && less(items[l], items[m]) < 0) m = l;
          if (r < items.length && less(items[r], items[m]) < 0) m = r;
          if (m === i) break;
          swap(i, m);
          i = m;
        }
      }
      return top;
    },
  };
}

/**
 * start から各マスまでの最短の歩数（8 方向・1 歩 1）。幅優先探索。届かないマスと limit を超えるマスは -1。
 * 結果は行優先の配列（index = y × width + x）。start が範囲外なら全部 -1。
 * @param {Point} start
 * @param {{ width: number, height: number, canPass: (from: Point, to: Point) => boolean, limit?: number }} options
 *   canPass は from から隣の to へ 1 歩進めるか（範囲内の to だけで呼ぶ）。limit は調べる歩数の上限（既定は無制限）
 * @returns {number[]}
 */
export function distanceField(start, { width, height, canPass, limit = Infinity }) {
  const dist = new Array(width * height).fill(-1);
  if (start.x < 0 || start.y < 0 || start.x >= width || start.y >= height) return dist;
  dist[start.y * width + start.x] = 0;
  /** @type {Point[]} */
  let frontier = [start];
  for (let d = 1; frontier.length > 0 && d <= limit; d++) {
    /** @type {Point[]} */
    const next = [];
    for (const p of frontier) {
      for (const [dx, dy] of STEPS) {
        const q = { x: p.x + dx, y: p.y + dy };
        if (q.x < 0 || q.y < 0 || q.x >= width || q.y >= height) continue;
        const i = q.y * width + q.x;
        if (dist[i] >= 0 || !canPass(p, q)) continue;
        dist[i] = d;
        next.push(q);
      }
    }
    frontier = next;
  }
  return dist;
}
