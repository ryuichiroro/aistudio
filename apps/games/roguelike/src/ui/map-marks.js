// 地図の印（GD 214・238 章）: 今の地図に出す印の一覧、印の絵、全体マップの下の凡例。印は色だけでなく形でも見分ける。描画のみ。
import { MAP_LEGEND, MAP_RIM, MAP_SIGNS } from "../data/map-view.js";
import { THEME } from "../data/view.js";
import { TILE } from "../data/dungeon.js";
import { speciesById } from "../data/monsters.js";
import { centerOf, sizeOf } from "../core/body.js";
import { metMidBosses } from "../core/objective.js";
import { mapSpots, mapWarpBlocked } from "../core/map-warp.js";
import { openWays } from "../core/ways.js";
import { pixelRatio } from "./ui-scale.js";

/** @typedef {import("../data/map-view.js").MapSign} MapSign */
/** @typedef {import("../data/map-view.js").MarkPart} MarkPart */
/** @typedef {MarkPart["shape"]} Shape */
/** 地図の印 1 つ。x・y は中心（マス。左上のマスの中心が 0.5）、size は体の大きさ（マス）、number は道しるべの番号 @typedef {{ sign: MapSign, x: number, y: number, size: number, number?: number }} MapMark */

/** 上から t（0〜1）の所の幅（1 が全幅） @type {Readonly<Record<Shape, (t: number) => number>>} */
const WIDTHS = Object.freeze({
  square: () => 1,
  diamond: (t) => 1 - Math.abs(2 * t - 1),
  down: (t) => 1 - t,
  circle: (t) => Math.sqrt(1 - (2 * t - 1) ** 2),
  plus: (t) => (t > 1 / 3 && t < 2 / 3 ? 1 : 1 / 3),
  lantern: (t) => (t < 0.16 ? 0.35 : t < 0.32 || t > 0.86 ? 1 : 0.72), // 取っ手・かさ・火の入る所・台
});

/**
 * 印の形の、行ごとの左端と幅（px）。同じ幅が続く行はまとめる。
 * @param {Shape} shape @param {number} size 幅（px、1 以上の整数） @param {number} [height] 高さ（px）
 * @returns {{ left: number, top: number, width: number, height: number }[]}
 */
export function markRows(shape, size, height = size) {
  /** @type {{ left: number, top: number, width: number, height: number }[]} */
  const rows = [];
  for (let y = 0; y < height; y++) {
    const half = Math.round((size * (1 - WIDTHS[shape]((y + 0.5) / height))) / 2);
    const left = Math.min(half, Math.floor((size - 1) / 2));
    const width = size - left * 2;
    const last = rows[rows.length - 1];
    if (last && last.left === left) last.height += 1;
    else rows.push({ left, top: y, width, height: 1 });
  }
  return rows;
}

/**
 * 印を描く（地図・凡例・遊び方の説明で共通）。いちばん下の部品の周りに、暗いふちを付ける。
 * @param {CanvasRenderingContext2D} ctx @param {MapSign} sign @param {number} cx 中心 @param {number} cy @param {number} cellPx 地図の 1 マス（大物は、その大きさを掛けた値）
 */
export function drawMapSign(ctx, sign, cx, cy, cellPx) {
  const rim = Math.max(1, Math.round(cellPx * MAP_RIM.size));
  MAP_SIGNS[sign].parts.forEach(({ shape, color, size, height = size, dy = 0 }, i) => {
    const [w, h] = [size, height].map((n) => Math.max(1, Math.round(n * cellPx)));
    const [left, top] = [Math.round(cx - w / 2), Math.round(cy + dy * cellPx - h / 2)];
    const rows = markRows(shape, w, h);
    const fill = (/** @type {string} */ style, /** @type {number} */ grow) => {
      ctx.fillStyle = style;
      for (const r of rows) ctx.fillRect(left + r.left - grow, top + r.top - grow, r.width + grow * 2, r.height + grow * 2);
    };
    if (i === 0) fill(MAP_RIM.color, rim);
    fill(color, 0);
  });
}

/**
 * 今の地図に出す印（描く順）。まだ見つけていないものは入れない。小さい地図には、アイテム・宝箱・大ボスを出さない。
 * 中ボスの印は、実際に見てから（metMidBosses）倒すまで。予兆が出ても場所は分からない（GD 35.3）。化けた中ボスは、アイテムとまったく同じ印。
 * ぬし（GD 32 章）と道しるべ（GD 53 章）は、見ていなくても出す。
 * 全体マップでは、今ワープできる印の後ろに輪を敷く（ほかの印を隠さないように、いちばん先に描く。GD 257 章）。
 * @param {import("../core/reduce.js").GameState} state
 * @param {boolean} full 全体マップか
 * @returns {MapMark[]}
 */
