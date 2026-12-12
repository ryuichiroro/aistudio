// ミニマップと全体マップ（GD 11 章）。探索済みのマスと印だけを描く同じ処理を、大きさ違いで使う。描画のみ。
import { setKeyText } from "./key-text.js";
import { themeKey } from "../data/themes/index.js";
import { MAP_VIEW, THEME, TEXT } from "../data/view.js";
import { TILE } from "../data/dungeon.js";
import { centerOf, sizeOf } from "../core/body.js";
import { speciesById } from "../data/monsters.js";
import { warpBlocked } from "../core/waypoints.js";
import { mapColors } from "./scenery.js";

/** @typedef {import("../core/reduce.js").GameState} GameState */

/**
 * 地図に印を出す中ボス: 主人公が実際に見たもの（metTurn がある。化けている間は見たことにならない）。倒せば state から消えるので印も消える。
 * @param {GameState} state
 * @returns {import("../core/monster.js").Monster[]}
 */
export function metMidBosses(state) {
  return state.monsters.filter((m) => m.home !== null && m.metTurn !== undefined && !m.disguised);
}

/**
 * 既知のマスと印を canvas に描く。1 マス cellPx（デバイスピクセル）。full なら見つけたアイテムと大ボスの印も描く。
 * 中ボスの印は、実際に見てから（metMidBosses）倒すまで。予兆が出ても場所は分からない（GD 35.3）。
 * @param {HTMLCanvasElement} canvas
 * @param {GameState} state
 * @param {number} cellPx 1 以上の整数
 * @param {boolean} full
 */
export function drawMap(canvas, state, cellPx, full) {
  const { width, height, tiles } = state.map;
  if (canvas.width !== width * cellPx || canvas.height !== height * cellPx) {
    canvas.width = width * cellPx;
    canvas.height = height * cellPx;
  }
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  const colors = MAP_VIEW.colors;
  const ground = mapColors(themeKey(state.theme, state.look)); // 床・壁は景色の色（GD 22.2）
  for (let i = 0; i < tiles.length; i++) {
    if (state.seen[i] !== 1) continue;
    ctx.fillStyle = tiles[i] === TILE.wall ? ground.wall : ground.floor;
    ctx.fillRect((i % width) * cellPx, Math.floor(i / width) * cellPx, cellPx, cellPx);
  }
  /** @param {import("../core/body.js").Body} b @param {string} color @param {number} size マスに対する大きさ */
  const mark = (b, color, size) => {
    const p = centerOf(b);
    const s = Math.max(1, Math.round(cellPx * size * sizeOf(b)));
    ctx.fillStyle = color;
    ctx.fillRect(Math.round((p.x + 0.5) * cellPx - s / 2), Math.round((p.y + 0.5) * cellPx - s / 2), s, s);
  };
  const seenAt = (/** @type {{ x: number, y: number }} */ p) => state.seen[p.y * width + p.x] === 1;
  const stairs = tiles.indexOf(TILE.stairs);
  if (stairs >= 0 && state.seen[stairs] === 1) mark({ x: stairs % width, y: Math.floor(stairs / width) }, colors.stairs, MAP_VIEW.markSize.big);
  if (full) {
    for (const it of state.items) if (seenAt(it)) mark(it, colors.item, MAP_VIEW.markSize.small);
    for (const m of state.monsters) {
      if (m.disguised && seenAt(m)) mark(m, colors.item, MAP_VIEW.markSize.small); // 化けた中ボスはアイテムに見せる
      else if (speciesById(m.species).boss && seenAt(m)) mark(m, colors.guardian, MAP_VIEW.markSize.big);
    }
  }
  for (const m of metMidBosses(state)) mark(m, colors.guardian, MAP_VIEW.markSize.big);
  for (const m of state.monsters) if (m.nushi) mark(m, colors.nushi, MAP_VIEW.markSize.big); // ぬしは見ていなくても印（GD 32 章）
  (state.waypoints ?? []).forEach((w, i) => { // 道しるべは見ていなくても印。全体マップでは番号も（GD 53 章）
    mark(w, w.lit ? colors.waypoint : colors.waypointDark, MAP_VIEW.markSize.waypoint);
    if (!full) return;
    ctx.font = `bold ${Math.round(MAP_VIEW.numberPx * (globalThis.devicePixelRatio || 1))}px ${THEME.font}`;
    Object.assign(ctx, { textAlign: "center", textBaseline: "bottom", lineWidth: 3, strokeStyle: colors.outline, fillStyle: w.lit ? colors.waypoint : colors.player });
    const [x, y] = [(w.x + 0.5) * cellPx, (w.y - 0.6) * cellPx];
    ctx.strokeText(String(i + 1), x, y);
    ctx.fillText(String(i + 1), x, y);
  });
  for (const a of state.allies) mark(a, colors.ally, MAP_VIEW.markSize.big);
  mark(state.player, colors.player, MAP_VIEW.markSize.big);
}

