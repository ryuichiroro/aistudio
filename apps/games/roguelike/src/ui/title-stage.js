import { TILE } from "../data/dungeon.js";
import { HERO_CHOICES, HERO_LOOK } from "../data/hero-look.js";
import { SPRITE_SIZE } from "../data/sprites/index.js";
import { TITLE_STAGE as S, TITLE_TORCH, TITLE_WALK as W } from "../data/title.js";
import { WALK_MS } from "../data/actor-animation.js";
import { actorPainter } from "./actor-draw.js";
import { auraPainter } from "./actor-aura.js";
import { themeTileLayers } from "./scenery.js";
import { spriteCanvas } from "./sprite-cache.js";
import { nextTitleParties, titleCompanion, titleFrame } from "./title-walk.js";
import { chooseTitleRoutes, titlePosition, titleRouteCandidates, titleStageCell, titleWalkBand } from "./title-paths.js";

/** @typedef {import("@kit/grid").Point} Point */
/** @typedef {import("./ss-aura.js").Quality} Quality */
/** @typedef {import("../data/hero-look.js").HeroLook} HeroLook */
/** @typedef {{ at: Point, radius: number, strength: number }} TorchLight */

/** 床を一度だけ敷き詰める。明暗はたいまつに合わせて毎回重ねる。
 * @param {HTMLCanvasElement} base @param {number} width @param {number} height @param {number} cell */
function tileFloor(base, width, height, cell) {
  base.width = Math.ceil(width);
  base.height = Math.ceil(height);
  const ctx = /** @type {CanvasRenderingContext2D} */ (base.getContext("2d"));
  ctx.imageSmoothingEnabled = false;
  for (let y = 0; y * cell < height; y++) {
    for (let x = 0; x * cell < width; x++) {
      for (const { rows, palette } of themeTileLayers(S.theme, TILE.floor, x, y, true)) {
        ctx.drawImage(spriteCanvas(rows, palette, 1), x * cell, y * cell, cell, cell);
      }
    }
  }
}

/** 1枚の影から、すべてのたいまつが照らす部分を抜き、床に暖色を重ねる。
 * @param {CanvasRenderingContext2D} ctx @param {CanvasRenderingContext2D} shade
 * @param {readonly TorchLight[]} lights */
function lightFloor(ctx, shade, lights) {
  const alpha = (/** @type {number} */ value) => Math.round(value * 255).toString(16).padStart(2, "0");
  const { width, height } = shade.canvas;
  shade.clearRect(0, 0, width, height);
  shade.fillStyle = S.dark + alpha(S.ambientShade);
  shade.fillRect(0, 0, width, height);
  shade.globalCompositeOperation = "destination-out";
  for (const { at, radius, strength } of lights) {
    const clear = shade.createRadialGradient(at.x, at.y, 0, at.x, at.y, radius);
    clear.addColorStop(0, S.dark + alpha(strength));
    clear.addColorStop(0.47, S.dark + alpha(strength * 0.56));
    clear.addColorStop(0.80, S.dark + alpha(strength * 0.18));
    clear.addColorStop(1, S.dark + "00");
    shade.fillStyle = clear;
    shade.fillRect(at.x - radius, at.y - radius, radius * 2, radius * 2);
  }
  shade.globalCompositeOperation = "source-over";
  ctx.drawImage(shade.canvas, 0, 0);
  for (const { at, radius, strength } of lights) {
    const light = ctx.createRadialGradient(at.x, at.y, 0, at.x, at.y, radius);
    light.addColorStop(0, S.gold + alpha(0.34 * strength));
    light.addColorStop(0.55, S.warm + alpha(0.13 * strength));
    light.addColorStop(1, S.warm + "00");
    ctx.fillStyle = light;
    ctx.fillRect(at.x - radius, at.y - radius, radius * 2, radius * 2);
  }
}

/** 棍の先に火と光を重ねる。
 * @param {CanvasRenderingContext2D} ctx @param {Point} at @param {number} cell @param {number} flicker */
function drawTorch(ctx, at, cell, flicker) {
  const radius = cell * S.glowRadius * flicker;
  const glow = ctx.createRadialGradient(at.x, at.y, 0, at.x, at.y, radius);
  glow.addColorStop(0, S.gold + "a8");
  glow.addColorStop(0.32, S.warm + "51");
  glow.addColorStop(1, S.warm + "00");
  ctx.fillStyle = glow;
  ctx.fillRect(at.x - radius, at.y - radius, radius * 2, radius * 2);
  const dot = cell / SPRITE_SIZE;
  const x = Math.round(at.x / dot) * dot, y = Math.round(at.y / dot) * dot;
  ctx.fillStyle = S.warm;
  ctx.fillRect(x - dot * 1.5, y - cell * S.torchCore * flicker, dot * 3, cell * S.torchBase * flicker);
  ctx.fillStyle = S.gold;
  ctx.fillRect(x - dot, y - dot * flicker, dot * 2, dot * 2);
  ctx.fillStyle = S.flame;
  ctx.fillRect(x - dot / 2, y, dot, dot);
}

