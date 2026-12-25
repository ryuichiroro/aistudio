// ミニマップと全体マップ（GD 11 章）。探索済みのマスと印だけを描く同じ処理を、大きさ違いで使う。描画のみ。
import { createButton, setLine } from "./button.js";
import { WINDOW, WINDOW_TEXT, Z } from "../data/design.js";
import { BOSS_BAR_INSET } from "../data/board-view.js";
import { pixelRatio } from "./ui-scale.js";
import { setKeyText } from "./key-text.js";
import { themeKey } from "../data/themes/index.js";
import { MAP_SIGNS, MAP_VIEW } from "../data/map-view.js";
import { THEME, TEXT } from "../data/view.js";
import { TILE } from "../data/dungeon.js";
import { chartedBossRoom } from "../core/objective.js";
import { warpBlocked } from "../core/waypoints.js";
import { createMapLegend, drawMapSign, mapMarks } from "./map-marks.js";
import { bindMapGesture } from "./map-gesture.js";
import { clampRate, fromLens, lookWith, mapLens, toLens, wholeMap } from "./map-lens.js";
import { pressedSpot } from "./map-warp.js";
import { mapColors } from "./scenery.js";

/** @typedef {import("../core/reduce.js").GameState} GameState */

/**
 * 既知のマスと印を canvas に描く。1 マス cellPx（デバイスピクセル）。出す印は mapMarks。全体マップでは、道しるべのそばに番号も書く。
 * @param {HTMLCanvasElement} canvas
 * @param {GameState} state
 * @param {number} cellPx 1 以上の整数
 * @param {boolean} full
 * @param {{ width: number, height: number, left?: number, top?: number }} [frame] この大きさ（デバイスピクセル）に入る所だけを描く。left・top は映す所の左上（map-lens.js）で、省けば主人公を真ん中にする。frame ごと省けば階の全体
 */
export function drawMap(canvas, state, cellPx, full, frame) {
  const { width, height, tiles } = state.map;
  const size = frame ?? { width: width * cellPx, height: height * cellPx };
  if (canvas.width !== size.width || canvas.height !== size.height) {
    canvas.width = size.width;
    canvas.height = size.height;
  }
  const { player } = state;
  const corner = frame ? { left: -Math.round(size.width / 2 - (player.x + 0.5) * cellPx), top: -Math.round(size.height / 2 - (player.y + 0.5) * cellPx) } : { left: 0, top: 0 };
  const lens = { cell: cellPx, ...corner, ...size };
  const { x: ox, y: oy } = toLens(lens, { x: 0, y: 0 });
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  const ground = mapColors(themeKey(state.theme, state.look)); // 床・壁は景色の色（GD 22.2）
  const red = chartedBossRoom(state);
  const inRed = (/** @type {number} */ x, /** @type {number} */ y) => red !== null && x >= red.x && x < red.x + red.w && y >= red.y && y < red.y + red.h;
  for (let i = 0; i < tiles.length; i++) {
    if (state.seen[i] !== 1) continue;
    const x = i % width, y = Math.floor(i / width);
    ctx.fillStyle = tiles[i] === TILE.wall ? ground.wall : inRed(x, y) ? MAP_VIEW.colors.bossRoom : ground.floor;
    ctx.fillRect(ox + x * cellPx, oy + y * cellPx, cellPx, cellPx);
  }
  const marks = mapMarks(state, full);
  for (const m of marks) drawMapSign(ctx, m.sign, ox + m.x * cellPx, oy + m.y * cellPx, cellPx * m.size);
  if (!full) return;
  const { colors, numberPx, numberGap } = MAP_VIEW;
  const px = Math.round(numberPx * pixelRatio());
  for (const m of marks) {
    const { x: mx, y: my } = toLens(lens, m);
    if (m.number === undefined || mx < 0 || my < 0 || mx > canvas.width || my > canvas.height) continue; // 映していない印の番号を、端に残さない
    const reach = (MAP_SIGNS[m.sign].parts[0].size / 2 + numberGap) * cellPx;
    const right = mx + reach + px <= canvas.width; // 右の端では左に書く
    ctx.font = `bold ${px}px ${THEME.font}`;
    Object.assign(ctx, { textAlign: right ? "left" : "right", textBaseline: "middle", lineJoin: "round", lineWidth: Math.max(3, px / 4), strokeStyle: colors.outline, fillStyle: colors.number });
    const [x, y] = [mx + (right ? reach : -reach), Math.max(px / 2, Math.min(canvas.height - px / 2, my))];
    ctx.strokeText(String(m.number), x, y);
    ctx.fillText(String(m.number), x, y);
  }
}

