// 開発用ページ（sprites.html）の比較表示（GD 27.2）: 全部の景色（色違いの見た目も。GD 36.2）の床の上に全部のアイテムを並べ、下の段に同じ床の飾りを並べる。
import { THEMES, lookCount, themeById, themeKey } from "../data/themes/index.js";
import { ITEMS } from "../data/items.js";
import { ITEM_SPRITES, SPRITE_SIZE } from "../data/sprites/index.js";
import { THEME } from "../data/view.js";
import { COMPARE_SHEET as T } from "../data/board-view.js";
import { spriteCanvas, makePixelated } from "./sprite-cache.js";
import { drawItemShadow } from "./board-marks.js";

/**
 * 比較表示の節を作る（景色の見た目ごとに 1 枚の canvas。上の段がアイテム、下の段が飾り）。
 * @returns {HTMLElement}
 */
export function createCompareSheet() {
  const el = document.createElement("section");
  const h = document.createElement("h2");
  h.style.fontSize = "1em";
  h.textContent = T.title;
  const note = document.createElement("p");
  Object.assign(note.style, { color: THEME.muted, fontSize: "0.85em" });
  note.textContent = T.note;
  el.append(h, note);
  const cell = SPRITE_SIZE * T.scale;
  for (const t of THEMES.flatMap((x) => Array.from({ length: lookCount(x.id) }, (_, i) => themeById(themeKey(x.id, i))))) {
    const canvas = document.createElement("canvas");
    canvas.width = ITEMS.length * cell;
    canvas.height = 2 * cell;
    makePixelated(canvas);
    const ctx = /** @type {CanvasRenderingContext2D} */ (canvas.getContext("2d"));
    const pal = t.palettes.lit;
    ITEMS.forEach((it, i) => {
      for (let row = 0; row < 2; row++) ctx.drawImage(spriteCanvas(t.floor[(i + row) % t.floor.length], pal, T.scale), i * cell, row * cell);
      drawItemShadow(ctx, i * cell, 0, cell);
      const sprite = ITEM_SPRITES[it.id];
      ctx.drawImage(spriteCanvas(sprite.rows, sprite.palette, T.scale), i * cell, 0);
      const deco = t.decos[i % t.decos.length];
      ctx.drawImage(spriteCanvas(deco.rows, pal, T.scale), i * cell, cell);
    });
    const cap = document.createElement("div");
    Object.assign(cap.style, { fontSize: "0.8em", color: THEME.muted, margin: "8px 0 2px" });
    cap.textContent = T.theme(t.name, t.decos.map((d) => d.label));
    const wrap = document.createElement("div");
    wrap.style.overflowX = "auto";
    wrap.append(canvas);
    el.append(cap, wrap);
  }
  return el;
}
