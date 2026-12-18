import { HERO_LOOK } from "../data/hero-look.js";
// プレビューごとに合成用の透明レイヤーを持つ。ゲームの状態や設定には触れない。
import { STAGE } from "../data/fx-lab/config.js";
import { MONSTER_SPRITES, SPRITE_SIZE } from "../data/sprites/index.js";
import { actorPainter } from "../ui/actor-draw.js";
import { drawAllyRing } from "../ui/board-marks.js";
import { drawFlash, drawOverlays } from "../ui/fx-draw.js";
import { heroFrame, heroImage } from "../ui/hero.js";
import { monsterLook } from "../ui/nushi-look.js";
import { makePixelated } from "../ui/sprite-cache.js";

/** @typedef {import("../ui/fx.js").FxFrame} FxFrame */
/** @typedef {import("../data/fx-lab/config.js").Config} Config */
/** @typedef {import("./scene.js").Actor} Actor */

const { cell, width, height } = STAGE;
const bare = { weapon: null, armor: null, accessory: null };

/** @param {HTMLCanvasElement} canvas */
function surface(canvas) {
  canvas.width = width;
  canvas.height = height;
  makePixelated(canvas);
  const ctx = /** @type {CanvasRenderingContext2D} */ (canvas.getContext("2d"));
  ctx.imageSmoothingEnabled = false;
  return ctx;
}

/** @param {CanvasRenderingContext2D} ctx @param {readonly Actor[]} actors @param {FxFrame} frame @param {number} elapsed @param {import("../data/hero-look.js").HeroLook} lookId */
function characters(ctx, actors, frame, elapsed, lookId) {
  const painter = actorPainter(ctx, cell, elapsed, frame);
  painter.drawFallen();
  for (const a of actors) {
    const key = String(a.id);
    const offset = frame.offsets[key];
    if (a.species === null) {
      const { pose, index } = heroFrame({ x: a.x, y: a.y, movedAt: -Infinity }, elapsed, !!offset);
      const hero = heroImage(bare, a.facing, pose, index, lookId);
      painter.drawActor([hero.rows], hero.palette, a.x, a.y, key);
      continue;
    }
    const look = monsterLook({ species: a.species, nushi: a.nushi });
    const attack = MONSTER_SPRITES[a.species].attack;
    const x = Math.round((a.x + (offset?.x ?? 0)) * cell);
    const y = Math.round((a.y + (offset?.y ?? 0)) * cell);
    const ring = (/** @type {boolean} */ front) => drawAllyRing(ctx, x, y, cell, cell / SPRITE_SIZE, front);
    if (a.ally) ring(false);
    painter.drawActor(attack && offset && !a.ally ? [attack] : look.frames, look.palette, a.x, a.y, key, a.size);
    if (a.ally) ring(true);
  }
}

/**
 * 弾の現在地を基準に拡縮し、発射元や着弾点を変えない。
 * @param {CanvasRenderingContext2D} layer @param {FxFrame} frame @param {Config} tuning
 */
function effects(layer, frame, tuning) {
  layer.clearRect(0, 0, width, height);
  let count = 0;
  for (const overlay of frame.overlays) {
    const { effect: e, t } = overlay;
    if (e.kind === "fallen" || (tuning.color && e.kind === "popup")) continue;
    const x = (e.at.x + 0.5 + (e.kind === "shot" ? (e.to.x - e.at.x) * t : 0)) * cell;
    const y = (e.at.y + 0.5 + (e.kind === "shot" ? (e.to.y - e.at.y) * t : 0)) * cell;
    layer.save();
    if (e.kind !== "popup") {
      layer.translate(x, y);
      layer.scale(tuning.size, tuning.size);
      layer.translate(-x, -y);
    }
    count += drawOverlays(layer, [overlay], cell, tuning);
    layer.restore();
  }
  if (tuning.color) {
    layer.save();
    layer.globalCompositeOperation = "source-in";
    layer.fillStyle = tuning.color;
    layer.fillRect(0, 0, width, height);
    layer.restore();
    // 数字と技名は本編の色・縁取りを維持する。
    drawOverlays(layer, frame.overlays.filter(o => o.effect.kind === "popup"), cell);
  }
  return count;
}

/** 本編と同じ駒・戦闘演出を描く独立したステージを作る。
 * @param {HTMLCanvasElement} canvas */
export function createStage(canvas) {
  const ctx = surface(canvas);
  const layer = surface(document.createElement("canvas"));
  return {
    /** @param {{actors: readonly Actor[]}} scene @param {FxFrame} frame @param {Config} tuning
     * @param {number} elapsed 再生時刻（ms） @param {import("../data/hero-look.js").HeroLook} [lookId] @returns {number} 描いた粒の数 */
    draw(scene, frame, tuning, elapsed, lookId = HERO_LOOK.default) {
      ctx.clearRect(0, 0, width, height);
      ctx.save();
      ctx.translate(Math.round(frame.shake.x * cell * tuning.shake), Math.round(frame.shake.y * cell * tuning.shake));
      characters(ctx, scene.actors, frame, elapsed, lookId);
      const count = effects(layer, frame, tuning);
      ctx.globalAlpha = tuning.opacity;
      ctx.drawImage(layer.canvas, 0, 0);
      ctx.restore();
      drawFlash(ctx, Math.min(1, frame.flash * tuning.glow * tuning.opacity), width, height);
      return count;
    },
  };
}
