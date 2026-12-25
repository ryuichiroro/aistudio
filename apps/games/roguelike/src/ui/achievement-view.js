// 実績画面の中身（GD 239・259 章）: 達成の数、名乗り中の称号とパッシブの切り替え（左）、実績の一覧（右）。狭いときはタブで替える。
// 窓の枠のことは知らない（並べ方は achievements.css が、置かれた幅で決める）。表示の内容は ui/achievements.js。描画のみ。
import { CHAIN_TEXT } from "../data/achievement-chains.js";
import { ACHIEVEMENT_TEXT as T } from "../data/achievements.js";
import { GIFT_COLORS } from "../data/achievement-look.js";
import { HERO_TITLE_TEXT } from "../data/hero-title.js";
import { KEY_BINDINGS } from "../data/keys.js";
import { TEXT } from "../data/view.js";
import { achievementCount, achievementGroups, passiveRows } from "./achievements.js";
import { createButton } from "./button.js";
import { setPhrases } from "./phrase.js";
import { createTabs } from "./tabs.js";
import { tierBadge } from "./tier-badge.js";
import { createTitleBadge, ownKeys } from "./title-badge.js";

/** @typedef {import("./achievements.js").Titles} Titles */
/** @typedef {import("./achievements.js").ListRow} ListRow */
/** @typedef {import("./achievements.js").ChainRow} ChainRow */
/** @typedef {"effects" | "list"} Pane */
/** @typedef {{ done: readonly string[], off: readonly string[], titles: Titles, viewOnly?: boolean }} AchievementData viewOnly は冒険中（見るだけ。GD 252 章） */

/** @param {string} name クラス名 @param {string} [text] @param {string} [tag] @returns {HTMLElement} */
function box(name, text, tag = "div") {
  const el = document.createElement(tag);
  el.className = name;
  if (text !== undefined) setPhrases(el, text);
  return el;
}

/** ON / OFF の切り替え。色のほか、文字とつまみの位置でも分かる @param {ReturnType<typeof passiveRows>[number]} row @param {(id: string) => void} onToggle @param {boolean} disabled */
function createSwitch({ id, name, brief, value, on }, onToggle, disabled) {
  const b = createButton("", () => onToggle(id), { sound: "confirm", disabled });
  b.className += " ach-switch";
  b.dataset.perk = id;
  b.dataset.on = String(on);
  b.setAttribute("role", "switch");
  b.setAttribute("aria-checked", String(on));
  b.setAttribute("aria-label", `${name} ${brief} ${value}`);
  const track = box("ach-track", undefined, "span");
  track.append(box("ach-state", TEXT.onOff(on), "span"), box("ach-knob", undefined, "span"));
  b.append(track);
  ownKeys(b);
  return b;
}

/** 開いたときの全文（説明・条件・ごほうび） @param {ListRow} row @returns {HTMLElement[]} */
function fullLines({ full, gifts }) {
  const lines = [full.note, full.condition].flatMap((text) => (text ? [box("ach-line", text)] : []));
  if (full.reward) {
    const reward = box("ach-line", full.reward);
    if (gifts?.length) reward.style.color = GIFT_COLORS[gifts[0].kind];
    lines.push(reward);
  }
  return lines;
}

/** 続きものの 1 段（GD 259 章）: 印・名前・達成したかどうかと、その全文。まだのごほうびは隠す @param {ListRow} step @returns {HTMLElement} */
function createStep(step) {
  const el = box("ach-step"), head = box("ach-step-head"), name = box("ach-name", step.name, "span");
  el.dataset.step = step.id;
  el.dataset.done = String(step.done);
  name.append(...tierBadge(step.tier));
  head.append(box("ach-mark", step.done ? T.marks.done : T.marks.locked, "span"), name, box("ach-step-state", step.done ? CHAIN_TEXT.done : CHAIN_TEXT.locked, "span"));
  el.append(head, ...fullLines(step), ...(step.done ? [] : [box("ach-line", T.hidden)]));
  return el;
}

/** 行の右端: ごほうびの名前。続きものは、段ごとの印と達成した数 @param {ListRow | ChainRow} row @returns {HTMLElement} */
function createSide(row) {
  if (row.steps) {
    const side = box("ach-gifts ach-steps", undefined, "span"), marks = box("ach-step-marks", undefined, "span");
    marks.textContent = row.steps.map((s) => (s.done ? T.marks.done : T.marks.locked)).join("");
    marks.setAttribute("aria-hidden", "true"); // 数は隣の文字で読める
    side.append(marks, box("ach-step-count", CHAIN_TEXT.count(row.got, row.steps.length), "span"));
    return side;
  }
  const gifts = box("ach-gifts", row.gifts ? undefined : T.hidden, "span");
  for (const gift of row.gifts ?? []) {
    const el = box("ach-gift", gift.text, "span");
    el.style.color = GIFT_COLORS[gift.kind];
    gifts.append(el);
  }
  return gifts;
}

