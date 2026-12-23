import { STAGE } from "../data/fx-lab/config.js";
import { heroArt } from "../data/hero-look.js";
import { heroImage } from "../ui/hero.js";
import { spriteCanvas } from "../ui/sprite-cache.js";

/** @type {readonly { pose: import("../data/sprites/index.js").HeroPose, index: number }[]} 列の並び（1 列目は元絵） */
const FRAMES = [{ pose: "idle", index: 0 }, { pose: "idle", index: 1 }, { pose: "walk", index: 0 }, { pose: "walk", index: 1 }, { pose: "attack", index: 0 }];

/** 選んだ主人公と武器の、8 方向・全コマの表。1 列目に元絵を並べて見比べる。
 * @param {HTMLElement} root data-dir の付いた行に、列の数だけ canvas がある */
export function createHeroFramesSheet(root) {
  if (location.hash === "#hero-frames") root.setAttribute("open", "");
  const rows = /** @type {HTMLElement[]} */ ([...root.querySelectorAll("[data-dir]")]);
  let previous = "";
  /** @param {import("../data/hero-look.js").HeroId} look @param {string | null} weapon */
  return (look, weapon) => {
    const key = `${look}/${weapon}`;
    if (key === previous) return;
    previous = key;
    const equipment = { weapon, armor: null, accessory: null };
    for (const row of rows) {
      const facing = /** @type {import("@kit/grid").Dir} */ (row.dataset.dir);
      const images = [heroArt(look).sprite, ...FRAMES.map(({ pose, index }) => heroImage(equipment, facing, pose, index, look))];
      row.querySelectorAll("canvas").forEach((canvas, i) => {
        const { rows: art, palette } = images[i];
        canvas.width = canvas.height = STAGE.cell;
        canvas.getContext("2d")?.drawImage(spriteCanvas(art, palette, STAGE.cell / art.length), 0, 0);
      });
    }
  };
}
