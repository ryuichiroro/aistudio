// 床と壁の描き分け（GD 214 章）: 景色の絵に明暗と境の線を重ね、歩ける床・壁の上の面・部屋の入口を、どの景色でも見分けられるようにする。描画のみ。
import { TILE } from "../data/dungeon.js";
import { ENTRANCE_MARK, GROUND } from "../data/first-steps.js";
import { foundEntrances } from "../core/entrances.js";

/** @typedef {import("../core/reduce.js").GameState} GameState */
/** @typedef {"floor" | "wallTop" | "wallFace"} Ground */

/**
 * マスの見え方。床と通れない飾りは floor、南が（見たことのある）床の壁は手前の面 wallFace、ほかの壁は上の面 wallTop。
 * @param {Pick<GameState, "map" | "seen">} state
 * @param {number} x @param {number} y
 * @returns {Ground}
 */
export function groundAt({ map, seen }, x, y) {
  if (map.tiles[y * map.width + x] !== TILE.wall) return "floor";
  const south = (y + 1) * map.width + x;
  return y + 1 < map.height && seen[south] === 1 && map.tiles[south] !== TILE.wall ? "wallFace" : "wallTop";
}

/**
 * 1 マスの絵の上に、明暗と、床なら壁との境の線を重ねる。
 * @param {CanvasRenderingContext2D} ctx
 * @param {GameState} state
 * @param {number} x @param {number} y
 * @param {number} cell 1 マスの大きさ（デバイスピクセル） @param {number} scale 1 ドットの大きさ
 */
export function drawGround(ctx, state, x, y, cell, scale) {
  const kind = groundAt(state, x, y);
  if (kind === "wallFace") return;
  /** @param {{ color: string, alpha: number }} look @param {number} left @param {number} top @param {number} w @param {number} h */
  const fill = (look, left, top, w, h) => {
    ctx.globalAlpha = look.alpha;
    ctx.fillStyle = look.color;
    ctx.fillRect(x * cell + left, y * cell + top, w, h);
  };
  fill(kind === "floor" ? GROUND.floor : GROUND.wallTop, 0, 0, cell, cell);
  if (kind === "floor") {
    const { map, seen } = state;
    const wall = (/** @type {number} */ dx, /** @type {number} */ dy) => { const i = (y + dy) * map.width + x + dx; return seen[i] === 1 && map.tiles[i] === TILE.wall; };
    const line = GROUND.edge.size * scale;
    if (wall(0, -1)) fill(GROUND.shade, 0, 0, cell, GROUND.shade.size * scale);
    if (wall(0, 1)) fill(GROUND.edge, 0, cell - line, cell, line);
    if (wall(-1, 0)) fill(GROUND.edge, 0, 0, line, cell);
    if (wall(1, 0)) fill(GROUND.edge, cell - line, 0, line, cell);
  }
  ctx.globalAlpha = 1;
}

/**
 * 見つけた入口の両脇に柱を、まだ通っていない入口には進む向きの矢印を描く。
 * @param {CanvasRenderingContext2D} ctx
 * @param {GameState} state
 * @param {number} cell @param {number} scale drawGround と同じ
 */
export function drawEntrances(ctx, state, cell, scale) {
  const { post, postLength, postWidth, arrow, rim, arrowSize } = ENTRANCE_MARK;
  for (const { cells, at, out, open, toward } of foundEntrances(state)) {
    const across = out.x === 0;
    const [w, h] = (across ? [postWidth, postLength] : [postLength, postWidth]).map((n) => n * scale);
    const [first, last] = [cells[0], cells[cells.length - 1]];
    const middle = (cell - postLength * scale) / 2;
    for (const [c, end] of /** @type {const} */ ([[first, 0], [last, cell - postWidth * scale]])) {
      const [left, top] = across ? [end, middle] : [middle, end];
      ctx.fillStyle = rim;
      ctx.fillRect(c.x * cell + left - scale, c.y * cell + top - scale, w + scale * 2, h + scale * 2);
      ctx.fillStyle = post;
      ctx.fillRect(c.x * cell + left, c.y * cell + top, w, h);
    }
    if (!open) continue;
    const [cx, cy] = [(at.x + 0.5) * cell, (at.y + 0.5) * cell];
    const r = (arrowSize * scale) / 2;
    ctx.beginPath(); // 先が toward を向く三角
    ctx.moveTo(cx + toward.x * r, cy + toward.y * r);
    ctx.lineTo(cx - toward.x * r + toward.y * r, cy - toward.y * r + toward.x * r);
    ctx.lineTo(cx - toward.x * r - toward.y * r, cy - toward.y * r - toward.x * r);
    ctx.closePath();
    ctx.lineWidth = scale * 2;
    ctx.strokeStyle = rim;
    ctx.stroke();
    ctx.fillStyle = arrow;
    ctx.fill();
  }
}