/**
 * ミニマップの 1 マスの大きさ（CSS px）。広い画面は CSS px の整数。スマホは、階の全体を並べた幅が盤面の幅の 40% までになる、端末の px の整数（GD 246 章。映すのは周りだけ。GD 253 章）。
 * @param {number} boardWidth 盤面の幅（CSS px） @param {number} columns 地図の横のマス数 @param {number} ratio CSS px あたりのデバイスピクセル @param {boolean} phone
 * @returns {number}
 */
export function miniCellPx(boardWidth, columns, ratio, phone) {
  const wide = Math.max(1, Math.min(MAP_VIEW.miniCellPx, Math.floor((boardWidth * MAP_VIEW.miniWidthRatio) / columns)));
  return phone ? Math.max(Math.ceil(wide * ratio), Math.floor((boardWidth * ratio * MAP_VIEW.phoneWidthRatio) / columns)) / ratio : wide;
}

/**
 * ミニマップ（広い画面は盤面の右上、スマホは盤面の下の端のログの右端）と、盤面いっぱいに重ねる全体マップを作る（どちらも盤面の枠 board の中に置く）。
 * @param {HTMLElement} board
 * @param {{ onOpen: () => void, onClose: () => void, onWarp: (index: number) => void, onSpot?: (at: import("@kit/grid").Point) => void, asking?: () => boolean }} handlers ミニマップを押した・閉じた（ボタンか地図の外）・道しるべへ飛ぶボタンを押した・行き先になる印を押した（GD 257 章）。asking の間（ワープの確認が出ている間）は、地図を動かさない
 * @returns {{ element: HTMLElement, update: (state: GameState, open: boolean, compact?: boolean) => void, spotRect: (at: import("@kit/grid").Point) => { left: number, top: number, right: number, bottom: number } }} element は全体マップ。spotRect は地図のマスの、画面上の位置。open は全体マップを出すか。compact は狭い画面（スマホ）の並べ方か。スクロールと二本指で拡大する（GD 61 章）
 */
