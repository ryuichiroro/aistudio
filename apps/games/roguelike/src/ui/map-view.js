// ミニマップと全体マップ（GD 11 章）。探索済みのマスと印だけを描く同じ処理を、大きさ違いで使う。描画のみ。
import { belowBossBar } from "../data/board-view.js";
import { currentUiScale, pixelRatio } from "./ui-scale.js";
import { setKeyText } from "./key-text.js";
import { themeKey } from "../data/themes/index.js";
import { MAP_VIEW, THEME, TEXT } from "../data/view.js";
import { PLAY_TEXT } from "../data/play-text.js";
import { TILE } from "../data/dungeon.js";
import { centerOf, sizeOf } from "../core/body.js";
import { speciesById } from "../data/monsters.js";
import { warpBlocked } from "../core/waypoints.js";
import { openWays } from "../core/ways.js";
import { metMidBosses } from "../core/objective.js";
import { createMapLegend, markRows } from "./map-marks.js";
import { mapColors } from "./scenery.js";

/** @typedef {import("../core/reduce.js").GameState} GameState */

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
  /** @param {import("../core/body.js").Body} b @param {string} color @param {number} size マスに対する大きさ @param {import("./map-marks.js").Shape} [shape] */
  const mark = (b, color, size, shape = "square") => {
    const p = centerOf(b);
    const s = Math.max(1, Math.round(cellPx * size * sizeOf(b)));
    ctx.fillStyle = color;
    const [left, top] = [Math.round((p.x + 0.5) * cellPx - s / 2), Math.round((p.y + 0.5) * cellPx - s / 2)];
    for (const r of markRows(shape, s)) ctx.fillRect(left + r.left, top + r.top, r.width, r.height);
  };
  const seenAt = (/** @type {{ x: number, y: number }} */ p) => state.seen[p.y * width + p.x] === 1;
  const stairs = tiles.indexOf(TILE.stairs);
  if (stairs >= 0 && state.seen[stairs] === 1) mark({ x: stairs % width, y: Math.floor(stairs / width) }, colors.stairs, MAP_VIEW.markSize.sign, "down");
  for (const w of openWays(state)) mark(w.at, colors.entrance, MAP_VIEW.markSize.sign, "plus"); // まだ先がある所（GD 217 章）
  if (full) {
    for (const it of state.items) if (seenAt(it)) mark(it, colors.item, MAP_VIEW.markSize.small);
    for (const c of state.chests ?? []) if (seenAt(c)) mark(c, colors.chest, MAP_VIEW.markSize.big); // 宝箱（GD 108 章）
    for (const m of state.monsters) {
      if (m.disguised && seenAt(m)) mark(m, colors.item, MAP_VIEW.markSize.small); // 化けた中ボスはアイテムに見せる
      else if (speciesById(m.species).boss && seenAt(m)) mark(m, colors.guardian, MAP_VIEW.markSize.big);
    }
  }
  for (const m of metMidBosses(state)) mark(m, colors.guardian, MAP_VIEW.markSize.big, "diamond");
  for (const m of state.monsters) if (m.nushi) mark(m, colors.nushi, MAP_VIEW.markSize.big); // ぬしは見ていなくても印（GD 32 章）
  (state.waypoints ?? []).forEach((w, i) => { // 道しるべは見ていなくても印。全体マップでは番号も（GD 53 章）
    mark(w, w.lit ? colors.waypoint : colors.waypointDark, MAP_VIEW.markSize.waypoint);
    if (!full) return;
    ctx.font = `bold ${Math.round(MAP_VIEW.numberPx * pixelRatio())}px ${THEME.font}`;
    Object.assign(ctx, { textAlign: "center", textBaseline: "bottom", lineWidth: 3, strokeStyle: colors.outline, fillStyle: w.lit ? colors.waypoint : colors.player });
    const [x, y] = [(w.x + 0.5) * cellPx, (w.y - 0.6) * cellPx];
    ctx.strokeText(String(i + 1), x, y);
    ctx.fillText(String(i + 1), x, y);
  });
  for (const a of state.allies) mark(a, colors.ally, MAP_VIEW.markSize.big);
  const self = MAP_VIEW.markSize.self; // 自分は二重の丸（GD 217 章）
  mark(state.player, colors.outline, self.rim, "circle");
  mark(state.player, colors.player, self.ring, "circle");
  mark(state.player, colors.outline, self.hole, "circle");
  mark(state.player, colors.player, self.dot, "circle");
}