/** 一覧の 1 件: 押すと下に全文（続きものは全部の段）が開く @param {ListRow | ChainRow} row @param {boolean} open @param {(id: string, open: boolean) => void} onOpen */
function createItem(row, open, onOpen) {
  const item = box("ach-item");
  item.dataset.achievement = row.done ? "done" : "locked";
  const full = box("ach-full");
  full.id = `ach-full-${row.id}`;
  full.append(...(row.steps ? row.steps.map(createStep) : fullLines(row)));
  const b = createButton("", () => { open = !open; show(); onOpen(row.id, open); if (open) item.scrollIntoView?.({ block: "nearest" }); }, { layout: "row", sound: "cursor" });
  b.className += " ach-row";
  b.dataset.row = row.id;
  b.setAttribute("aria-controls", full.id);
  const mark = box("ach-mark", row.done ? T.marks.done : T.marks.locked, "span");
  const name = box("ach-name", row.name, "span");
  if (!row.steps) name.append(...tierBadge(row.tier));
  b.append(mark, name, ...(row.brief ? [box("ach-brief", row.brief, "span")] : []), createSide(row));
  ownKeys(b);
  const show = () => { b.setAttribute("aria-expanded", String(open)); full.hidden = !open; };
  show();
  item.append(b, full);
  return item;
}

/**
 * 実績画面の中身を作る。作り直さずに使い続け、見ていた位置・選んでいた部品・開いた行・タブを保つ。
 * @param {{ onToggle: (id: string) => void, onTitles: () => void, select: import("./selection-sound.js").Select }} handlers onToggle は効果の ON / OFF、onTitles は称号の一覧を開く
 * @returns {{ element: HTMLElement, update: (data: AchievementData) => void, reset: () => void, settle: () => void, key: (e: KeyboardEvent) => void }} reset は開き直したときに最初の見え方へ戻す。settle は画面に置き直したあとに呼び、見ていた位置へ戻してキー入力を受け取る。key はキー入力（移動キーで選ぶ）
 */