export function mapMarks(state, full) {
  const { width, tiles } = state.map;
  /** @type {MapMark[]} */
  const out = [];
  const add = (/** @type {MapSign} */ sign, /** @type {import("../core/body.js").Body} */ b, /** @type {number | undefined} */ number = undefined) => {
    const p = centerOf(b);
    out.push({ sign, x: p.x + 0.5, y: p.y + 0.5, size: sizeOf(b), ...(number === undefined ? {} : { number }) });
  };
  const seenAt = (/** @type {{ x: number, y: number }} */ p) => state.seen[p.y * width + p.x] === 1;
  if (full) for (const s of mapSpots(state)) if (mapWarpBlocked(state, s) === null) add("warp", { x: s.x, y: s.y });
  for (const w of openWays(state)) add("way", w.at);
  if (full) {
    for (const it of state.items) if (seenAt(it)) add("item", { x: it.x, y: it.y });
    for (const c of state.chests ?? []) if (seenAt(c)) add("chest", { x: c.x, y: c.y }); // 宝箱（GD 108 章）
    for (const m of state.monsters) {
      if (m.disguised && seenAt(m)) add("item", { x: m.x, y: m.y });
      else if (speciesById(m.species).boss && seenAt(m)) add("guardian", m);
    }
  }
  for (const m of metMidBosses(state)) add("midboss", m);
  for (const m of state.monsters) if (m.nushi) add("nushi", m);
  const stairs = tiles.indexOf(TILE.stairs); // 階段の前に立つ中ボスの印に隠れないように、あとで描く
  if (stairs >= 0 && state.seen[stairs] === 1) add("stairs", { x: stairs % width, y: Math.floor(stairs / width) });
  (state.waypoints ?? []).forEach((w, i) => add(w.lit ? "waypoint" : "waypointDark", { x: w.x, y: w.y }, i + 1));
  for (const a of state.allies) add("ally", a);
  add("self", { x: state.player.x, y: state.player.y });
  return out;
}

/** 凡例に載せる印: 地図に出ている種類だけを、決まった順に @param {readonly MapMark[]} marks @returns {MapSign[]} */
export function legendSigns(marks) {
  const on = new Set(marks.map((m) => m.sign));
  return /** @type {MapSign[]} */ (Object.keys(MAP_SIGNS)).filter((sign) => on.has(sign));
}

/** 印の絵と名前 @param {MapSign} sign @param {number} ratio CSS px あたりのデバイスピクセル @param {number} cellPx 絵の 1 マス（CSS px） */
function legendItem(sign, ratio, cellPx) {
  const cell = Math.max(1, Math.round(cellPx * ratio)), side = Math.ceil(cell * 3.2);
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = side;
  Object.assign(canvas.style, { width: `${side / ratio}px`, height: `${side / ratio}px`, flex: "none" });
  const ctx = canvas.getContext("2d");
  const wide = Math.max(...MAP_SIGNS[sign].parts.map((p) => p.size ?? 0)); // ほかの印を囲む輪は、欄に収まる大きさに縮める
  if (ctx) drawMapSign(ctx, sign, side / 2, side / 2, wide > 3.2 ? (cell * 2.6) / wide : cell);
  const item = document.createElement("span");
  item.dataset.sign = sign;
  Object.assign(item.style, { display: "inline-flex", alignItems: "center", gap: "2px", whiteSpace: "nowrap" });
  item.append(canvas, MAP_SIGNS[sign].label);
  return item;
}

/**
 * 全体マップの凡例（今の地図に出ている印だけ）と、道しるべ・加護の説明。
 * @returns {{ element: HTMLElement, update: (marks: readonly MapMark[], compact: boolean) => void }} compact はスマホの詰めた形
 */
export function createMapLegend() {
  const element = document.createElement("div");
  element.dataset.map = "legend";
  Object.assign(element.style, { flex: "none", fontSize: "0.86em", lineHeight: "1.3", textAlign: "center", color: THEME.text });
  const signs = document.createElement("div");
  Object.assign(signs.style, { display: "flex", flexWrap: "wrap", justifyContent: "center" });
  const note = document.createElement("div");
  element.append(signs, note);
  let shown = "";
  return {
    element,
    update(marks, compact) {
      const list = legendSigns(marks), ratio = pixelRatio(), key = `${list}|${ratio}|${compact}`;
      if (key === shown) return;
      shown = key;
      note.textContent = compact ? MAP_LEGEND.waypointCompact : MAP_LEGEND.waypoint;
      signs.style.columnGap = "5px";
      element.style.maxWidth = compact ? "95%" : "100%";
      signs.replaceChildren(...list.map((sign) => legendItem(sign, ratio, compact ? MAP_LEGEND.compactCellPx : MAP_LEGEND.cellPx)));
    },
  };
}
