import { HERO_COMPARISON_SPECIES, STAGE } from "../data/fx-lab/config.js";
import { SPRITE_SIZE, TILE_ART, TILE_PALETTES } from "../data/sprites/index.js";
import { HERO_CHOICES } from "../data/hero-look.js";
import { HERO_BOARD_SIZE } from "../data/sprites/hero-pixel.js";
import { actorPainter } from "../ui/actor-draw.js";
import { heroImage } from "../ui/hero.js";
import { monsterLook } from "../ui/nushi-look.js";
import { spriteCanvas } from "../ui/sprite-cache.js";

const bare = { weapon: null, armor: null, accessory: null };

/** A・B の選択画面と盤面の絵を同時に比較する。 @param {HTMLElement} root */
export function createHeroComparison(root) {
  const { cell } = STAGE;
  const above = (HERO_BOARD_SIZE.height - SPRITE_SIZE) * (cell / SPRITE_SIZE);
  if (location.hash === "#hero-comparison") root.setAttribute("open", "");
  const panels = [...root.querySelectorAll("canvas")].map(canvas => {
    canvas.width = cell;
    canvas.height = cell + above;
    const ctx = /** @type {CanvasRenderingContext2D} */ (canvas.getContext("2d"));
    ctx.imageSmoothingEnabled = false;
    return { ctx, painter: actorPainter(ctx, cell, 0, null) };
  });
  const floor = spriteCanvas(TILE_ART.floor[0], TILE_PALETTES.lit, cell / SPRITE_SIZE);
  const monster = monsterLook({ species: HERO_COMPARISON_SPECIES });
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
    const heroes = HERO_CHOICES.flatMap(({ id, sprite }) => {
      const current = heroImage(bare, facing, pose, index, id);
      return [{ frames: [sprite.rows], palette: sprite.palette }, { frames: [current.rows], palette: current.palette }];
    });
    const samples = [...heroes, monster];
    panels.forEach(({ ctx, painter }, i) => {
      ctx.clearRect(0, 0, cell, cell + above);
      ctx.drawImage(floor, 0, above);
      const { frames, palette } = samples[i];
      painter.drawActor(frames, palette, 0, above / cell, "");
    });
  };
}