export function createAchievementView({ onToggle, onTitles, select }) {
  const element = box("ach");
  element.tabIndex = -1; // 開いた直後から、移動キーをここで受け取る
  element.style.setProperty("--ach-value", GIFT_COLORS.passive);
  const count = box("ach-count"), bar = box("ach-bar"), fill = box("ach-fill");
  bar.setAttribute("aria-hidden", "true"); // 数は隣の文字で読める
  bar.append(fill);
  const head = box("ach-head");
  head.append(count, bar);
  /** @type {Record<Pane, HTMLElement>} */
  const panes = { effects: box("ach-effects"), list: box("ach-list") };
  /** @type {Record<Pane, number>} */
  const tops = { effects: 0, list: 0 };
  /** @type {Pane} */
  let tab = "list";
  /** 開いている行の id @type {Set<string>} */
  const open = new Set();
  /** 左右を行き来したときに戻る、最後に選んだ部品の番目 @type {Record<Pane, number>} */
  const picked = { effects: 0, list: 0 };
  let shownEffects = "", shownList = "";

  /** @param {Pane} next */
  const showTab = (next) => {
    tab = next;
    element.dataset.tab = next;
    tabs.set(next);
    restore();
  };
  const restore = () => { for (const pane of /** @type {Pane[]} */ (["effects", "list"])) panes[pane].scrollTop = tops[pane]; };
  for (const pane of /** @type {Pane[]} */ (["effects", "list"])) panes[pane].addEventListener("scroll", () => { if (panes[pane].clientHeight > 0) tops[pane] = panes[pane].scrollTop; });
  const body = box("ach-body");
  const tabs = createTabs(/** @type {Pane[]} */ (["effects", "list"]).map((id) => ({ id, label: T.tabs[id] })), { label: T.title, panel: body, onPick: (id) => showTab(id) });
  const tabRow = tabs.element;
  const tabOf = (/** @type {Pane} */ pane) => /** @type {HTMLButtonElement} */ (tabs.buttons.get(pane));
  tabRow.className += " ach-tabs";
  for (const [id, b] of tabs.buttons) { b.dataset.achTab = id; ownKeys(b); }
  body.append(panes.effects, panes.list);
  element.append(head, tabRow, body);
  showTab(tab);

  /** 名乗り中の称号と「変える」（称号がなければ空） @param {Titles} titles @param {boolean} viewOnly 「変える」を出さないか @returns {HTMLElement[]} */
  function titleBlock({ owned, worn }, viewOnly) {
    if (owned.length === 0) return [];
    const row = box("ach-title");
    const change = createButton(HERO_TITLE_TEXT.swap, onTitles);
    change.dataset.achTitle = "";
    change.setAttribute("aria-label", HERO_TITLE_TEXT.change);
    ownKeys(change);
    row.append(box("ach-note", HERO_TITLE_TEXT.worn, "span"), worn ? createTitleBadge(worn.title) : box("ach-none", HERO_TITLE_TEXT.none, "span"), ...(viewOnly ? [] : [change]));
    return [row];
  }

  /** パッシブの見出しと行（なければ空） @param {ReturnType<typeof passiveRows>} rows @param {boolean} viewOnly @returns {HTMLElement[]} */
  function passiveBlock(rows, viewOnly) {
    if (rows.length === 0) return [];
    const heading = box("ach-heading");
    heading.append(box("ach-heading-name", T.passives, "span"), box("ach-note", viewOnly ? T.passivesInRun : T.passivesNote, "span"));
    return [heading, ...rows.map((row) => {
      const el = box("ach-passive"), text = box("ach-passive-text"), short = box("ach-passive-brief", row.brief);
      short.append(box("ach-value", row.value, "span"));
      el.dataset.on = String(row.on);
      text.append(box("ach-passive-name", row.name), short);
      el.append(text, createSwitch(row, onToggle, viewOnly));
      return el;
    })];
  }

  const controls = (/** @type {HTMLElement} */ parent) => /** @type {HTMLElement[]} */ ([...parent.querySelectorAll("button")]);
  const visible = (/** @type {Pane} */ pane) => panes[pane].clientHeight > 0;

  return {
    element,
    update({ done, off, titles, viewOnly = false }) {
      const passives = passiveRows(done, off);
      const effects = JSON.stringify([passives, titles.worn, titles.owned.length > 0, viewOnly]);
      if (effects !== shownEffects) {
        shownEffects = effects;
        const at = controls(panes.effects).findIndex((b) => b === document.activeElement);
        const blocks = [...titleBlock(titles, viewOnly), ...passiveBlock(passives, viewOnly)];
        panes.effects.replaceChildren(...(blocks.length ? blocks : [box("ach-note", T.noEffects)]));
        restore();
        if (at >= 0) controls(panes.effects)[at]?.focus({ preventScroll: true });
      }
      const list = JSON.stringify(done);
      if (list !== shownList) {
        shownList = list;
        const groups = achievementGroups(done);
        const { got, left, all } = achievementCount(done);
        count.textContent = T.count(got, all);
        fill.style.width = `${(got / all) * 100}%`;
        tabOf("list").replaceChildren(T.tabs.list, ...(left > 0 ? [box("ach-left", T.tabLeft(left), "span")] : []));
        panes.list.replaceChildren(...groups.flatMap((g) => [box("ach-heading ach-heading-name", g.title),
          ...g.rows.map((row) => createItem(row, open.has(row.id), (id, on) => { if (on) open.add(id); else open.delete(id); }))]));
        restore();
      }
    },
    reset() {
      open.clear();
      shownList = "";
      tops.effects = tops.list = picked.effects = picked.list = 0;
      showTab("list");
    },
    settle() {
      restore();
      if (!element.contains(document.activeElement)) element.focus({ preventScroll: true });
    },
    key(e) {
      const key = KEY_BINDINGS[e.code];
      if (e.ctrlKey || e.altKey || e.metaKey || key?.type !== "move" || key.dir.length > 1) return;
      e.preventDefault();
      e.stopPropagation();
      const side = key.dir === "e" ? "list" : key.dir === "w" ? "effects" : null;
      const now = /** @type {HTMLElement | null} */ (document.activeElement);
      const from = panes.effects.contains(now) ? "effects" : "list";
      if (panes[from].contains(now)) picked[from] = controls(panes[from]).findIndex((b) => b === now);
      if (side) {
        if (panes[side].contains(now)) return;
        const narrow = tabRow.clientHeight > 0, to = controls(panes[side])[picked[side]] ?? controls(panes[side])[0] ?? (narrow ? tabOf(side) : null);
        if (!to) return;
        if (narrow && tab !== side) showTab(side);
        to.focus();
      } else {
        const pane = panes.effects.contains(now) || !visible("list") ? "effects" : "list";
        const buttons = controls(panes[pane]);
        const at = buttons.findIndex((b) => b === now), next = at < 0 ? 0 : Math.min(buttons.length - 1, Math.max(0, at + (key.dir === "n" ? -1 : 1)));
        if (!buttons[next] || next === at) return;
        buttons[next].focus();
      }
      select("cursor");
    },
  };
}
