import { STAGE } from "../data/fx-lab/config.js";
import { SPRITE_SIZE, TILE_ART, TILE_PALETTES } from "../data/sprites/index.js";
import { HERO_CHOICES } from "../data/hero-look.js";
import { actorPainter } from "../ui/actor-draw.js";
import { CLIP_TIMING } from "../data/actor-animation.js";
import { spriteCanvas } from "../ui/sprite-cache.js";

/** A・B の選択画面と盤面の絵を同時に比較する。 @param {HTMLElement} root */
export function createHeroComparison(root) {
  const { cell } = STAGE;
  if (location.hash === "#hero-comparison") root.setAttribute("open", "");
  const panels = [...root.querySelectorAll("canvas")].map(canvas => {
    canvas.width = canvas.height = cell;
    const ctx = /** @type {CanvasRenderingContext2D} */ (canvas.getContext("2d"));
    ctx.imageSmoothingEnabled = false;
    return { ctx, painter: actorPainter(ctx, cell, 0, null) };
  });
  const floor = spriteCanvas(TILE_ART.floor[0], TILE_PALETTES.lit, cell / SPRITE_SIZE);
  let previous = "";
  /**
   * @param {import("@kit/grid").Dir} facing
   * @param {string} poseValue
   * @param {string | null} weapon
   */
  return (facing, poseValue, weapon) => {
    const key = `${facing}/${poseValue}/${weapon}`;
    if (key === previous) return;
    previous = key;
    const movedAt = poseValue === "idle" ? -Infinity : poseValue === "step-two" ? -CLIP_TIMING.walk[0] : 0;
    const equipment = { weapon, armor: null, accessory: null };
    panels.forEach(({ ctx, painter }, i) => {
      ctx.drawImage(floor, 0, 0);
      const hero = painter.hero({ x: 0, y: 0, movedAt, facing, equipment }, HERO_CHOICES[Math.floor(i / 2)].id, i % 2 === 0 ? "plain" : "outline");
      hero.shadow();
      hero.draw();
    });
  };
}
