// 演出の曲線。どれも純粋関数で、t は 0（始まり）〜 1（終わり）の経過の割合。

/**
 * 始めた時刻 start から長さ duration（同じ単位）の演出の経過の割合。0〜1 に収める。duration が 0 以下なら 1。
 * @param {number} start
 * @param {number} duration
 * @param {number} now
 * @returns {number}
 */
export function progress(start, duration, now) {
  if (!(duration > 0)) return 1;
  return Math.min(1, Math.max(0, (now - start) / duration));
}

/**
 * 減速する補間（2 次）。
 * @param {number} t
 * @returns {number}
 */
export function easeOut(t) {
  return 1 - (1 - t) * (1 - t);
}

/**
 * 画面揺れのずれ。振れ幅 amplitude から終わりに向かって 0 に減る。frequency は全体での往復の回数。
 * @param {number} t
 * @param {number} amplitude
 * @param {number} [frequency]
 * @returns {{ x: number, y: number }}
 */
export function shakeOffset(t, amplitude, frequency = 6) {
  if (t >= 1) return { x: 0, y: 0 };
  const a = amplitude * (1 - t);
  const phase = t * frequency * 2 * Math.PI;
  return { x: a * Math.sin(phase), y: a * Math.sin(phase * 1.7 + 1) * 0.6 };
}

/**
 * フラッシュの不透明度。peak から直線で 0 へ。
 * @param {number} t
 * @param {number} peak 0〜1
 * @returns {number}
 */
export function flashAlpha(t, peak) {
  return t >= 1 ? 0 : peak * (1 - t);
}

/**
 * 点滅が「点いている」か。全体を times 回の点灯と消灯に等分する（times = 1 なら前半だけ点く）。終わったら false。
 * @param {number} t
 * @param {number} times
 * @returns {boolean}
 */
export function blinkOn(t, times) {
  if (t >= 1 || times < 1) return false;
  return Math.floor(t * times * 2) % 2 === 0;
}

/**
 * 踏み込んで戻るずれ。向き (dx, dy) へ最大 distance 進み、半分で折り返して戻る。
 * @param {number} t
 * @param {number} dx
 * @param {number} dy
 * @param {number} distance
 * @returns {{ x: number, y: number }}
 */
export function lungeOffset(t, dx, dy, distance) {
  const len = Math.hypot(dx, dy) || 1;
  const d = t >= 1 ? 0 : distance * Math.sin(Math.PI * t);
  return { x: (dx / len) * d, y: (dy / len) * d };
}

/**
 * 数字のポップアップ。rise だけ上へ浮かび（dy は負）、後半 fadeFrom 以降で消えていく。
 * @param {number} t
 * @param {number} rise
 * @param {number} [fadeFrom] 0〜1
 * @returns {{ dy: number, alpha: number }}
 */
export function popupState(t, rise, fadeFrom = 0.6) {
  const alpha = t >= 1 ? 0 : t <= fadeFrom ? 1 : 1 - (t - fadeFrom) / (1 - fadeFrom);
  return { dy: -rise * easeOut(t), alpha };
}

/**
 * 見た目のための小さな乱数（0 以上 1 未満）。seed が同じなら同じ並び。
 * @param {number} seed
 * @returns {() => number}
 */
function noise(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let r = Math.imul(s ^ (s >>> 15), 1 | s);
    r ^= r + Math.imul(r ^ (r >>> 7), 61 | r);
    return ((r ^ (r >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * 飛び散るパーティクル。seed が同じなら同じ散り方。中心からの位置（distance まで）・不透明度・大きさの割合。
 * @param {number} seed 整数
 * @param {number} count
 * @param {number} t
 * @param {number} distance
 * @returns {{ x: number, y: number, alpha: number, size: number }[]}
 */
export function particles(seed, count, t, distance) {
  const out = [];
  const next = noise(seed);
  const e = easeOut(t);
  for (let i = 0; i < count; i++) {
    const angle = ((i + next() * 0.8) / count) * 2 * Math.PI;
    const reach = distance * (0.5 + next() * 0.5) * e;
    out.push({ x: Math.cos(angle) * reach, y: Math.sin(angle) * reach, alpha: t >= 1 ? 0 : 1 - t, size: 1 - t * 0.6 });
  }
  return out;
}

/**
 * 向きのあるしぶき。(dx, dy) の向きを中心に左右約 50 度へ吹き出し、下へ落ちながら後半で消える。向きが 0 なら全方向。seed が同じなら同じ散り方。
 * @param {number} seed 整数
 * @param {number} count
 * @param {number} t
 * @param {number} dx
 * @param {number} dy
 * @param {number} distance いちばん遠くまで飛ぶ長さ
 * @returns {{ x: number, y: number, alpha: number, size: number }[]}
 */
export function spray(seed, count, t, dx, dy, distance) {
  const next = noise(seed);
  const aimed = dx !== 0 || dy !== 0;
  const center = Math.atan2(dy, dx);
  const e = easeOut(Math.min(1, t * 1.6));
  return Array.from({ length: count }, () => {
    const angle = center + (next() - 0.5) * (aimed ? 1.8 : Math.PI * 2);
    const reach = distance * (0.25 + next() * 0.75);
    const size = 0.6 + next() * 0.8;
    return { x: Math.cos(angle) * reach * e, y: Math.sin(angle) * reach * e + distance * 0.35 * t * t, alpha: t >= 1 ? 0 : Math.min(1, (1 - t) * 2), size };
  });
}

/**
 * 光るエフェクト（レベルアップなど）。広がる半径の割合と不透明度。
 * @param {number} t
 * @returns {{ radius: number, alpha: number }}
 */
export function glowState(t) {
  return { radius: easeOut(t), alpha: t >= 1 ? 0 : Math.sin(Math.PI * t) };
}
