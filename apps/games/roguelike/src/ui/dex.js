// 図鑑の画面（GD 31 章）: 一覧（見つけていない種族はシルエットと ？？？）・系統の絞り込み・達成率と、種族ごとの詳しいページ。描画のみ。
import { THEME } from "../data/view.js";
import { DEX_DESC, DEX_TEXT } from "../data/dex.js";
import { speciesById } from "../data/monsters.js";
import { MIGHTY_AURA } from "../data/board-view.js";
import { TALENTS, TALENT_TEXT } from "../data/talents.js";
import { LINEAGES, lineageById } from "../data/lineages.js";
import { LORD_TEXT } from "../data/lords.js";
import { monsterLook } from "./nushi-look.js";
import { auraOf } from "../core/stats.js";
import { withSsAura } from "./ss-aura-dom.js";
import { skillById } from "../data/skills.js";
import { themeById } from "../data/themes/index.js";
import { dexProgress, dexSections, hasSeen, themesOf } from "../core/dex.js";
import { itemDetail, itemList } from "./dex-items.js";
import { button, DETAIL_SCALE, dexBody, dexCard, dexGrid, dexPicture, LIST_SCALE } from "./dex-parts.js";

/** @typedef {import("../core/dex.js").Dex} Dex */
/** @typedef {import("../core/dex.js").DexForm} DexForm */

const FORMS = /** @type {const} */ (["normal", "shiny", "nushi"]);
/** 上の切り替えの並び */
const TABS = /** @type {const} */ (["monster", "weapon", "armor", "accessory", "item"]);

/**
 * 種族の絵（姿の色・見つけていなければシルエット）。仲間にした最高ランクが SS なら、そのオーラも付ける。
 * @param {string} id
 * @param {DexForm} form
 * @param {boolean} silhouette
 * @param {number} scale
 * @param {string | null} rank 仲間にした中での最高ランク
 * @returns {HTMLElement}
 */
function picture(id, form, silhouette, scale, rank) {
  const look = monsterLook({ species: id, shiny: form === "shiny", nushi: form === "nushi" });
  const pic = dexPicture(look.frames[0], look.palette, silhouette, scale);
  if (form === "nushi") pic.style.filter = `drop-shadow(0 0 6px ${MIGHTY_AURA.color})`;
  const sprite = withSsAura(pic, silhouette ? null : auraOf(rank), look.frames[0], look.palette);
  sprite.dataset.dexSprite = "";
  return sprite;
}

