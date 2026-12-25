// 図鑑の画面（GD 31 章）: 一覧（見つけていない種族はシルエットと ？？？）・系統の絞り込み・達成率と、種族ごとの詳しいページ。描画のみ。
import { ELITES } from "../data/elites.js";
import { createButton } from "./button.js";
import { Z } from "../data/design.js";
import { THEME } from "../data/view.js";
import { DEX_DESC, DEX_TEXT } from "../data/dex.js";
import { speciesById } from "../data/monsters.js";
import { MIGHTY_AURA } from "../data/board-view.js";
import { TALENTS, TALENT_TEXT } from "../data/talents.js";
import { LINEAGES, lineageById } from "../data/lineages.js";
import { LORD_TEXT } from "../data/lords.js";
import { auraOf } from "../core/stats.js";
import { monsterPortrait } from "./monster-portrait.js";
import { skillById } from "../data/skills.js";
import { themeById } from "../data/themes/index.js";
import { emptyCollection } from "../core/collection.js";
import { dexProgress, dexSections, hasSeen, themesOf } from "../core/dex.js";
import { itemDetail, itemList } from "./dex-items.js";
import { mapPage, songPage } from "./dex-collect.js";
import { DETAIL_SCALE, dexBody, dexCard, dexGrid, LIST_SCALE } from "./dex-parts.js";
import { createTabs, nextTab } from "./tabs.js";
import { createWindow } from "./window.js";

/** @typedef {import("../core/dex.js").Dex} Dex */
/** @typedef {import("../core/dex.js").DexForm} DexForm */

const FORMS = /** @type {const} */ (["normal", "shiny", "nushi"]);
/** 上の切り替えの並び */
const TABS = /** @type {const} */ (["monster", "map", "bgm", "weapon", "armor", "accessory", "item"]);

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
  const sprite = monsterPortrait({ species: id, shiny: form === "shiny", ...(form === "nushi" ? (ELITES[id] ? { elite: true } : { nushi: true }) : {}) }, scale, {
    silhouette, aura: silhouette ? null : auraOf(rank),
    glow: form === "nushi" ? `drop-shadow(0 0 6px ${MIGHTY_AURA.color})` : "",
  });
  sprite.dataset.dexSprite = "";
  return sprite;
}

/**
 * 図鑑の画面を作る。中で持つのは「上の切り替え」「絞り込みの系統」「開いている種族かアイテム」「見ている姿」だけ。
 * @param {{ onClose: () => void, listen: import("./dex-collect.js").Listen }} handlers listen は BGM の聞き直し
 * @returns {{ element: HTMLElement, update: (open: boolean, dex: Dex, collection: import("../core/collection.js").Collection, closeKind?: import("./window.js").CloseKind) => void, back: () => boolean, move: (dir: import("@kit/grid").Dir) => boolean }} closeKind は一覧の右上のボタンの言い方。back は詳しいページから一覧に戻る（一覧を見ていれば何もせず false）。move は左右の移動キーで上の切り替え（詳しいページでは姿）を動かす（動いたら true）
 */
