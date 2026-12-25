// ぬしの見た目を、もとの絵から作る（GD 88 章）。DOM を使わない。形と色は data/nushi-look.js。
import { HORN_AT, HORNS, LINEAGE_HORNS, NUSHI_COLORS, NUSHI_PAD, NUSHI_TINT, SCARS } from "../data/nushi-look.js";
import { ELITES } from "../data/elites.js";
import { speciesById } from "../data/monsters.js";
import { MONSTER_SPRITES } from "../data/sprites/index.js";
import { paletteFor } from "../data/actor-animation.js";

/** @typedef {import("@kit/pixel").Pixmap} Pixmap */
/** @typedef {import("@kit/pixel").Palette} Palette */
/** @typedef {import("../data/sprites/index.js").MonsterArt & { palette: Palette, shinyPalette: Palette, padded: boolean }} Look */
/** @typedef {"n" | "s" | "e"} View */

/** @type {Map<string, Look>} 同じ絵とパレットを使い回す（描くときのキャッシュが効くように） */
const made = new Map();

/**
 * 駒の絵とパレット。ぬしなら、ぬしの見た目（まわりに NUSHI_PAD の余白つき。ぬし専用モンスターは、もとの絵のまま）。
 * @param {{ species: string, shiny?: boolean, nushi?: boolean, elite?: boolean }} m @param {View} [view]
 * @returns {import("../data/sprites/index.js").MonsterArt & { palette: Palette, padded: boolean }}
 */
export function monsterLook(m, view = "s") {
  const sprite = MONSTER_SPRITES[m.species];
  const art = sprite.views?.[view] ?? sprite;
  if (m.nushi && !speciesById(m.species).lord) {
    const look = nushiLook(m.species, sprite.views?.[view] ? view : "s");
    return { ...look, palette: m.shiny ? look.shinyPalette : look.palette };
  }
  return { ...art, palette: m.elite ? elitePalette(m.species, sprite) : normalPalette(sprite, m.shiny), padded: false };
}

/** @type {Map<string, Palette>} */
const elitePalettes = new Map();

/** 特殊個体の色（GD 277 章）。もとの絵の色だけを替える @param {string} id 種族 @param {import("../data/sprites/index.js").MonsterSprite} sprite @returns {Palette} */
function elitePalette(id, sprite) {
  const kept = elitePalettes.get(id);
  if (kept) return kept;
  const palette = Object.freeze({ ...sprite.palette, ...ELITES[id]?.colors });
  elitePalettes.set(id, palette);
  return palette;
}

/** @param {import("../data/sprites/index.js").MonsterSprite} sprite @param {boolean} [shiny] */
function normalPalette(sprite, shiny) {
  if (!shiny) return sprite.palette;
  return sprite.shiny ? paletteFor({ base: sprite.palette, shiny: sprite.shiny }, { shiny }) : sprite.shinyPalette ?? sprite.palette;
}

/**
 * ぬしの絵: もとの 16×16 の左右と上に余白を足し、傷と角を重ね、色をどす黒くする。
 * @param {string} id 種族 @param {View} [view]
 * @returns {Look}
 */
export function nushiLook(id, view = "s") {
  const key = `${id}/${view}`;
  const kept = made.get(key);
  if (kept) return kept;
  const sprite = MONSTER_SPRITES[id];
  const scar = SCARS[[...id].reduce((n, c) => n + c.charCodeAt(0), 0) % SCARS.length];
  const art = sprite.views?.[view] ?? sprite;
  const first = art.frames[0];
  const at = scarSpot(first, scar, sprite.palette);
  const decorate = (/** @type {Pixmap} */ rows) => {
    const grid = rows.map((r) => [...r]);
    const to = followSpot(first, rows, at);
    for (const [x, y, c] of scar) if (solid(rows, to.x + x, to.y + y)) grid[to.y + y][to.x + x] = c;
    return Object.freeze(addHorns(grid, id));
  };
  /** @type {Look} */
  const look = {
    frames: art.frames.map(decorate), padded: true,
    attack: art.attack && decorate(art.attack), down: art.down && decorate(art.down),
    clips: Object.fromEntries(Object.entries(art.clips ?? {}).map(([kind, frames]) => [kind, frames.map(frame => ({
      ...frame,
      rows: decorate(frame.rows),
      anchors: frame.anchors && Object.fromEntries(Object.entries(frame.anchors).map(([name, p]) => [name, { x: p.x + NUSHI_PAD.side, y: p.y + NUSHI_PAD.top }])),
    }))])),
    palette: darken(sprite.palette, sprite.nushi),
    shinyPalette: darken(normalPalette(sprite, true), sprite.nushi),
  };
  made.set(key, look);
  return look;
}

/** そのマスに絵があるか @param {Pixmap} rows @param {number} x @param {number} y */
const solid = (rows, x, y) => (rows[y]?.[x] ?? ".") !== ".";

