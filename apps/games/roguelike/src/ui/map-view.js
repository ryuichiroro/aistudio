// ミニマップと全体マップ（GD 11 章）。探索済みのマスと印だけを描く同じ処理を、大きさ違いで使う。描画のみ。
import { createButton, setLine } from "./button.js";
import { WINDOW, WINDOW_TEXT, Z } from "../data/design.js";
import { BOSS_BAR_INSET } from "../data/board-view.js";
import { currentUiScale, pixelRatio } from "./ui-scale.js";
import { setKeyText } from "./key-text.js";
import { themeKey } from "../data/themes/index.js";
import { MAP_SIGNS, MAP_VIEW } from "../data/map-view.js";
import { THEME, TEXT } from "../data/view.js";
import { TILE } from "../data/dungeon.js";
import { chartedBossRoom } from "../core/objective.js";
import { warpBlocked } from "../core/waypoints.js";
import { createMapLegend, drawMapSign, mapMarks } from "./map-marks.js";
import { pressedSpot } from "./map-warp.js";
import { mapColors } from "./scenery.js";

/** @typedef {import("../core/reduce.js").GameState} GameState */

/**
 * 既知のマスと印を canvas に描く。1 マス cellPx（デバイスピクセル）。出す印は mapMarks。全体マップでは、道しるべのそばに番号も書く。
 * @param {HTMLCanvasElement} canvas
 * @param {GameState} state
 * @param {number} cellPx 1 以上の整数
 * @param {boolean} full
 * @param {{ width: number, height: number }} [frame] 主人公を真ん中にして、この大きさ（デバイスピクセル）に入る周りだけを描く。省けば階の全体
 */
export function drawMap(canvas, state, cellPx, full, frame) {
  const { width, height, tiles } = state.map;
  const size = frame ?? { width: width * cellPx, height: height * cellPx };
  if (canvas.width !== size.width || canvas.height !== size.height) {
    canvas.width = size.width;
    canvas.height = size.height;
  }
  const { player } = state;
  const [ox, oy] = frame ? [Math.round(size.width / 2 - (player.x + 0.5) * cellPx), Math.round(size.height / 2 - (player.y + 0.5) * cellPx)] : [0, 0];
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
    if (m.number === undefined) continue;
    const reach = (MAP_SIGNS[m.sign].parts[0].size / 2 + numberGap) * cellPx;
    const right = m.x * cellPx + reach + px <= canvas.width; // 右の端では左に書く
    ctx.font = `bold ${px}px ${THEME.font}`;
    Object.assign(ctx, { textAlign: right ? "left" : "right", textBaseline: "middle", lineJoin: "round", lineWidth: Math.max(3, px / 4), strokeStyle: colors.outline, fillStyle: colors.number });
    const [x, y] = [m.x * cellPx + (right ? reach : -reach), Math.max(px / 2, Math.min(canvas.height - px / 2, m.y * cellPx))];
    ctx.strokeText(String(m.number), x, y);
    ctx.fillText(String(m.number), x, y);
  }
}

/**
 * 狭い画面（スマホ）の全体マップの 1 マスの大きさ（CSS px、1 以上の整数）。普段は枠に収まる最大、zoomed ならそれより大きく（はみ出した分は枠の中で動かして見る。GD 61 章）。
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
 * 広い画面の全体マップの 1 マスの大きさ（GD 238 章）。見出し・凡例・ボタンを除いた広さいっぱいで、マスの形が崩れないように、デバイスピクセルの整数にする。
 * @param {{ width: number, height: number }} room 地図に使える広さ（CSS px）
 * @param {{ width: number, height: number }} map マス数
 * @param {number} ratio CSS px あたりのデバイスピクセル
 * @param {boolean} zoomed 地図を押して拡大しているか（はみ出した分は枠の中で動かして見る）
 * @returns {number} デバイスピクセル（1 以上の整数）
 */
