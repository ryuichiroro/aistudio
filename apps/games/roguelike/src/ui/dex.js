// 図鑑の画面（GD 31 章）: 一覧（見つけていない種族はシルエットと ？？？）・系統の絞り込み・達成率と、種族ごとの詳しいページ。描画のみ。
import { THEME } from "../data/view.js";
import { DEX_DESC, DEX_TEXT } from "../data/dex.js";
import { SPECIES, speciesById } from "../data/monsters.js";
import { MIGHTY_AURA } from "../data/board-view.js";
import { LINEAGES, lineageById } from "../data/lineages.js";
import { MONSTER_SPRITES } from "../data/sprites/index.js";
import { skillById } from "../data/skills.js";
import { themeById } from "../data/themes/index.js";
import { dexProgress, hasSeen, themesOf } from "../core/dex.js";
import { dotScale, makePixelated, spriteCanvas } from "./sprite-cache.js";

/** @typedef {import("../core/dex.js").Dex} Dex */
/** @typedef {import("../core/dex.js").DexForm} DexForm */

const FORMS = /** @type {const} */ (["normal", "shiny", "nushi"]);
/** 一覧の絵の倍率と、詳しいページの絵の倍率 */
const LIST_SCALE = 3;
const DETAIL_SCALE = 6;

/**
 * ボタンを作る。
 * @param {string} label
 * @param {() => void} onClick
 * @returns {HTMLButtonElement}
 */
function button(label, onClick) {
  const b = document.createElement("button");
  b.type = "button";
  b.textContent = label;
  Object.assign(b.style, {
    font: "inherit", color: THEME.text, background: "transparent", border: `1px solid ${THEME.border}`,
    borderRadius: `${THEME.radius}px`, padding: "0 12px", minHeight: "40px", cursor: "pointer",
  });
  b.addEventListener("click", (e) => { e.stopPropagation(); onClick(); });
  return b;
}

/**
 * 種族の絵（姿の色・見つけていなければシルエット）。
 * @param {string} id
 * @param {DexForm} form
 * @param {boolean} silhouette
 * @param {number} scale
 * @returns {HTMLCanvasElement}
 */
function picture(id, form, silhouette, scale) {
  const sprite = MONSTER_SPRITES[id];
  const base = form === "shiny" ? sprite.shinyPalette : sprite.palette;
  const palette = silhouette ? Object.fromEntries(Object.entries(base).map(([k, v]) => [k, v === null ? null : THEME.border])) : base;
  const src = spriteCanvas(sprite.frames[0], palette, dotScale(sprite.frames[0], scale));
  const canvas = document.createElement("canvas");
  canvas.width = src.width;
  canvas.height = src.height;
  /** @type {CanvasRenderingContext2D} */ (canvas.getContext("2d")).drawImage(src, 0, 0);
  makePixelated(canvas);
  return canvas;
}

/**
 * 図鑑の画面を作る。中で持つのは「絞り込みの系統」「開いている種族」「見ている姿」だけ。
 * @param {{ onClose: () => void }} handlers
 * @returns {{ element: HTMLElement, update: (open: boolean, dex: Dex) => void }}
 */
