import { STAGE } from "../data/fx-lab/config.js";
import { SPRITE_SIZE, TILE_ART, TILE_PALETTES } from "../data/sprites/index.js";
import { HERO_CHOICES } from "../data/hero-look.js";
import { actorPainter } from "../ui/actor-draw.js";
import { heroImage } from "../ui/hero.js";
import { spriteCanvas } from "../ui/sprite-cache.js";

const bare = { weapon: null, armor: null, accessory: null };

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
   */
  return (facing, poseValue) => {
    const key = `${facing}/${poseValue}`;
    if (key === previous) return;
    previous = key;
    const pose = poseValue === "idle" ? "idle" : "walk";
    const index = Number(poseValue === "step-two");
    const heroes = HERO_CHOICES.map(({ id }) => heroImage(bare, facing, pose, index, id));
    panels.forEach(({ ctx, painter }, i) => {
      ctx.drawImage(floor, 0, 0);
      const { rows, palette } = heroes[Math.floor(i / 2)];
      painter.drawActor([rows], palette, 0, 0, "", 1, i % 2 === 0 ? "plain" : "outline");
    });
  };
}