export function wideCellPx(room, map, ratio, zoomed) {
  const fit = Math.max(1, Math.floor(Math.min((room.width * ratio) / map.width, (room.height * ratio) / map.height)));
  return zoomed ? Math.max(Math.round(MAP_VIEW.zoomCellPx * ratio), fit * MAP_VIEW.wideZoomRate) : fit;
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
 * @param {{ onOpen: () => void, onClose: () => void, onWarp: (index: number) => void, onSpot?: (at: import("@kit/grid").Point) => void }} handlers ミニマップを押した・閉じた（ボタンか地図の外）・道しるべへ飛ぶボタンを押した・行き先になる印を押した（GD 257 章）
 * @returns {{ element: HTMLElement, update: (state: GameState, open: boolean, compact?: boolean) => void, spotRect: (at: import("@kit/grid").Point) => { left: number, top: number, right: number, bottom: number } }} element は全体マップ。spotRect は地図のマスの、画面上の位置。open は全体マップを出すか。compact は狭い画面（スマホ）の並べ方か。地図を押すとその場所を拡大し、もう一度押すと戻る（GD 61 章）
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
  fullCanvas.dataset.choiceSound = "cursor";
  fullCanvas.setAttribute("role", "button");
  fullCanvas.tabIndex = 0;
  fullCanvas.style.imageRendering = "pixelated";
  const frame = document.createElement("div"); // 拡大した地図を動かして見る枠
  frame.dataset.choiceSound = "none";
  Object.assign(frame.style, { overflow: "auto", flex: "none", touchAction: "pan-x pan-y", overscrollBehavior: "contain", boxSizing: "border-box", outline, background: MAP_VIEW.colors.background });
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
  fullBox.addEventListener("click", (e) => { e.stopPropagation(); handlers.onClose(); }); // 「閉じる」も同じ
  let zoomed = false, compact = false;
  /** @type {GameState | null} */
  let last = null;
  const drawFull = () => {
    if (!last) return;
    const { width, height } = last.map;
    const ratio = pixelRatio(), { gapPx, framePx } = MAP_VIEW;
    setKeyText(title, zoomed ? TEXT.mapTitleZoomed : TEXT.mapTitle); // 高さを測る前に入れる
    legend.update(mapMarks(last, true), compact);
    fullBox.style.gap = compact ? "6px" : `${gapPx}px`;
    legend.element.style.display = compact && zoomed ? "none" : "block";
    title.style.lineHeight = compact ? "" : `${back.offsetTop + back.offsetHeight}px`; // 地図を「閉じる」の下から始める
    const area = { width: board.clientWidth, height: board.clientHeight };
    const used = [title, legend.element, warps].reduce((sum, el) => sum + el.offsetHeight + gapPx, 0);
    const room = compact
      ? { width: Math.floor(area.width * MAP_VIEW.fullWidth), height: Math.floor(area.height * MAP_VIEW.fullHeight) }
      : { width: area.width - (gapPx + framePx) * 2, height: area.height - used - gapPx - framePx * 2 };
    const css = compact ? fullCellPx(area, last.map, zoomed) : wideCellPx(room, last.map, ratio, zoomed) / ratio;
    drawMap(fullCanvas, last, Math.max(1, Math.round(css * ratio)), true);
    Object.assign(fullCanvas.style, { width: `${width * css}px`, height: `${height * css}px`, cursor: zoomed ? "zoom-out" : "zoom-in" });
    Object.assign(frame.style, { width: `${Math.min(width * css, room.width)}px`, height: `${Math.min(height * css, room.height)}px` });
    if (fullBox.scrollHeight > fullBox.clientHeight) legend.element.style.display = "none"; // 低い画面では、地図とボタンを優先する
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
    const spot = e.detail === 0 || !last ? null : pressedSpot(last, { x: e.clientX - rect.left, y: e.clientY - rect.top }, rect.width / last.map.width, /** @type {PointerEvent} */ (e).pointerType !== "mouse");
    if (spot && handlers.onSpot) { fullCanvas.dataset.choiceSound = "none"; handlers.onSpot(spot); return; }
    zoomed = !zoomed;
    drawFull();
    if (zoomed) frame.scrollTo(x * fullCanvas.offsetWidth - frame.clientWidth / 2, y * fullCanvas.offsetHeight - frame.clientHeight / 2); // 押した場所を真ん中に
  });
  board.append(mini, fullBox);

  return {
    element: fullBox,
    spotRect(at) {
      const rect = fullCanvas.getBoundingClientRect(), cell = rect.width / (last?.map.width ?? 1);
      const [left, top] = [rect.left + at.x * cell, rect.top + at.y * cell];
      return { left, top, right: left + cell, bottom: top + cell };
    },
    update(state, open, narrow = false) {
      compact = narrow;
      drawMini(state, narrow);
      mini.style.display = open ? "none" : "block";
      fullBox.style.display = open ? "flex" : "none";
      if (!open) { zoomed = false; return; } // 次に開くときは全体から
      showWarps(state);
      last = state;
      drawFull();
    },
  };
}