/** 色の明るさ（0〜255） @param {string} hex */
const light = (hex) => [1, 3, 5].reduce((n, i) => n + parseInt(hex.slice(i, i + 2), 16), 0) / 3;

/**
 * 傷を付ける場所: 傷のドットがすべて体の中（輪郭と、目などの暗い所・透明を避ける）に入る所のうち、まわりも体で、真ん中より少し下に近いもの。
 * @param {Pixmap} rows
 * @param {typeof SCARS[number]} scar
 * @param {Palette} palette
 */
function scarSpot(rows, scar, palette) {
  const skin = (/** @type {number} */ x, /** @type {number} */ y) => { const c = palette[rows[y]?.[x] ?? "."]; return c ? light(c) > 40 : false; };
  let best = { x: 6, y: 8 };
  let score = -Infinity;
  for (let y = 0; y < rows.length; y++) for (let x = 0; x < rows[0].length; x++) {
    const inside = scar.filter(([dx, dy]) => skin(x + dx, y + dy)).length;
    const around = scar.filter(([dx, dy]) => [[1, 0], [-1, 0], [0, 1], [0, -1]].every(([a, b]) => skin(x + dx + a, y + dy + b))).length;
    const s = inside * 10 + around * 3 - Math.abs(x + 1.5 - 10) * 0.5 - Math.abs(y + 1.5 - 9) * 0.5;
    if (s > score) { score = s; best = { x, y }; }
  }
  return best;
}

/**
 * ほかのコマでの傷の場所: もとの場所の近くで、傷の下の絵がいちばん同じになる所（体の動きに付いていく）。
 * @param {Pixmap} first
 * @param {Pixmap} rows
 * @param {{ x: number, y: number }} at
 */
function followSpot(first, rows, at) {
  let best = at;
  let score = -Infinity;
  for (const dy of [0, 1, -1, 2, 3]) for (const dx of [0, 1, -1]) {
    let same = 0;
    for (let y = -1; y <= 4; y++) for (let x = -1; x <= 4; x++) if (first[at.y + y]?.[at.x + x] === rows[at.y + dy + y]?.[at.x + dx + x]) same++;
    if (same > score) { score = same; best = { x: at.x + dx, y: at.y + dy }; }
  }
  return best;
}

/**
 * 余白を足し、頭の輪郭のいちばん上に角を重ねる。
 * @param {string[][]} grid もとの大きさの絵
 * @param {string} id
 * @returns {string[]}
 */
function addHorns(grid, id) {
  const { side, top } = NUSHI_PAD;
  const width = grid[0].length + side * 2;
  const blank = () => new Array(width).fill(".");
  const out = [...Array.from({ length: top }, blank), ...grid.map((r) => [...new Array(side).fill("."), ...r, ...new Array(side).fill(".")])];
  const shape = HORNS[LINEAGE_HORNS[speciesById(id).lineage]];
  const xs = grid.flatMap((r) => r.flatMap((c, x) => (c === "." ? [] : [x])));
  const center = side + (HORN_AT[id] ?? (Math.min(...xs) + Math.max(...xs)) / 2);
  const single = shape === HORNS.one;
  const body = out.map((r) => [...r]);
  /** @param {number} x @returns {number} その列でいちばん上の絵の行（なければ 0） */
  const crown = (x) => Math.max(0, body.findIndex((r) => r[x] !== undefined && r[x] !== "."));
  for (const flip of single ? [false] : [false, true]) {
    const w = shape[0].length;
    const base = flip ? Math.ceil(center) + 2 : Math.floor(center) - 2; // 角の付け根の列
    const left = single ? Math.round(center) - 2 : flip ? base : base - w + 1;
    const bottom = crown(single ? Math.round(center) : base);
    shape.forEach((row, i) => [...(flip ? [...row].reverse() : row)].forEach((c, j) => {
      const y = bottom - shape.length + 1 + i;
      const x = left + j;
      if (c === "." || y < 0 || x < 0 || x >= width) return;
      if (c === "縁" && out[y][x] !== ".") return; // 輪郭は体の上には描かない
      out[y][x] = c;
    }));
  }
  return out.map((r) => r.join(""));
}

/** どす黒くしたパレット（角と傷の色を足す） @param {Palette} base @param {Record<string, string>} [overrides] @returns {Palette} */
function darken(base, overrides) {
  const mix = (/** @type {string} */ hex) => `#${[1, 3, 5].map((i) => Math.round(parseInt(hex.slice(i, i + 2), 16) * NUSHI_TINT.keep + parseInt(NUSHI_TINT.color.slice(i, i + 2), 16) * (1 - NUSHI_TINT.keep)).toString(16).padStart(2, "0")).join("")}`;
  const nushi = Object.fromEntries(Object.entries(base).flatMap(([k, v]) => v === null ? [] : [[k, mix(v)]]));
  return Object.freeze({ ...paletteFor({ base, nushi: { ...nushi, ...overrides } }, { nushi: true }), ...NUSHI_COLORS });
}