export function createDex(handlers) {
  const win = createWindow("dex", { size: "large", dim: true, zIndex: Z.panel, onClose: () => { if (!back()) handlers.onClose(); } });
  const { element, body } = win;
  win.heading(DEX_TEXT.title);
  /** @type {import("./window.js").CloseKind} */
  let closeKind = "close";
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
  let collection = emptyCollection();
  /** BGM のページの、再生中の印を合わせる処理（開いていなければ null） @type {(() => void) | null} */
  let syncSongs = null;

  /** 上の切り替え */
  const tabs = createTabs(TABS.map((id) => ({ id, label: DEX_TEXT.tabs[id] })), { label: DEX_TEXT.title, panel: body, onPick: pickTab });
  win.pin([tabs.element]);

  let listTop = 0; // 詳しいページを開く前の、一覧のスクロール位置

  const rerender = () => { if (lastDex) render(lastDex); };

  /** 詳しいページを開く @param {string} id */
  function openDetail(id) {
    listTop = body.scrollTop;
    selected = id;
    rerender();
    body.scrollTop = 0;
  }

  /** 詳しいページから、開く前の位置の一覧に戻る @returns {boolean} 戻ったか */
  function back() {
    if (!selected) return false;
    selected = null;
    rerender();
    body.scrollTop = listTop;
    return true;
  }

  /** @param {Dex} dex */
  function render(dex) {
    const list = selected === null;
    win.closeAs(list ? closeKind : "back");
    tabs.element.style.display = list ? "" : "none";
    tabs.set(tab);
    element.dataset.fill = String(list); // 切り替えても窓の高さが変わらず、タブが動かないように
    syncSongs = null;
    body.replaceChildren(...page(dex));
  }

  /** 開いているページの中身 @param {Dex} dex @returns {HTMLElement[]} */
  function page(dex) {
    if (tab === "monster") return selected ? detail(dex, selected) : list(dex);
    if (tab === "map") return mapPage(collection);
    if (tab === "bgm") {
      const songs = songPage(collection, handlers.listen);
      syncSongs = songs.sync;
      return songs.elements;
    }
    return selected ? itemDetail(selected) : itemList(dex, tab, openDetail);
  }

  /** 上の切り替え。聞き直しは、BGM のページを離れたらやめる @param {(typeof TABS)[number]} next */
  function pickTab(next) {
    if (next === tab) return;
    tab = next;
    handlers.listen.stop();
    rerender();
    body.scrollTop = 0;
  }

  /** 詳しいページで見られる姿 @param {Dex} dex @param {string} id */
  const formsOf = (dex, id) => FORMS.filter((x) => (dex.species[id]?.seen[x] ?? 0) > 0);

  /** @param {Dex} dex @returns {HTMLElement[]} */
  function list(dex) {
    const p = dexProgress(dex, lineage ?? undefined);
    const progress = document.createElement("div");
    progress.textContent = DEX_TEXT.progress(p.seen, p.total);
    const filters = document.createElement("div");
    Object.assign(filters.style, { display: "flex", flexWrap: "wrap", gap: "6px" });
    for (const l of [null, ...LINEAGES.map((x) => x.id)]) {
      const b = createButton(l === null ? DEX_TEXT.all : lineageById(l).name, () => { lineage = l; rerender(); }, { current: l === lineage, sound: "cursor" });
      filters.append(b);
    }
    const sections = dexSections(lineage ?? undefined).flatMap(({ id, species }) => {
      const heading = document.createElement("div");
      heading.dataset.section = id;
      heading.textContent = DEX_TEXT.section(DEX_TEXT.sections[id] ?? lineageById(id).name, species.filter((s) => hasSeen(dex, s.id)).length, species.length);
      Object.assign(heading.style, { color: THEME.accent, fontWeight: "bold", borderBottom: `1px solid ${THEME.border}` });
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
    const forms = createTabs(formsOf(dex, id).map((f) => ({ id: f, label: DEX_TEXT.forms[f] })), { label: s.name, onPick: (f) => { form = f; rerender(); } });
    forms.set(form);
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
    return [forms.element, name, detailBody];
  }

  return {
    element,
    back,
    move(dir) {
      if (!lastDex) return false;
      if (selected === null) {
        const next = nextTab(TABS, tab, dir);
        if (next === null || next === tab) return false;
        pickTab(next);
        return true;
      }
      const next = tab === "monster" ? nextTab(formsOf(lastDex, selected), form, dir) : null;
      if (!next || next === form) return false;
      form = next;
      rerender();
      return true;
    },
    update(open, dex, got, kind = "close") {
      win.show(open);
      if (!open) { handlers.listen.stop(); selected = null; lastKey = ""; return; }
      closeKind = kind;
      const key = JSON.stringify([dex, kind, got]);
      if (dex === lastDex && key === lastKey && body.childElementCount > 0) { syncSongs?.(); return; }
      collection = got;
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