/**
 * 図鑑の画面を作る。中で持つのは「上の切り替え」「絞り込みの系統」「開いている種族かアイテム」「見ている姿」だけ。
 * @param {{ onClose: () => void }} handlers
 * @returns {{ element: HTMLElement, update: (open: boolean, dex: Dex) => void, back: () => boolean }} back は詳しいページから一覧に戻る（一覧を見ていれば何もせず false）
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
  /** @type {(typeof TABS)[number]} */
  let tab = "monster";
  /** @type {string | null} */
  let lineage = null;
  /** @type {string | null} */
  let selected = null;
  /** @type {DexForm} */
  let form = "normal";
  let lastDex = /** @type {Dex | null} */ (null);
  let lastKey = "";

  let listTop = 0; // 詳しいページを開く前の、一覧のスクロール位置

  const rerender = () => { if (lastDex) render(lastDex); };

  /** 詳しいページを開く @param {string} id */
  function openDetail(id) {
    listTop = element.scrollTop;
    selected = id;
    rerender();
    element.scrollTop = 0;
  }

  /** 詳しいページから、開く前の位置の一覧に戻る @returns {boolean} 戻ったか */
  function back() {
    if (!selected) return false;
    selected = null;
    rerender();
    element.scrollTop = listTop;
    return true;
  }

  /** @param {Dex} dex */
  function render(dex) {
    const head = document.createElement("div");
    Object.assign(head.style, { display: "flex", justifyContent: "space-between", alignItems: "center", gap: "8px" });
    const title = document.createElement("div");
    title.style.color = THEME.accent;
    title.textContent = DEX_TEXT.title;
    const close = button(DEX_TEXT.close, () => { if (!back()) handlers.onClose(); }, "cancel");
    close.dataset.titlePaneBack = "";
    head.append(title, close);
    element.replaceChildren(head, ...(selected ? [] : [tabs()]), ...page(dex));
  }

  /** 開いているページの中身 @param {Dex} dex @returns {HTMLElement[]} */
  function page(dex) {
    if (tab === "monster") return selected ? detail(dex, selected) : list(dex);
    return selected ? itemDetail(selected) : itemList(dex, tab, openDetail);
  }

  /** モンスター・武器・防具・装飾・アイテムの切り替え @returns {HTMLElement} */
  function tabs() {
    const row = document.createElement("div");
    Object.assign(row.style, { display: "flex", flexWrap: "wrap", gap: "6px" });
    for (const t of TABS) {
      const b = button(DEX_TEXT.tabs[t], () => { tab = t; rerender(); }, "cursor");
      if (t === tab) Object.assign(b.style, { borderColor: THEME.accent, color: THEME.accent });
      row.append(b);
    }
    return row;
  }

  /** @param {Dex} dex @returns {HTMLElement[]} */
  function list(dex) {
    const p = dexProgress(dex, lineage ?? undefined);
    const progress = document.createElement("div");
    progress.textContent = DEX_TEXT.progress(p.seen, p.total);
    const filters = document.createElement("div");
    Object.assign(filters.style, { display: "flex", flexWrap: "wrap", gap: "6px" });
    for (const l of [null, ...LINEAGES.map((x) => x.id)]) {
      const b = button(l === null ? DEX_TEXT.all : lineageById(l).name, () => { lineage = l; rerender(); }, "cursor");
      if (l === lineage) b.style.borderColor = THEME.accent;
      filters.append(b);
    }
    const sections = dexSections(lineage ?? undefined).flatMap(({ id, species }) => {
      const heading = document.createElement("div");
      heading.dataset.section = id;
      heading.textContent = DEX_TEXT.section(DEX_TEXT.sections[id] ?? lineageById(id).name, species.filter((s) => hasSeen(dex, s.id)).length, species.length);
      Object.assign(heading.style, { color: THEME.accent, borderBottom: `1px solid ${THEME.border}` });
      const grid = dexGrid();
      grid.className = "dex-monster-grid";
      for (const s of species) {
        const seen = hasSeen(dex, s.id);
        const card = dexCard(picture(s.id, "normal", !seen, LIST_SCALE, dex.species[s.id]?.bestRank ?? null), s.name, seen, () => { form = firstForm(dex, s.id); openDetail(s.id); });
        card.dataset.species = s.id;
        grid.append(card);
      }
      return [heading, grid];
    });
    return [progress, filters, ...sections];
  }

  /** @param {Dex} dex @param {string} id @returns {HTMLElement[]} */
  function detail(dex, id) {
    const s = speciesById(id);
    const e = dex.species[id];
    const top = document.createElement("div");
    Object.assign(top.style, { display: "flex", flexWrap: "wrap", gap: "6px", alignItems: "center" });
    for (const f of FORMS.filter((x) => (e?.seen[x] ?? 0) > 0)) {
      const b = button(DEX_TEXT.forms[f], () => { form = f; rerender(); }, "cursor");
      if (f === form) b.style.borderColor = THEME.accent;
      top.append(b);
    }
    const name = document.createElement("div");
    name.style.fontSize = "1.2em";
    name.textContent = s.lord ? `${s.name}（${LORD_TEXT.tag}）` : s.boss || s.unique ? `${s.name}（${DEX_TEXT.bossTag}）` : s.name;
    const pic = picture(id, form, false, DETAIL_SCALE, e?.bestRank ?? null);
    pic.style.alignSelf = "flex-start"; // 縦並びの枠の幅いっぱいに引き伸ばされないように
    const themes = themesOf(id).map((t) => themeById(t).name);
    const skills = (e?.skills ?? []).map((k) => skillById(k).name);
    const lines = [
      DEX_DESC[id] ?? DEX_TEXT.noDesc,
      DEX_TEXT.lineage(lineageById(s.lineage).name),
      ...(s.talent ? [TALENT_TEXT.dex(TALENTS[s.talent].name, TALENTS[s.talent].desc)] : []),
      themes.length > 0 ? DEX_TEXT.themes(themes.join("・")) : DEX_TEXT.themesNone,
      ...FORMS.map((f) => DEX_TEXT.formRow(DEX_TEXT.forms[f], e?.seen[f] ?? 0, e?.defeated[f] ?? 0, e?.recruited[f] ?? 0)),
      skills.length > 0 ? DEX_TEXT.skills(skills.join("・")) : DEX_TEXT.skillsNone,
      DEX_TEXT.bestRank(e?.bestRank ?? null),
    ];
    const boss = dex.bosses[id];
    if (boss || s.boss || (s.unique && !s.lord)) lines.push(DEX_TEXT.bossRow(boss?.met ?? 0, boss?.defeated ?? 0, boss?.bestTurns ?? null));
    const detailBody = document.createElement("div");
    detailBody.className = "dex-monster-detail";
    detailBody.append(pic, dexBody(lines));
    return [top, name, detailBody];
  }

  return {
    element,
    back,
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
