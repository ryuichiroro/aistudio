import { AURA_SAMPLES, STAGE } from "../data/fx-lab/config.js";
import { EPIC_GEAR } from "../data/epic-gear.js";
import { IV_RANGE } from "../data/rules.js";
import { SPRITE_SIZE, TILE_ART, TILE_PALETTES } from "../data/sprites/index.js";
import { auraOf, rankOf, uniformIvs } from "../core/stats.js";
import { auraPainter } from "../ui/actor-aura.js";
import { actorPainter } from "../ui/actor-draw.js";
import { monsterLook } from "../ui/nushi-look.js";
import { cardGlow } from "../ui/rank-aura.js";
import { makePixelated, spriteCanvas } from "../ui/sprite-cache.js";
import { withSparkle } from "../ui/sparkle.js";
import { setSsAuraQuality, withSsAura } from "../ui/ss-aura-dom.js";
import { createSpriteCanvas } from "@kit/pixel";

/** SS・色違い・ぬし・エピックのオーラを、本編と同じ描画で並べて動かす（上は盤面、下はカード）。開いている間だけ描く。
 * @param {HTMLElement} root
 * @param {() => import("../ui/ss-aura.js").Quality} quality
 * @param {() => boolean} reduced */
export function createAuraComparison(root, quality, reduced) {
  const { cell } = STAGE;
  const scale = cell / SPRITE_SIZE;
  if (location.hash === "#aura-comparison") root.setAttribute("open", "");
  const floor = spriteCanvas(TILE_ART.floor[0], TILE_PALETTES.lit, scale);
  const panels = [...root.querySelectorAll("figure")].map((figure, i) => {
    const sample = AURA_SAMPLES[i];
    const unit = { id: i + 1, x: 0.5, y: 0.75, species: sample.species, shiny: !!sample.shiny, nushi: !!sample.nushi, ivs: uniformIvs(sample.iv ?? IV_RANGE.min) };
    const canvas = /** @type {HTMLCanvasElement} */ (figure.querySelector("canvas"));
    canvas.width = canvas.height = cell * 2;
    const ctx = /** @type {CanvasRenderingContext2D} */ (canvas.getContext("2d"));
    ctx.imageSmoothingEnabled = false;
    const look = monsterLook(unit);
    const icon = createSpriteCanvas(look.frames[0], look.palette, scale - 1);
    makePixelated(icon);
    icon.style.filter = cardGlow(unit, scale - 1);
    figure.querySelector("[data-card]")?.append(withSparkle(withSsAura(icon, auraOf(rankOf(unit.ivs)), look.frames[0], look.palette), unit.shiny ? "shiny" : null));
    return { ctx, unit, epic: !!sample.epic };
  });
  /** @param {number} now */
  const tick = (now) => {
    requestAnimationFrame(tick);
    if (!root.hasAttribute("open")) return;
    setSsAuraQuality(quality());
    for (const { ctx, unit, epic } of panels) {
      for (const [x, y] of [[0, 0], [1, 0], [0, 1], [1, 1]]) ctx.drawImage(floor, x * cell, y * cell);
      const actor = actorPainter(ctx, cell, now, null).monster(unit);
      const aura = auraPainter(ctx, cell, scale, now, null, reduced(), quality());
      actor.shadow();
      if (epic) aura.epic(unit.x, unit.y, unit.id, true, EPIC_GEAR.wornAura);
      aura.rank(unit, actor.figure, true);
      actor.draw();
      aura.rank(unit, actor.figure, false);
      if (epic) aura.epic(unit.x, unit.y, unit.id, false, EPIC_GEAR.wornAura);
      aura.shiny(unit);
    }
  };
  requestAnimationFrame(tick);
}