export function createMapViews(board, handlers) {
  const outline = `${MAP_VIEW.framePx}px solid ${MAP_VIEW.colors.frame}`; // 黒い背景でも地図の範囲が分かるように囲む（GD 77 章）
  const mini = document.createElement("canvas");
  Object.assign(mini.style, {
    position: "absolute", cursor: "pointer", imageRendering: "pixelated", outline,
    background: MAP_VIEW.colors.background, opacity: String(MAP_VIEW.miniOpacity), borderRadius: `${THEME.radius}px`,
  });
  const fullBox = document.createElement("div");
  Object.assign(fullBox.style, {
    position: "absolute", inset: "0", display: "none", flexDirection: "column", alignItems: "center", justifyContent: "center",
    gap: "6px", background: WINDOW.dim, cursor: "pointer", zIndex: Z.board,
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
  Object.assign(title.style, { color: THEME.accent, flex: "none" });
  const fullCanvas = document.createElement("canvas");
  fullCanvas.dataset.choiceSound = "none";
  fullCanvas.setAttribute("role", "button");
  fullCanvas.tabIndex = 0;
  fullCanvas.style.imageRendering = "pixelated";
  const frame = document.createElement("div"); // 地図を囲む枠
  frame.dataset.choiceSound = "none";
  Object.assign(frame.style, { overflow: "hidden", flex: "none", boxSizing: "border-box", outline, background: MAP_VIEW.colors.background });
  Object.assign(fullCanvas.style, { display: "block" });
  frame.append(fullCanvas);
  const back = createButton(WINDOW_TEXT.close, undefined, { kind: "cancel", sound: "cancel" }); // 右上の「閉じる」。押すと fullBox の click で閉じる（GD 84 章）
  Object.assign(back.style, { position: "absolute", right: "4px", top: "4px", zIndex: Z.inner, padding: `0 ${11 + MAP_VIEW.framePx}px` });
  setLine(back, MAP_VIEW.colors.frame);
  const warps = document.createElement("div");
  Object.assign(warps.style, { display: "flex", flexWrap: "wrap", justifyContent: "center", gap: "8px", flex: "none" });
  const legend = createMapLegend();
  fullBox.append(title, frame, legend.element, warps, back);
  /** ミニマップを置いて描く。スマホは白い枠ごとログの帯に収め、主人公の周りだけを映す（GD 253 章） @param {GameState} state @param {boolean} phone */
  const drawMini = (state, phone) => {
    const ratio = pixelRatio(), { framePx, phoneSize } = MAP_VIEW;
    const { width, height } = state.map, css = miniCellPx(board.clientWidth, width, ratio, phone), cell = Math.max(1, Math.round(css * ratio));
    drawMap(mini, state, cell, false, phone ? { width: Math.round(phoneSize.width * ratio), height: Math.round(phoneSize.height * ratio) } : undefined);
    Object.assign(mini.style, phone
      ? { right: `${framePx}px`, top: "", bottom: `${framePx}px`, width: `${phoneSize.width}px`, height: `${phoneSize.height}px` }
      : { right: "4px", top: `calc(4px + var(${BOSS_BAR_INSET}, 0px))`, bottom: "", width: `${width * css}px`, height: `${height * css}px` });
  };
  let shown = "";
  /** 道しるべへ飛ぶボタン。飛べないものは灰色で理由つき @param {GameState} state */
  const showWarps = (state) => {
    const reasons = (state.waypoints ?? []).map((_, i) => warpBlocked(state, i));
    const used = (state.waypoints ?? []).map((w) => w.used === true);
    const key = JSON.stringify([reasons, used]);
    if (key === shown) return; // 描き直しのたびに作り替えると、押している途中のボタンが消える
    shown = key;
    warps.replaceChildren(...reasons.map((why, i) => {
      const b = createButton("", undefined, { current: why === null, disabled: why !== null }); // disabled にすると、押したときに地図のほうが閉じる
      const label = document.createElement("div");
      setKeyText(label, TEXT.mapWarp(i + 1, used[i]));
      const note = document.createElement("div");
      note.textContent = why ?? "";
      Object.assign(note.style, { fontSize: "0.86em", color: THEME.muted }); // 飛べない理由は読む文字
      b.append(label, note);
      b.addEventListener("click", (e) => { e.stopPropagation(); handlers.onWarp(i); });
      return b;
    }));
  };
  // 盤面のスワイプ・クリックと取り違えない
  for (const el of [mini, fullBox]) el.addEventListener("pointerdown", (e) => e.stopPropagation());
  mini.addEventListener("click", (e) => { e.stopPropagation(); handlers.onOpen(); });
  fullBox.addEventListener("click", (e) => { e.stopPropagation(); if (!pushedOnly(e)) return; handlers.onClose(); }); // 「閉じる」も同じ
  let compact = false, look = wholeMap();
  /** @type {GameState | null} */
  let last = null;
  /** 今の映し方。描くときも、押した所を調べるときもこれを使う */
  let lens = mapLens(look, { width: 1, height: 1 }, { width: 1, height: 1 }, 1);
  /** 並べ直して、使える広さと見ている所から映し方を決める @param {GameState} state */
  const arrange = (state) => {
    const ratio = pixelRatio(), { gapPx, framePx } = MAP_VIEW, zoomed = look.rate > 1;
    setKeyText(title, compact ? TEXT.mapTitleTouch : TEXT.mapTitle); // 高さを測る前に入れる
    legend.update(mapMarks(state, true), compact);
    fullBox.style.gap = compact ? "6px" : `${gapPx}px`;
    legend.element.style.display = compact && zoomed ? "none" : "block";
    title.style.lineHeight = compact ? "" : `${back.offsetTop + back.offsetHeight}px`; // 地図を「閉じる」の下から始める
    const area = { width: board.clientWidth, height: board.clientHeight };
    const used = [title, legend.element, warps].reduce((sum, el) => sum + el.offsetHeight + gapPx, 0);
    const room = compact
      ? { width: Math.floor(area.width * MAP_VIEW.fullWidth), height: Math.floor(area.height * MAP_VIEW.fullHeight) }
      : { width: area.width - (gapPx + framePx) * 2, height: area.height - used - gapPx - framePx * 2 };
    lens = mapLens(look, room, state.map, ratio);
    const size = { width: `${lens.width / ratio}px`, height: `${lens.height / ratio}px` };
    Object.assign(fullCanvas.style, size, { cursor: zoomed ? "grab" : "default" });
    Object.assign(frame.style, size);
    if (fullBox.scrollHeight > fullBox.clientHeight) legend.element.style.display = "none"; // 低い画面では、地図とボタンを優先する
    fullCanvas.setAttribute("aria-label", compact ? TEXT.mapTitleTouch : TEXT.mapTitle);
  };
  const drawFull = () => {
    if (!last) return;
    arrange(last);
    drawMap(fullCanvas, last, lens.cell, true, lens);
  };
  /** 画面の px と、映す所のデバイスピクセルの関わり */
  const onScreen = () => { const { left, top, width } = fullCanvas.getBoundingClientRect(); return { left, top, scale: width / lens.width }; };
  /** 画面の位置を、映す所の左上からの位置に直す @param {import("@kit/grid").Point} p */
  const inLens = (p) => { const { left, top, scale } = onScreen(); return { x: (p.x - left) / scale, y: (p.y - top) / scale }; };
  /** @param {import("@kit/grid").Point} from */
  const zoomFrom = (from) => {
    const at = fromLens(lens, inLens(from)), { rate } = look;
    return (/** @type {number} */ ratio, /** @type {import("@kit/grid").Point} */ to) => {
      if (!last) return;
      look = { ...look, rate: clampRate(rate * ratio) };
      arrange(last); // 枠の大きさと場所が変わるので、置いてから位置を測る
      look = lookWith(lens, look.rate, at, inLens(to));
      drawFull();
    };
  };
  const panFrom = () => {
    const start = lens, { scale } = onScreen();
    return (/** @type {number} */ dx, /** @type {number} */ dy) => {
      look = { ...look, x: start.left / start.cell - dx / scale / start.cell, y: start.top / start.cell - dy / scale / start.cell };
      drawFull();
    };
  };
  const gesture = bindMapGesture(fullBox, frame, { locked: () => handlers.asking?.() === true, zoomFrom, panFrom });
  /** 押しただけの click か（なぞった・つまんだあとの click ではないか）。キーで押したもの（detail が 0）は、いつも押した扱い @param {MouseEvent} e */
  const pushedOnly = (e) => !e.detail || !gesture.moved();
  frame.addEventListener("click", (e) => {
    e.stopPropagation();
    if (e.detail === 0) { // 地図を選んで Enter: 真ん中を拡大し、もう一度で戻す
      const { left, top, width, height } = fullCanvas.getBoundingClientRect(), middle = { x: left + width / 2, y: top + height / 2 };
      zoomFrom(middle)(look.rate > 1 ? 0 : MAP_VIEW.keyZoom, middle);
      return;
    }
    if (!last || !pushedOnly(e)) return;
    const at = fromLens(lens, inLens({ x: e.clientX, y: e.clientY })), cell = lens.cell * onScreen().scale;
    const spot = pressedSpot(last, { x: at.x * cell, y: at.y * cell }, cell, /** @type {PointerEvent} */ (e).pointerType !== "mouse");
    if (spot) handlers.onSpot?.(spot);
  });
  board.append(mini, fullBox);

  return {
    element: fullBox,
    spotRect(at) {
      const box = onScreen(), p = toLens(lens, at), cell = lens.cell * box.scale;
      const [left, top] = [box.left + p.x * box.scale, box.top + p.y * box.scale];
      return { left, top, right: left + cell, bottom: top + cell };
    },
    update(state, open, narrow = false) {
      compact = narrow;
      drawMini(state, narrow);
      mini.style.display = open ? "none" : "block";
      fullBox.style.display = open ? "flex" : "none";
      if (!open) { look = wholeMap(); gesture.reset(); return; } // 次に開くときは全体から
      showWarps(state);
      last = state;
      drawFull();
    },
  };
}