/** 同じ隊列の絵と光源を現在の道に置く。
 * @param {CanvasRenderingContext2D} ctx @param {number} cell
 * @param {ReturnType<typeof chooseTitleRoutes>["routes"][number]} route @param {ReturnType<typeof titleFrame>} frame
 * @param {ReturnType<typeof titleCompanion>[]} members @param {HeroLook} look
 * @param {Quality} quality */
function placeParty(ctx, cell, route, frame, members, look, quality) {
  const feet = Array.from({ length: members.length + 1 }, (_, i) => titlePosition(route, frame.progress, i, frame.moving));
  const toUnit = (/** @type {typeof feet[number]} */ p, /** @type {number} */ index) => {
    const beat = frame.time + index * W.phase;
    const lift = frame.moving ? Math.abs(Math.sin(beat / W.strideMs * Math.PI * 2)) * W.bounce : 0;
    return { x: p.x / cell - 0.5, y: p.y / cell - 1 - lift, facing: p.facing,
      movedAt: frame.moving ? frame.time - (beat % WALK_MS) : -Infinity };
  };
  const painter = actorPainter(ctx, cell, frame.time, null);
  const hero = painter.hero({ ...toUnit(feet[0], 0), equipment: TITLE_TORCH }, look);
  const side = feet[0].facing === "w" || feet[0].facing === "sw" ? -1 : 1;
  const at = { x: hero.anchors.hand.x + side * cell * S.torchSide, y: hero.anchors.hand.y - cell * S.torchHeight };
  const aura = auraPainter(ctx, cell, cell / SPRITE_SIZE, frame.time, null, quality !== "normal", quality);
  const actors = members.map((m, i) => {
    const unit = { ...m, ...toUnit(feet[i + 1], i + 1) };
    const actor = painter.monster(unit, undefined, HERO_LOOK.boardOutline);
    return {
      y: actor.anchors.foot.y, shadow: actor.shadow,
      draw() {
        const distance = Math.hypot(actor.anchors.foot.x - at.x, actor.anchors.foot.y - at.y);
        ctx.save();
        ctx.globalAlpha = 1 - Math.min(1, distance / (cell * S.radius)) * 0.48;
        aura.rank(unit, actor.figure, true);
        actor.draw();
        aura.rank(unit, actor.figure, false);
        aura.shiny(unit);
        ctx.restore();
      },
    };
  });
  actors.push({ y: hero.anchors.foot.y, shadow: hero.shadow, draw() { hero.draw(); drawTorch(ctx, at, cell, frame.torch); } });
  return {
    light: { at, radius: cell * S.radius * frame.torch, strength: 1 },
    actors,
  };
}

/** タイトルが開いているときだけ描く、ゲームの乱数や状態から独立した隊列。
 * @param {{ brand: HTMLElement, menu: HTMLElement, lane: HTMLElement, scroll: HTMLElement, log: HTMLElement, compact: () => boolean }} layoutParts */
