import { COLOR } from "@kit/styles";
import { HERO_CHOICES, PREVIEW as T } from "../data/hero-preview.js";
import { TILE_ART, TILE_PALETTES } from "../data/sprites/index.js";
import { spriteCanvas } from "./sprite-cache.js";
import { heroImage } from "./hero.js";

const root = /** @type {HTMLElement} */ (document.querySelector("main"));
for (const [key, color] of Object.entries(COLOR)) root.style.setProperty("--" + key, color);
document.body.style.setProperty("--background", COLOR.background);
document.body.style.setProperty("--text", COLOR.text);
root.innerHTML = T.markup;
document.title = T.title;
for (const [tag, text] of Object.entries({ small:T.subtitle, h1:T.title, h2:T.sample, footer:T.note })) {
  const el = root.querySelector(tag);
  if (el) el.textContent = text;
}
const current = heroImage({weapon:null,armor:null,accessory:null},"s","idle",0);
const size = /** @type {HTMLSelectElement} */ (root.querySelector("select"));
for (const px of T.sizes) size.add(new Option(px + " px", String(px)));
/** @type {typeof HERO_CHOICES[number]} */
let choice = HERO_CHOICES[0];

/** @param {HTMLCanvasElement} canvas @param {Pick<typeof current, "rows" | "palette">} art */
function stage(canvas, art) {
  const cell = Number(size.value);
  const cols = Math.max(1, Math.floor((canvas.parentElement?.clientWidth ?? cell) / cell));
  canvas.width = cols * cell;
  canvas.height = cell * 3;
  const ctx = /** @type {CanvasRenderingContext2D} */ (canvas.getContext("2d"));
  ctx.imageSmoothingEnabled = false;
  const floors = TILE_ART.floor;
  for (let y = 0; y < 3; y++) for (let x = 0; x < cols; x++) {
    const tile = floors[(x + y * 3) % floors.length];
    ctx.drawImage(spriteCanvas(tile, TILE_PALETTES.lit, 1), x * cell, y * cell, cell, cell);
  }
  ctx.drawImage(spriteCanvas(art.rows,art.palette,1), (canvas.width - cell) / 2, cell, cell, cell);
}
function update() {
  for (const b of root.querySelectorAll("button")) b.setAttribute("aria-pressed", String(b.value === choice.id));
  const [before,after] = root.querySelectorAll("figure canvas");
  stage(/** @type {HTMLCanvasElement} */(before), current);
  stage(/** @type {HTMLCanvasElement} */(after), choice.sprite);
  const captions = root.querySelectorAll("figcaption");
  captions[0].textContent = T.current + " · 16×16";
  captions[1].textContent = choice.id + " · " + choice.name + " · " + T.size + "×" + T.size;
}
for (const item of HERO_CHOICES) {
  const button = document.createElement("button");
  button.value = item.id;
  const top = document.createElement("header");
  const badge = document.createElement("span");
  badge.textContent = T.selected;
  top.append(item.id, badge);
  const name = document.createElement("strong");
  name.textContent = item.name;
  const detail = document.createElement("p");
  detail.textContent = item.detail;
  button.append(top, spriteCanvas(item.sprite.rows,item.sprite.palette,T.zoom),name,detail);
  button.onclick = () => { choice = item; update(); };
  root.querySelector("#choices")?.append(button);
}
size.onchange = update;
new ResizeObserver(update).observe(root);
update();
