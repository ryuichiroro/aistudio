// 開発用ページ（sprites.html）: 全部の絵と色違い・暗い版を並べる。ゲーム本体からは使わない。
import { composeLayers, pickFrame } from "@kit/pixel";
import { THEMES, lookCount, themeById, themeKey } from "../data/themes/index.js";
import { STAIRS } from "../data/sprites/tiles.js";
import { TILE } from "../data/dungeon.js";
import { themeTileLayers } from "./scenery.js";
import { MUSIC_SHEET } from "../data/sound.js";
import { createCompareSheet } from "./compare-sheet.js";
import { SPECIES } from "../data/monsters.js";
import { nushiLook } from "./nushi-look.js";
import { LINEAGES } from "../data/lineages.js";
import { ITEMS } from "../data/items.js";
import { heroImage } from "./hero.js";
import { EQUIP_SLOTS } from "../data/rules.js";
import { IDLE_FRAME_MS, TILE_PALETTES, TILE_ART, PLAYER, WORN_GEAR, MONSTER_SPRITES, ITEM_SPRITES, BOSS_TILES } from "../data/sprites/index.js";
import { THEME, SPRITE_SHEET as T } from "../data/view.js";
import { spriteCanvas, makePixelated } from "./sprite-cache.js";

/** @typedef {import("@kit/pixel").Pixmap} Pixmap */
/** @typedef {import("@kit/pixel").Palette} Palette */

/** アニメ表示の canvas と、その絵 */
/** @type {{ canvas: HTMLCanvasElement, frames: readonly Pixmap[], palette: Palette }[]} */
const animated = [];

/**
 * 絵 1 枚と見出しの組。
 * @param {string} label
 * @param {readonly Pixmap[]} frames 1 コマなら静止、2 コマ以上ならアニメ
 * @param {Palette} palette
 * @returns {HTMLElement}
 */
function figure(label, frames, palette) {
  const fig = document.createElement("figure");
  Object.assign(fig.style, { margin: "0", display: "flex", flexDirection: "column", alignItems: "center", gap: "4px" });
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = spriteCanvas(frames[0], palette, T.scale).width;
  makePixelated(canvas);
  if (frames.length > 1) animated.push({ canvas, frames, palette });
  drawInto(canvas, frames[0], palette);
  const caption = document.createElement("figcaption");
  caption.style.fontSize = "0.8em";
  caption.style.color = THEME.muted;
  caption.textContent = label;
  fig.append(canvas, caption);
  return fig;
}

/**
 * @param {HTMLCanvasElement} canvas
 * @param {Pixmap} rows
 * @param {Palette} palette
 */
function drawInto(canvas, rows, palette) {
  const ctx = /** @type {CanvasRenderingContext2D} */ (canvas.getContext("2d"));
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  ctx.drawImage(spriteCanvas(rows, palette, T.scale), 0, 0);
}

/**
 * キャラの 1 行: 各コマの静止とアニメ。
 * @param {string} label
 * @param {readonly Pixmap[]} frames
 * @param {Palette} palette
 * @returns {HTMLElement[]}
 */
function characterFigures(label, frames, palette) {
  return [
    ...frames.map((rows, i) => figure(`${label} ${T.frame(i + 1)}`, [rows], palette)),
    figure(`${label} ${T.animated}`, frames, palette),
  ];
}

/** @type {readonly { pose: import("../data/sprites/index.js").HeroPose, index: number }[]} 主人公の全コマ */
const HERO_FRAMES = /** @type {const} */ (["idle", "walk", "attack"]).flatMap((pose) => PLAYER.views.side.poses[pose].map((_, index) => ({ pose, index })));
/** 一覧に並べる向きの順 @type {readonly import("@kit/grid").Dir[]} */
const FACINGS = Object.freeze(["s", "sw", "w", "nw", "n", "ne", "e", "se"]);

/**
 * 主人公の全部の向き × コマに装備を重ねた絵（向きごとに 1 行）。
 * @param {string} title
 * @param {import("./hero.js").Worn} worn
 * @returns {HTMLElement[]}
 */