/**
 * 全体マップの 1 マスの大きさ（CSS px、1 以上の整数）。普段は枠に収まる最大、zoomed ならそれより大きく（はみ出した分は枠の中で動かして見る。GD 61 章）。
 * @param {{ width: number, height: number }} board 盤面の大きさ（CSS px）
 * @param {{ width: number, height: number }} map マス数
 * @param {boolean} zoomed
 * @returns {number}
 */
export function fullCellPx(board, map, zoomed) {
  const fit = Math.max(1, Math.floor(Math.min((board.width * MAP_VIEW.fullWidth) / map.width, (board.height * MAP_VIEW.fullHeight) / map.height)));
  return zoomed ? Math.max(MAP_VIEW.zoomCellPx, Math.round(fit * MAP_VIEW.zoomRate)) : fit;
}

/**
 * 盤面の右上に重ねるミニマップと、盤面いっぱいに重ねる全体マップを作る（どちらも盤面の枠 board の中に置く）。
 * @param {HTMLElement} board
 * @param {{ onOpen: () => void, onClose: () => void, onWarp: (index: number) => void }} handlers ミニマップを押した・閉じた（ボタンか地図の外）・道しるべへ飛ぶボタンを押した
 * @returns {{ update: (state: GameState, open: boolean) => void }} open は全体マップを出すか。地図を押すとその場所を拡大し、もう一度押すと戻る（GD 61 章）
 */
