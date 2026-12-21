// 公開用のモンスター素材一覧（monster-gallery/）の中身を、ゲームのデータから組み立てる。画像の書き出しは gallery.js。
import { createHash } from "node:crypto";
import { LINEAGES } from "../src/data/lineages.js";
import { SPECIES } from "../src/data/monsters.js";
import { MONSTER_SPRITES } from "../src/data/sprites/index.js";
import { THEME } from "../src/data/view.js";

/** シートの寸法（px）: columns 列、cell 1 枠、gap 枠の間、pad 外側の余白、art 絵の一辺（16・32 ドットのどちらも整数倍） */
export const SHEET = Object.freeze({ columns: 4, cellWidth: 218, cellHeight: 160, gap: 12, pad: 24, art: 96 });

/** @typedef {{ id: string, name: string, rows: readonly string[], palette: import("@kit/pixel").Palette }} Entry */
/** @typedef {{ id: string, name: string, entries: Entry[], width: number, height: number, art: string }} Section art は名前・ID・絵・見た目の設定から作る印 */

/** @returns {Section[]} 系統ごとの掲載内容（並びは data の順） */
export function gallerySections() {
  return LINEAGES.map(({ id, name }) => {
    const entries = SPECIES.filter((s) => s.lineage === id).map((s) => {
      const { frames, palette } = MONSTER_SPRITES[s.id];
      return { id: s.id, name: s.name, rows: frames[0], palette };
    });
    const lines = Math.ceil(entries.length / SHEET.columns);
    const { columns, cellWidth, cellHeight, gap, pad } = SHEET;
    return {
      id, name, entries,
      width: pad * 2 + columns * cellWidth + (columns - 1) * gap,
      height: pad * 2 + lines * cellHeight + (lines - 1) * gap,
      art: createHash("sha256").update(JSON.stringify([entries, SHEET, THEME.portraitBackground])).digest("hex").slice(0, 12),
    };
  });
}

/** 名前を HTML に入れる @param {string} text */
const escape = (text) => text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/"/g, "&quot;");

/**
 * index.html の件数・目次・系統の部分を作り直す（見出しと CSS はそのまま）。
 * @param {string} html 今の index.html
 * @param {readonly Section[]} sections
 * @returns {string}
 */
export function galleryHtml(html, sections) {
  const count = sections.reduce((sum, s) => sum + s.entries.length, 0);
  const nav = sections.map((s) => `<a href="#${s.id}">${s.name}</a>`).join(" ");
  const body = sections.map((s) => `  <section id="${s.id}" data-art="${s.art}">
    <h2>${s.name} <small>${s.entries.length}</small></h2>
    <a href="./${s.id}.png"><img src="./${s.id}.png" width="${s.width}" height="${s.height}" loading="lazy" alt="${s.name}のモンスターのドット絵"></a>
    <details><summary>名前とID</summary><ul>
${s.entries.map((e) => `      <li>${escape(e.name)} <code>${e.id}</code></li>`).join("\n")}
    </ul></details>
  </section>
`).join("");
  return html
    .replace(/現行モンスター\d+件/, `現行モンスター${count}件`)
    .replace(/(<nav [^>]*>).*?(<\/nav>)/s, (_, open, close) => open + nav + close)
    .replace(/ {2}<section .*<\/section>\n/s, () => body);
}

/** 書き出し用のページ: 系統ごとのシートを縦に並べる @param {readonly Section[]} sections @returns {string} */
export function sheetPage(sections) {
  const { columns, cellWidth, cellHeight, gap, pad, art } = SHEET;
  return `<!doctype html><meta charset="utf-8"><style>
    body { margin: 0; background: ${THEME.background}; color: ${THEME.text}; }
    .sheet { box-sizing: border-box; padding: ${pad}px; display: grid; grid-template-columns: repeat(${columns}, ${cellWidth}px); grid-auto-rows: ${cellHeight}px; gap: ${gap}px; }
    .cell { display: flex; flex-direction: column; align-items: center; justify-content: center; border-radius: 8px; background: ${THEME.portraitBackground}; font: 700 14px/20px system-ui, sans-serif; white-space: nowrap; }
    .cell small { font: 12px/16px ui-monospace, monospace; }
    svg { width: ${art}px; height: ${art}px; margin-bottom: 6px; }
  </style>${sections.map((s) => `<div class="sheet" id="${s.id}" style="width:${s.width}px;height:${s.height}px">${s.entries.map((e) => `<div class="cell">${spriteSvg(e)}<span>${escape(e.name)}</span><small>${e.id}</small></div>`).join("")}</div>`).join("")}`;
}

/** ドット絵を 1 ドット 1 四角の SVG にする @param {Entry} entry */
function spriteSvg({ rows, palette }) {
  const dots = rows.flatMap((row, y) => [...row].map((c, x) => (palette[c] ? `<path fill="${palette[c]}" d="M${x} ${y}h1v1h-1z"/>` : "")));
  return `<svg viewBox="0 0 ${rows[0].length} ${rows.length}" shape-rendering="crispEdges">${dots.join("")}</svg>`;
}