export function createDex(handlers) {
  const element = document.createElement("div");
  Object.assign(element.style, {
    position: "fixed", left: "50%", top: "50%", transform: "translate(-50%, -50%)", display: "none", zIndex: "3",
    flexDirection: "column", gap: "10px", padding: "14px 16px", width: "min(94vw, 720px)", maxHeight: "88dvh", overflowY: "auto",
    boxSizing: "border-box", background: THEME.panel, border: `1px solid ${THEME.accent}`, borderRadius: `${THEME.radius}px`,
  });
  element.dataset.dialog = "dex";
  element.addEventListener("click", (e) => e.stopPropagation());
  /** @type {string | null} */
  let lineage = null;
  /** @type {string | null} */
  let selected = null;
  /** @type {DexForm} */
  let form = "normal";
  let lastDex = /** @type {Dex | null} */ (null);
  let lastKey = "";

  const rerender = () => { if (lastDex) render(lastDex); };

  /** @param {Dex} dex */
  function render(dex) {
    const head = document.createElement("div");
    Object.assign(head.style, { display: "flex", justifyContent: "space-between", alignItems: "center", gap: "8px" });
    const title = document.createElement("div");
    title.style.color = THEME.accent;
    title.textContent = DEX_TEXT.title;
    head.append(title, button(DEX_TEXT.close, handlers.onClose));
    element.replaceChildren(head, ...(selected ? detail(dex, selected) : list(dex)));
  }

  /** @param {Dex} dex @returns {HTMLElement[]} */
  function list(dex) {
    const p = dexProgress(dex, lineage ?? undefined);
    const progress = document.createElement("div");
    progress.textContent = DEX_TEXT.progress(p.seen, p.total);
    const filters = document.createElement("div");
    Object.assign(filters.style, { display: "flex", flexWrap: "wrap", gap: "6px" });
    for (const l of [null, ...LINEAGES.map((x) => x.id)]) {
      const b = button(l === null ? DEX_TEXT.all : lineageById(l).name, () => { lineage = l; rerender(); });
      if (l === lineage) b.style.borderColor = THEME.accent;
      filters.append(b);
    }
    const grid = document.createElement("div");
    Object.assign(grid.style, { display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(84px, 1fr))", gap: "8px" });
    for (const s of SPECIES.filter((x) => lineage === null || x.lineage === lineage)) {
      const seen = hasSeen(dex, s.id);
      const card = document.createElement("div");
      Object.assign(card.style, {
        display: "flex", flexDirection: "column", alignItems: "center", gap: "2px", padding: "6px 2px", fontSize: "0.85em",
        border: `1px solid ${THEME.border}`, borderRadius: `${THEME.radius}px`, cursor: seen ? "pointer" : "default",
      });
      card.dataset.species = s.id;
      const name = document.createElement("div");
      name.textContent = DEX_TEXT.itemName(s.name, seen);
      if (!seen) name.style.color = THEME.muted;
      card.append(picture(s.id, "normal", !seen, LIST_SCALE), name);
      if (seen) card.addEventListener("click", () => { selected = s.id; form = firstForm(dex, s.id); rerender(); });
      grid.append(card);
    }
    return [progress, filters, grid];
  }

  /** @param {Dex} dex @param {string} id @returns {HTMLElement[]} */
  function detail(dex, id) {
    const s = speciesById(id);
    const e = dex.species[id];
    const top = document.createElement("div");
    Object.assign(top.style, { display: "flex", flexWrap: "wrap", gap: "6px", alignItems: "center" });
    top.append(button(DEX_TEXT.back, () => { selected = null; rerender(); }));
    for (const f of FORMS.filter((x) => (e?.seen[x] ?? 0) > 0)) {
      const b = button(DEX_TEXT.forms[f], () => { form = f; rerender(); });
      if (f === form) b.style.borderColor = THEME.accent;
      top.append(b);
    }
    const name = document.createElement("div");
    name.style.fontSize = "1.2em";
    name.textContent = s.boss || s.unique ? `${s.name}（${DEX_TEXT.bossTag}）` : s.name;
    const pic = picture(id, form === "nushi" ? "normal" : form, false, DETAIL_SCALE);
    if (form === "nushi") pic.style.filter = `drop-shadow(0 0 6px ${MIGHTY_AURA.color})`;
    const themes = themesOf(id).map((t) => themeById(t).name);
    const skills = (e?.skills ?? []).map((k) => skillById(k).name);
    const lines = [
      DEX_DESC[id] ?? DEX_TEXT.noDesc,
      DEX_TEXT.lineage(lineageById(s.lineage).name),
      themes.length > 0 ? DEX_TEXT.themes(themes.join("・")) : DEX_TEXT.themesNone,
      ...FORMS.map((f) => DEX_TEXT.formRow(DEX_TEXT.forms[f], e?.seen[f] ?? 0, e?.defeated[f] ?? 0, e?.recruited[f] ?? 0)),
      skills.length > 0 ? DEX_TEXT.skills(skills.join("・")) : DEX_TEXT.skillsNone,
      DEX_TEXT.bestRank(e?.bestRank ?? null),
    ];
    const boss = dex.bosses[id];
    if (boss || s.boss || s.unique) lines.push(DEX_TEXT.bossRow(boss?.met ?? 0, boss?.defeated ?? 0, boss?.bestTurns ?? null));
    const body = document.createElement("div");
    Object.assign(body.style, { whiteSpace: "pre-wrap", fontSize: "0.92em" });
    body.textContent = lines.join("\n");
    return [top, name, pic, body];
  }

  return {
    element,
    update(open, dex) {
      element.style.display = open ? "flex" : "none";
      if (!open) { selected = null; lastKey = ""; return; }
      const key = JSON.stringify(dex);
      if (dex === lastDex && key === lastKey && element.childElementCount > 0) return;
      lastDex = dex;
      lastKey = key;
      render(dex);
    },
  };
}

/**
 * 詳しいページを開いたときの姿: 見つけた姿のうち最初のもの。
 * @param {Dex} dex
 * @param {string} id
 * @returns {DexForm}
 */
function firstForm(dex, id) {
  return FORMS.find((f) => (dex.species[id]?.seen[f] ?? 0) > 0) ?? "normal";
}