export function createMapViews(board, handlers) {
  const outline = `${MAP_VIEW.framePx}px solid ${MAP_VIEW.colors.frame}`; // 黒い背景でも地図の範囲が分かるように囲む（GD 77 章）
  const mini = document.createElement("canvas");
  Object.assign(mini.style, {
    position: "absolute", right: "4px", top: belowBossBar(4), cursor: "pointer", imageRendering: "pixelated", outline,
    background: MAP_VIEW.colors.background, opacity: String(MAP_VIEW.miniOpacity), borderRadius: `${THEME.radius}px`,
  });
  const fullBox = document.createElement("div");
  Object.assign(fullBox.style, {
    position: "absolute", inset: "0", display: "none", flexDirection: "column", alignItems: "center", justifyContent: "center",
    gap: "6px", background: THEME.overlay, cursor: "pointer", zIndex: "1",
  });
  mini.dataset.map = "mini";
  mini.dataset.choiceSound = "confirm";
  mini.setAttribute("role", "button");
  mini.setAttribute("aria-label", TEXT.mapOpen);
  mini.tabIndex = 0;
  mini.title = TEXT.mapOpen;
  fullBox.dataset.map = "full";
  fullBox.dataset.choiceSound = "cancel";
  const title = document.createElement("div");
  title.style.color = THEME.accent;
  const fullCanvas = document.createElement("canvas");
  fullCanvas.dataset.choiceSound = "cursor";
  fullCanvas.setAttribute("role", "button");
  fullCanvas.tabIndex = 0;
  fullCanvas.style.imageRendering = "pixelated";
  const frame = document.createElement("div"); // 拡大した地図を動かして見る枠
  frame.dataset.choiceSound = "none";
  Object.assign(frame.style, { overflow: "auto", flex: "none", touchAction: "pan-x pan-y", overscrollBehavior: "contain", boxSizing: "border-box", outline, background: MAP_VIEW.colors.background });
  Object.assign(fullCanvas.style, { display: "block" });
  frame.append(fullCanvas);
  const close = document.createElement("button");
  close.type = "button";
  close.dataset.choiceSound = "cancel";
  setKeyText(close, TEXT.mapClose);
  Object.assign(close.style, {
    font: "inherit", color: THEME.text, background: THEME.panel, border: `1px solid ${THEME.border}`, borderRadius: `${THEME.radius}px`, padding: "0 16px", minHeight: "36px", cursor: "pointer",
  });
  const back = document.createElement("button"); // ミニマップのあった場所の戻るボタン。押すと fullBox の click で閉じる（GD 84 章）
  back.type = "button";
  back.dataset.choiceSound = "cancel";
  back.textContent = PLAY_TEXT.mapBack;
  Object.assign(back.style, {
    position: "absolute", right: "4px", top: "4px", zIndex: "1", font: "inherit", color: THEME.text, background: THEME.panel,
    border: `${MAP_VIEW.framePx}px solid ${MAP_VIEW.colors.frame}`, borderRadius: `${THEME.radius}px`, padding: "0 16px", minHeight: "44px", cursor: "pointer",
  });
  const warps = document.createElement("div");
  Object.assign(warps.style, { display: "flex", flexWrap: "wrap", justifyContent: "center", gap: "8px" });
  const legend = createMapLegend();
  fullBox.append(title, frame, legend, warps, close, back);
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
  // 盤面のスワイプ・クリックと取り違えない
  for (const el of [mini, fullBox]) el.addEventListener("pointerdown", (e) => e.stopPropagation());
  mini.addEventListener("click", (e) => { e.stopPropagation(); handlers.onOpen(); });
  fullBox.addEventListener("click", (e) => { e.stopPropagation(); handlers.onClose(); }); // 「閉じる」も同じ
  let zoomed = false;
  /** @type {GameState | null} */
  let last = null;
  const drawFull = () => {
    if (!last) return;
    const { width, height } = last.map;
    const room = { width: board.clientWidth, height: board.clientHeight };
    const css = fullCellPx(room, last.map, zoomed);
    drawMap(fullCanvas, last, Math.max(1, Math.round(css * pixelRatio())), true);
    Object.assign(fullCanvas.style, { width: `${width * css}px`, height: `${height * css}px`, cursor: zoomed ? "zoom-out" : "zoom-in" });
    Object.assign(frame.style, { width: `${Math.min(width * css, Math.floor(room.width * MAP_VIEW.fullWidth))}px`, height: `${Math.min(height * css, Math.floor(room.height * MAP_VIEW.fullHeight))}px` });
    legend.style.display = zoomed ? "none" : "block";
    if (fullBox.scrollHeight > fullBox.clientHeight) legend.style.display = "none"; // 低い画面では、地図とボタンを優先する
    setKeyText(title, zoomed ? TEXT.mapTitleZoomed : TEXT.mapTitle);
    fullCanvas.setAttribute("aria-label", zoomed ? TEXT.mapTitleZoomed : TEXT.mapTitle);
  };
  /** マウスで地図をつかんで動かす（指は枠のスクロールにまかせる） @type {{ x: number, y: number, left: number, top: number, moved: boolean } | null} */
  let drag = null;
  frame.addEventListener("pointerdown", (e) => {
    fullCanvas.dataset.choiceSound = "cursor";
    drag = e.pointerType === "mouse" && zoomed ? { x: e.clientX, y: e.clientY, left: frame.scrollLeft, top: frame.scrollTop, moved: false } : null;
  });
  fullCanvas.addEventListener("keydown", () => { fullCanvas.dataset.choiceSound = "cursor"; drag = null; });
  frame.addEventListener("pointermove", (e) => {
    if (!drag || e.buttons === 0) return;
    const [dx, dy] = [(e.clientX - drag.x) / currentUiScale(), (e.clientY - drag.y) / currentUiScale()];
    if (Math.max(Math.abs(dx), Math.abs(dy)) > MAP_VIEW.dragPx) drag.moved = true;
    if (drag.moved) {
      fullCanvas.dataset.choiceSound = "none";
      frame.scrollTo(drag.left - dx, drag.top - dy);
    }
  });
  frame.addEventListener("click", (e) => {
    e.stopPropagation();
    if (drag?.moved) { fullCanvas.dataset.choiceSound = "cursor"; drag = null; return; }
    if (e.target !== fullCanvas) return; // スクロールバー
    const rect = fullCanvas.getBoundingClientRect();
    const [x, y] = e.detail === 0 ? [0.5, 0.5] : [(e.clientX - rect.left) / rect.width, (e.clientY - rect.top) / rect.height];
    zoomed = !zoomed;
    drawFull();
    if (zoomed) frame.scrollTo(x * fullCanvas.offsetWidth - frame.clientWidth / 2, y * fullCanvas.offsetHeight - frame.clientHeight / 2); // 押した場所を真ん中に
  });
  board.append(mini, fullBox);

  return {
    update(state, open) {
      const ratio = pixelRatio();
      const { width, height } = state.map;
      const miniCss = Math.max(1, Math.min(MAP_VIEW.miniCellPx, Math.floor((board.clientWidth * MAP_VIEW.miniWidthRatio) / width)));
      drawMap(mini, state, Math.max(1, Math.round(miniCss * ratio)), false);
      mini.style.width = `${width * miniCss}px`;
      mini.style.height = `${height * miniCss}px`;
      mini.style.display = open ? "none" : "block";
      fullBox.style.display = open ? "flex" : "none";
      if (!open) { zoomed = false; return; } // 次に開くときは全体から
      showWarps(state);
      last = state;
      drawFull();
    },
  };
}