/**
 * 盤面の右上に重ねるミニマップと、盤面いっぱいに重ねる全体マップを作る（どちらも盤面の枠 board の中に置く）。
 * @param {HTMLElement} board
 * @param {{ onClose: () => void, onWarp: (index: number) => void }} handlers 全体マップをクリックした・道しるべへ飛ぶボタンを押した
 * @returns {{ update: (state: GameState, open: boolean) => void }} open は全体マップを出すか
 */
export function createMapViews(board, handlers) {
  const mini = document.createElement("canvas");
  Object.assign(mini.style, {
    position: "absolute", right: "4px", top: "4px", pointerEvents: "none", imageRendering: "pixelated",
    background: MAP_VIEW.colors.background, opacity: String(MAP_VIEW.miniOpacity), borderRadius: `${THEME.radius}px`,
  });
  const fullBox = document.createElement("div");
  Object.assign(fullBox.style, {
    position: "absolute", inset: "0", display: "none", flexDirection: "column", alignItems: "center", justifyContent: "center",
    gap: "6px", background: THEME.overlay, cursor: "pointer", zIndex: "1",
  });
  fullBox.dataset.map = "full";
  const title = document.createElement("div");
  setKeyText(title, TEXT.mapTitle);
  title.style.color = THEME.accent;
  const fullCanvas = document.createElement("canvas");
  fullCanvas.style.imageRendering = "pixelated";
  const warps = document.createElement("div");
  Object.assign(warps.style, { display: "flex", flexWrap: "wrap", justifyContent: "center", gap: "8px" });
  fullBox.append(title, fullCanvas, warps);
  let shown = "";
  /** 道しるべへ飛ぶボタン。飛べないものは灰色で理由つき @param {GameState} state */
  const showWarps = (state) => {
    const reasons = (state.waypoints ?? []).map((_, i) => warpBlocked(state, i));
    const used = (state.waypoints ?? []).map((w) => w.used === true);
    const key = JSON.stringify([reasons, used]);
    if (key === shown) return; // 描き直しのたびに作り替えると、押している途中のボタンが消える
    shown = key;
    warps.replaceChildren(...reasons.map((why, i) => {
      const b = document.createElement("button");
      b.type = "button";
      b.setAttribute("aria-disabled", String(why !== null)); // disabled にすると、押したときに地図のほうが閉じる
      const label = document.createElement("div");
      setKeyText(label, TEXT.mapWarp(i + 1, used[i]));
      const note = document.createElement("div");
      note.textContent = why ?? "";
      note.style.fontSize = "0.85em";
      b.append(label, note);
      Object.assign(b.style, {
        font: "inherit", color: why ? THEME.muted : THEME.text, background: THEME.panel, border: `1px solid ${why ? THEME.border : THEME.accent}`,
        borderRadius: `${THEME.radius}px`, padding: "6px 12px", minHeight: "44px", cursor: why ? "not-allowed" : "pointer",
      });
      b.addEventListener("click", (e) => { e.stopPropagation(); handlers.onWarp(i); });
      return b;
    }));
  };
  fullBox.addEventListener("click", (e) => { e.stopPropagation(); handlers.onClose(); });
  board.append(mini, fullBox);

  return {
    update(state, open) {
      const ratio = window.devicePixelRatio || 1;
      const { width, height } = state.map;
      const miniCss = Math.max(1, Math.min(MAP_VIEW.miniCellPx, Math.floor((board.clientWidth * MAP_VIEW.miniWidthRatio) / width)));
      drawMap(mini, state, Math.max(1, Math.round(miniCss * ratio)), false);
      mini.style.width = `${width * miniCss}px`;
      mini.style.height = `${height * miniCss}px`;
      mini.style.display = open ? "none" : "block";
      fullBox.style.display = open ? "flex" : "none";
      if (!open) return;
      showWarps(state);
      const fullCss = Math.max(1, Math.floor(Math.min((board.clientWidth * 0.95) / width, (board.clientHeight * 0.75) / height)));
      drawMap(fullCanvas, state, Math.max(1, Math.round(fullCss * ratio)), true);
      fullCanvas.style.width = `${width * fullCss}px`;
      fullCanvas.style.height = `${height * fullCss}px`;
    },
  };
}
