// 遊び方の文に添える印の絵（GD 230 章）。盤面・地図・技のボタンと同じ描画を使い、別の絵は作らない。描画のみ。
import { SKILL_HIT } from "../data/board-view.js";
import { THEME } from "../data/view.js";
import { actorPainter } from "./actor-draw.js";
import { drawOfferHeart } from "./board-marks.js";
import { createGlow } from "./glow.js";
import { drawEntrance } from "./ground.js";
import { drawMapSign } from "./map-marks.js";
import { createHitMark } from "./skill-bar.js";

/** @typedef {import("../data/guide.js").GuideMark} GuideMark */

/** 絵の 1 マス（canvas の px）と、地図の 1 マス。大きめに描いて、文字の大きさに合わせて縮める */
const CELL = 64, MAP_CELL = 18, MAP_PICTURE = 3.2;
const SAMPLE = Object.freeze({ id: 0, species: "mokori", x: 0, y: 0 });

/**
 * width×height（マス）の canvas に描く。
 * @param {number} width @param {number} height @param {number} em 文字に対する高さ
 * @param {(ctx: CanvasRenderingContext2D) => void} draw
 */
function picture(width, height, em, draw) {
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(width);
  canvas.height = Math.round(height);
  canvas.style.height = `${em}em`;
  const ctx = canvas.getContext("2d");
  if (ctx) draw(ctx);
  return canvas;
}

/** 地図の印 @param {import("../data/map-view.js").MapSign} sign */
const mapSign = (sign) => () => picture(MAP_CELL * MAP_PICTURE, MAP_CELL * MAP_PICTURE, 1.15, (ctx) => drawMapSign(ctx, sign, (MAP_CELL * MAP_PICTURE) / 2, (MAP_CELL * MAP_PICTURE) / 2, MAP_CELL));

/** 盤面の駒。offer なら申し出中のハート、そうでなければ仲間の輪 @param {boolean} offer */
const actor = (offer) => () => {
  const head = offer ? 0.45 : 0;
  return picture(CELL, CELL * (1 + head), 1.9 * (1 + head), (ctx) => {
    ctx.imageSmoothingEnabled = false;
    const figure = actorPainter(ctx, CELL, 0, null).monster({ ...SAMPLE, y: head });
    if (!offer) figure.ring();
    figure.shadow();
    figure.draw();
    if (offer) drawOfferHeart(ctx, figure.figure);
  });
};

/** 技のボタンの見本 @param {boolean} chance ねらい目の光か、当たる印か */
const skill = (chance) => () => {
  const box = document.createElement("span");
  Object.assign(box.style, { position: "relative", width: "1.8em", height: "1.4em", background: THEME.panel, border: `1px solid ${chance ? THEME.accent : SKILL_HIT.color}`, borderRadius: `${THEME.radius}px` });
  if (chance) createGlow(box)(true);
  else box.append(createHitMark());
  return box;
};

/** @type {Readonly<Record<GuideMark, () => HTMLElement>>} */
const MARKS = Object.freeze({
  midboss: mapSign("midboss"), stairs: mapSign("stairs"), way: mapSign("way"), waypoint: mapSign("waypoint"), self: mapSign("self"),
  ally: actor(false), offer: actor(true), hit: skill(false), chance: skill(true),
  entrance: () => picture(CELL * 1.6, CELL, 1.7, (ctx) => drawEntrance(ctx, { at: { x: 0.3, y: 0 }, out: { x: 0, y: -1 }, toward: { x: 0, y: -1 }, open: true, framed: true }, CELL, CELL / 16)),
});

/** @param {GuideMark} mark @returns {HTMLElement} */
export function createHelpMark(mark) {
  const element = MARKS[mark]();
  element.className = "help-mark";
  element.dataset.mark = mark;
  element.setAttribute("aria-hidden", "true");
  return element;
}
