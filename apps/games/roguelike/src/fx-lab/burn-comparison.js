import { BURN_SAMPLES, STAGE } from "../data/fx-lab/config.js";
import { BURN } from "../data/burn.js";
import { BURN_AURA } from "../data/burn-aura.js";
import { HERO_LOOK } from "../data/hero-look.js";
import { IV_RANGE } from "../data/rules.js";
import { SPRITE_SIZE, TILE_ART, TILE_PALETTES } from "../data/sprites/index.js";
import { uniformIvs } from "../core/stats.js";
import { auraPainter } from "../ui/actor-aura.js";
import { actorPainter } from "../ui/actor-draw.js";
import { frameOf } from "../ui/combat-fx.js";
import { spriteCanvas } from "../ui/sprite-cache.js";
import { select, el } from "./settings.js";

/** 1 枚に見せる広さ（マス） */
const VIEW_CELLS = 3;

/** 炎上の段階 1〜3 を、ふつうの敵・大きい敵・主人公・SS の仲間で、本編と同じ描画で並べて動かす（GD 262 章）。開いている間だけ描く。
 * @param {HTMLElement} root
 * @param {() => import("../ui/ss-aura.js").Quality} quality
 * @param {() => boolean} reduced */
export function createBurnComparison(root, quality, reduced) {
  const { cell } = STAGE;
  if (location.hash === "#burn-comparison") root.setAttribute("open", "");
  const floor = spriteCanvas(TILE_ART.floor[0], TILE_PALETTES.lit, cell / SPRITE_SIZE);
  const panels = [...root.querySelectorAll("figure")].map((figure, i) => {
    const sample = BURN_SAMPLES.find((s) => s.id === figure.dataset.who) ?? BURN_SAMPLES[0];
    const size = sample.size ?? 1;
    const at = (VIEW_CELLS - size) / 2;
    const unit = { id: i + 1, x: at, y: at, size, ivs: uniformIvs(sample.iv ?? IV_RANGE.min), ail: { sleep: 0, poison: 0, bind: 0, burn: BURN.turns, burnStage: Number(figure.dataset.stage) } };
    const canvas = /** @type {HTMLCanvasElement} */ (figure.querySelector("canvas"));
    canvas.width = canvas.height = cell * VIEW_CELLS;
    const ctx = /** @type {CanvasRenderingContext2D} */ (canvas.getContext("2d"));
    ctx.imageSmoothingEnabled = false;
    return { figure, ctx, unit, sample };
  });
  const [stage, who] = [select("burn-stage"), select("burn-who")];
  stage.onchange = who.onchange = () => {
    for (const { figure } of panels) figure.hidden = (stage.value !== "" && figure.dataset.stage !== stage.value) || (who.value !== "" && figure.dataset.who !== who.value);
  };
  let flare = { up: true, at: -Infinity };
  el("burn-up").onclick = () => { flare = { up: true, at: performance.now() }; };
  el("burn-again").onclick = () => { flare = { up: false, at: performance.now() }; };
  /** @param {number} now */
  const tick = (now) => {
    requestAnimationFrame(tick);
    if (!root.hasAttribute("open")) return;
    const t = Math.max(0, now - flare.at) / (flare.up ? BURN_AURA.up : BURN_AURA.again).duration;
    for (const { figure, ctx, unit, sample } of panels) {
      if (figure.hidden) continue;
      for (let i = 0; i < VIEW_CELLS ** 2; i++) ctx.drawImage(floor, (i % VIEW_CELLS) * cell, Math.floor(i / VIEW_CELLS) * cell);
      const active = t < 1 && (flare.up || unit.ail.burnStage === BURN.max);
      const fx = frameOf(active ? [{ data: { kind: "flare", unit: unit.id, up: flare.up }, t }] : []);
      const painter = actorPainter(ctx, cell, now, fx);
      const aura = auraPainter(ctx, cell, cell / SPRITE_SIZE, now, fx, reduced(), quality());
      const monster = sample.species ? { ...unit, species: sample.species } : null;
      const actor = monster ? painter.monster(monster) : painter.hero({ ...unit, equipment: { weapon: null, armor: null, accessory: null } }, HERO_LOOK.default);
      actor.shadow();
      if (monster) aura.rank(monster, actor.figure, true);
      aura.burn(unit, true);
      if (sample.ally) actor.ring();
      actor.draw();
      if (monster) aura.rank(monster, actor.figure, false);
      aura.burn(unit, false);
    }
  };
  requestAnimationFrame(tick);
}
