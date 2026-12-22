// キラキラ（GD 41 章）: 色違いのモンスターと、レジェンダリー・エピックのアイテム。盤面（canvas）の光と、カードや持ち物の絵（DOM）に重ねる光。描画のみ。
import { SPARKLE } from "../data/sparkle.js";
import { EPIC_GEAR } from "../data/epic-gear.js";
import { cellHash } from "./scenery.js";

/** @typedef {import("../data/sparkle.js").SparkleKind} SparkleKind */
/** @typedef {{ x: number, y: number, size: number, alpha: number, color: string }} Star x・y はマスに対する割合、size は中心から腕の先まで（ドット） */

/**
 * その時刻に見えている光。それぞれがずれた時刻に、場所を変えながら大きくなって消える。reduced なら瞬かせず、決まった場所に薄く出す。
 * @param {SparkleKind} kind
 * @param {number} seed ずらす元になる数（マスや個体ごと）
 * @param {number} timeMs
 * @param {boolean} reduced 動きを減らす
 * @returns {Star[]}
 */
export function sparkleStars(kind, seed, timeMs, reduced) {
  const { count, colors } = SPARKLE.kinds[kind];
  /** @type {Star[]} */
  const out = [];
  for (let i = 0; i < count; i++) {
    const clock = timeMs + (i * SPARKLE.cycleMs) / count + (cellHash(seed, 0, 3) % SPARKLE.cycleMs);
    const round = reduced ? 0 : Math.floor(clock / SPARKLE.cycleMs);
    const spot = SPARKLE.spots[(cellHash(seed, round, 5) + i * SPARKLE.spotStep) % SPARKLE.spots.length];
    const t = (clock % SPARKLE.cycleMs) / SPARKLE.shineMs;
    if (!reduced && t >= 1) continue;
    const glow = reduced ? SPARKLE.still : Math.sin(t * Math.PI);
    out.push({ x: spot[0], y: spot[1], size: Math.max(1, Math.round(SPARKLE.arm * glow)), alpha: glow, color: colors[i % colors.length] });
  }
  return out;
}

/**
 * マス（か大きな絵）の上に光を描く。
 * @param {CanvasRenderingContext2D} ctx
 * @param {readonly Star[]} stars
 * @param {number} left 絵の左上（デバイスピクセル）
 * @param {number} top
 * @param {number} size 絵の 1 辺
 * @param {number} scale 1 ドットの大きさ
 */
export function drawStars(ctx, stars, left, top, size, scale) {
  for (const s of stars) {
    const x = Math.round(left + s.x * size);
    const y = Math.round(top + s.y * size);
    ctx.globalAlpha = s.alpha;
    ctx.fillStyle = s.color;
    ctx.fillRect(x, y - s.size * scale, scale, (s.size * 2 + 1) * scale);
    ctx.fillRect(x - s.size * scale, y, (s.size * 2 + 1) * scale, scale);
    if (s.size > 1) ctx.fillRect(x - scale, y - scale, scale * 3, scale * 3); // 中を太くして ✦ の形にする（地図の ＋ と取り違えない）
  }
  ctx.globalAlpha = 1;
}

/**
 * アイテムのキラキラの種類（コモン・レアは付けない）。
 * @param {string | undefined} rarity
 * @returns {SparkleKind | null}
 */
export function itemSparkle(rarity) {
  return rarity === "legendary" || rarity === "epic" ? rarity : null;
}

/**
 * DOM の絵に光を重ねる（kind が null ならそのまま返す）。作り直しても瞬きが途切れないよう、ページの時刻に合わせる。
 * @param {HTMLElement} picture
 * @param {SparkleKind | null} kind
 * @returns {HTMLElement}
 */
export function withSparkle(picture, kind) {
  if (!kind) return picture;
  if (kind === "epic") picture.style.filter = EPIC_GEAR.iconGlow; // 赤いオーラ（GD 71 章）
  const { count, colors } = SPARKLE.kinds[kind];
  const wrap = document.createElement("span");
  Object.assign(wrap.style, { position: "relative", display: "inline-flex", flex: "none" });
  wrap.dataset.sparkle = kind;
  wrap.append(picture);
  const still = typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches;
  for (let i = 0; i < count; i++) {
    const [x, y] = SPARKLE.spots[(i * SPARKLE.spotStep) % SPARKLE.spots.length];
    const star = document.createElement("span");
    star.textContent = SPARKLE.mark;
    star.ariaHidden = "true";
    Object.assign(star.style, {
      position: "absolute", left: `${x * 100}%`, top: `${y * 100}%`, transform: "translate(-50%, -50%)", pointerEvents: "none",
      color: colors[i % colors.length], fontSize: SPARKLE.markSize, lineHeight: "1", opacity: still ? String(SPARKLE.still) : "0",
    });
    wrap.append(star);
    if (still || typeof star.animate !== "function") continue;
    const shine = SPARKLE.shineMs / SPARKLE.cycleMs;
    const anim = star.animate([{ opacity: 0, offset: 0 }, { opacity: 1, offset: shine / 2 }, { opacity: 0, offset: shine }, { opacity: 0, offset: 1 }], { duration: SPARKLE.cycleMs, iterations: Infinity });
    anim.currentTime = performance.now() + (i * SPARKLE.cycleMs) / count;
  }
  return wrap;
}