function heroSections(title, worn) {
  return FACINGS.map((facing) => section(`${title}: ${T.dirNames[facing]}`, HERO_FRAMES.map(({ pose, index }) => {
    const img = heroImage(worn, facing, pose, index);
    return figure(T.poseName(pose, index + 1), [img.rows], img.palette);
  })));
}

/**
 * 装備の組み合わせ 1 つを、全部の向きとコマを順に見せるアニメにする。
 * @param {import("./hero.js").Worn} worn
 * @returns {HTMLElement}
 */
function comboFigure(worn) {
  const images = FACINGS.flatMap((facing) => HERO_FRAMES.map(({ pose, index }) => heroImage(worn, facing, pose, index)));
  const names = EQUIP_SLOTS.map((slot) => worn[slot]).filter((id) => id !== null).map((id) => ITEMS.find((it) => it.id === id)?.name ?? id);
  return figure(names.join("・") || T.bare, images.map((i) => i.rows), images[0].palette);
}

/** @param {"weapon" | "armor" | "accessory"} slot @returns {(string | null)[]} 何も着けないを含む、その枠の装備 id */
const choices = (slot) => [null, ...ITEMS.filter((it) => it.slot === slot && WORN_GEAR[it.id]).map((it) => it.id)];
const NONE = Object.freeze({ weapon: null, armor: null, accessory: null });

/**
 * 見出しと横並びの絵。
 * @param {string} title
 * @param {HTMLElement[]} items
 * @returns {HTMLElement}
 */
function section(title, items) {
  const el = document.createElement("section");
  const h = document.createElement("h2");
  h.style.fontSize = "1em";
  h.textContent = title;
  const row = document.createElement("div");
  Object.assign(row.style, { display: "flex", flexWrap: "wrap", gap: "16px", alignItems: "flex-end" });
  row.append(...items);
  el.append(h, row);
  return el;
}

const root = document.getElementById("app");
if (!root) throw new Error("#app not found");
document.body.style.background = THEME.background;
document.body.style.color = THEME.text;
document.body.style.fontFamily = THEME.font;
const h1 = document.createElement("h1");
h1.style.fontSize = "1.2em";
h1.textContent = T.title;

const tileItems = Object.entries(TILE_ART).flatMap(([name, variants]) =>
  variants.flatMap((rows, i) => [
    figure(`${name}${i + 1} ${T.lit}`, [rows], TILE_PALETTES.lit),
    figure(`${name}${i + 1} ${T.seen}`, [rows], TILE_PALETTES.seen),
  ]));

const B = BOSS_TILES;
const bossItems = [
  ...[...B.floor, ...B.wall, B.pillar, B.circle].flatMap((rows, i) => [
    figure(`${i + 1} ${T.lit}`, [rows], B.palettes.lit),
    figure(`${i + 1} ${T.seen}`, [rows], B.palettes.seen),
  ]),
  figure(T.animated, B.candle, B.palettes.lit),
];

/**
 * 景色 1 つ（GD 22.3）: 並べた例、床・壁・階段・飾り（床に重ねる）の見えている / 見たことがある版。
 * @param {import("../data/themes/index.js").Theme} t
 * @returns {HTMLElement}
 */