export function createTitleStage({ brand, menu, lane, scroll, log, compact }) {
  const canvas = document.createElement("canvas");
  canvas.className = "title-stage";
  canvas.setAttribute("aria-hidden", "true");
  const ctx = /** @type {CanvasRenderingContext2D} */ (canvas.getContext("2d"));
  const floor = document.createElement("canvas");
  const shade = /** @type {CanvasRenderingContext2D} */ (document.createElement("canvas").getContext("2d"));
  let width = 0, height = 0, ratio = 0, cell = 0;
  let actor = 0; // 駒の大きさ。道の幅・間隔・光もこれに合わせる（床は cell のまま）
  /** @type {ReturnType<typeof nextTitleParties> | null} */
  let party = null;
  /** @type {ReturnType<typeof titleCompanion>[][]} */
  let groups = [];
  let startedAt = 0, dirty = true, layoutDirty = true;
  let pathLayout = "";
  /** @type {ReturnType<typeof titleRouteCandidates>} */
  let candidates = [];
  /** @type {Parameters<typeof chooseTitleRoutes>[4][number][]} */
  let previousDirections = [];
  /** @type {ReturnType<typeof chooseTitleRoutes>} */
  let plan = { routes: [], seed: 0 };
  /** @type {Quality} */
  let quality = "normal";
  /** @type {HeroLook} */
  let look = HERO_LOOK.default;
  const invalidateLayout = () => { layoutDirty = true; };
  const resize = new ResizeObserver(invalidateLayout);
  for (const el of [canvas, brand, menu, lane, log]) resize.observe(el);
  scroll.addEventListener("scroll", invalidateLayout, { passive: true });

  /** @param {DOMRect} bounds @param {number} scale @param {number} now */
  function layout(bounds, scale, now) {
    const { width: w, height: h } = bounds;
    const rect = (/** @type {HTMLElement} */ el) => {
      const { top, bottom } = el.getBoundingClientRect();
      return { top: top - bounds.top, bottom: bottom - bounds.top };
    };
    const laneRect = rect(lane), nav = rect(menu), narrow = compact();
    const area = narrow ? laneRect : {
      top: Math.max(h / 2, Math.min(laneRect.top, nav.bottom + W.panelGapPx)),
      bottom: Math.max(laneRect.bottom, rect(log).top - W.panelGapPx),
    };
    const band = titleWalkBand(h, rect(brand).bottom, nav, area);
    const nextCell = titleStageCell(w, h, band.height, narrow);
    if (w !== width || h !== height || scale !== ratio || nextCell !== cell) {
      width = w; height = h; ratio = scale; cell = nextCell;
      canvas.width = Math.round(w * scale);
      canvas.height = Math.round(h * scale);
      shade.canvas.width = Math.ceil(w);
      shade.canvas.height = Math.ceil(h);
      ctx.setTransform(canvas.width / w, 0, 0, canvas.height / h, 0, 0);
      ctx.imageSmoothingEnabled = false;
      tileFloor(floor, width, height, cell);
    }
    actor = cell * W.actorScale;
    const key = [w, h, cell, band.top, band.height].join("/");
    if (key !== pathLayout) {
      pathLayout = key;
      candidates = titleRouteCandidates({ width: w, height: h }, band, actor);
      startRoutes(now);
    }
    dirty = true;
    layoutDirty = false;
  }

  /** @param {number} seed */
  function changeParty(seed) {
    party = nextTitleParties(seed, party);
    groups = party.groups.map((members, i) => members.map((m, index) => titleCompanion(m, i * W.followers + index + 1)));
  }

  /** @param {number} now */
  function startRoutes(now) {
    if (!party) return;
    plan = chooseTitleRoutes(candidates, party.seed, actor, width < W.singlePartyWidth && height > width, previousDirections);
    startedAt = now;
  }

  /** @param {number} now */
  function draw(now) {
    if (!party) return;
    const bounds = canvas.getBoundingClientRect(), { width: w, height: h } = bounds;
    if (w < 1 || h < 1) return;
    const scale = Math.min(window.devicePixelRatio || 1, W.maxPixelRatio);
    if (layoutDirty || w !== width || h !== height || scale !== ratio) layout(bounds, scale, now);
    if (quality === "off" && !dirty) return;
    dirty = false;
    ctx.drawImage(floor, 0, 0);
    if (!plan.routes.length) {
      lightFloor(ctx, shade, []);
      return;
    }
    const duration = Math.max(...plan.routes.map(route => route.duration + route.delay));
    if (quality !== "off" && now - startedAt >= duration) {
      for (const [i, route] of plan.routes.entries()) previousDirections[i] = route.direction;
      changeParty(plan.seed);
      startRoutes(now);
    }
    const looks = [look, look === HERO_CHOICES[0].id ? HERO_CHOICES[1].id : HERO_CHOICES[0].id];
    const visible = plan.routes.map((route, i) => {
      const elapsed = now - startedAt - route.delay;
      if (elapsed < 0 && quality !== "off") return null;
      const frame = titleFrame(elapsed, route.duration, quality);
      return placeParty(ctx, actor, route, frame, groups[i], looks[i], quality);
    }).filter(view => view !== null);
    lightFloor(ctx, shade, visible.map(view => view.light));
    const actors = visible.flatMap(view => view.actors).sort((a, b) => a.y - b.y);
    for (const actor of actors) actor.shadow();
    for (const actor of actors) actor.draw();
  }

  return {
    canvas,
    /** @param {number} seed */
    start(seed) { party = null; pathLayout = ""; previousDirections = []; dirty = layoutDirty = true; changeParty(seed); },
    /** @param {Quality} next @param {HeroLook} heroLook @param {number} now */
    update(next, heroLook, now) {
      if (next === quality && look === heroLook) return;
      if (next !== "off" && quality === "off") startRoutes(now);
      quality = next;
      look = heroLook;
      dirty = true;
      draw(now);
    },
    draw,
  };
}