function themeSection(t) {
  const rows = ["WWWWWWWWWW", "W....W...W", "W..B.....W", "W......>.W", "WWWWWWWWWW"];
  const sample = document.createElement("canvas");
  const cell = 16 * T.scale / 2;
  sample.width = rows[0].length * cell;
  sample.height = rows.length * cell;
  makePixelated(sample);
  const ctx = sample.getContext("2d");
  rows.forEach((line, y) => [...line].forEach((c, x) => {
    const tile = c === "W" ? TILE.wall : c === "B" ? TILE.block : c === ">" ? TILE.stairs : TILE.floor;
    for (const l of themeTileLayers(t.id, tile, x + 3, y + 5, x < 7)) ctx?.drawImage(spriteCanvas(l.rows, l.palette, T.scale / 2), x * cell, y * cell);
  }));
  const fig = document.createElement("figure");
  Object.assign(fig.style, { margin: "0", display: "flex", flexDirection: "column", alignItems: "center", gap: "4px" });
  const cap = document.createElement("figcaption");
  cap.style.fontSize = "0.8em";
  cap.style.color = THEME.muted;
  cap.textContent = T.sample;
  fig.append(sample, cap);
  /** @param {string} label @param {import("@kit/pixel").Pixmap} rows */
  const both = (label, rows) => [figure(`${label} ${T.lit}`, [rows], t.palettes.lit), figure(`${label} ${T.seen}`, [rows], t.palettes.seen)];
  const decos = t.decos.map((d) => composeLayers([{ rows: t.floor[0], palette: t.palettes.lit }, { rows: d.rows, palette: t.palettes.lit }]));
  return section(T.theme(t.name, t.floors), [
    fig,
    ...t.floor.flatMap((r, i) => both(`floor${i + 1}`, r)),
    ...t.wall.flatMap((r, i) => both(`wall${i + 1}`, r)),
    ...both("stairs", STAIRS),
    ...decos.map((d, i) => figure(`${t.decos[i].label}${t.decos[i].block ? T.blockTag : ""}`, [d.rows], d.palette)),
  ]);
}

const musicLink = Object.assign(document.createElement("a"), { href: "?music", textContent: MUSIC_SHEET.title }); // 曲の試聴は軽い別ページ（GD 168 章）
musicLink.style.color = THEME.accent;

root.replaceChildren(
  h1,
  musicLink,
  createCompareSheet(),
  ...THEMES.flatMap((t) => Array.from({ length: lookCount(t.id) }, (_, i) => themeSection(themeById(themeKey(t.id, i))))),
  section(T.tiles, tileItems),
  section(T.bossRoom, bossItems),
  ...heroSections(`${T.player} ${T.bare}`, NONE),
  ...ITEMS.filter((it) => it.slot && WORN_GEAR[it.id]).flatMap((it) => heroSections(`${T.heroGear} ${it.name}`, { ...NONE, [/** @type {string} */ (it.slot)]: it.id })),
  section(T.heroCombos, choices("weapon").flatMap((weapon) => choices("armor").flatMap((armor) => choices("accessory").map((accessory) => comboFigure({ weapon, armor, accessory }))))),
  section(T.items, ITEMS.map((it) => figure(it.name, [ITEM_SPRITES[it.id].rows], ITEM_SPRITES[it.id].palette))),
  ...LINEAGES.flatMap((l) => SPECIES.filter((s) => s.lineage === l.id)).map((s) => { // 系統ごとに並べる（GD 30 章）
    const sprite = MONSTER_SPRITES[s.id];
    const lineage = /** @type {import("../data/lineages.js").Lineage} */ (LINEAGES.find((l) => l.id === s.lineage));
    return section(`${T.monsters} ${T.lineage(lineage.name)}: ${s.name}`, [
      ...characterFigures(T.normal, sprite.frames, sprite.palette),
      ...(s.boss ? [] : characterFigures(T.shiny, sprite.frames, sprite.shinyPalette)),
      ...(s.boss || s.unique ? [] : characterFigures(T.nushi, nushiLook(s.id).frames, nushiLook(s.id).palette)), // GD 88 章
      ...(sprite.attack ? [figure(T.poseName("attack", 1), [sprite.attack], sprite.palette)] : []), // 大ボスの攻撃・やられ（GD 25 章）
      ...(sprite.down ? [figure(T.poseName("down", 1), [sprite.down], sprite.palette)] : []),
    ]);
  }),
);

setInterval(() => {
  const now = performance.now();
  for (const a of animated) drawInto(a.canvas, pickFrame(a.frames, now, IDLE_FRAME_MS), a.palette);
}, IDLE_FRAME_MS);
root.dataset.ready = "true";
