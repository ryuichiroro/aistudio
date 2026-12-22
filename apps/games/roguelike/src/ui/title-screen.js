import { ACHIEVEMENT_TEXT } from "../data/achievements.js";
import { heroName } from "../core/hero-name.js";
import { HERO_TITLE_TEXT } from "../data/hero-title.js";
import { CHANGELOG_TEXT } from "../data/changelog.js";
import { CREDITS_TEXT } from "../data/credits.js";
import { DEX_TEXT } from "../data/dex.js";
import { EXPEDITION_TEXT } from "../data/expeditions.js";
import { GUIDE_TEXT } from "../data/guide.js";
import { PAGE_TITLE, TITLE_TEXT } from "../data/strings.ja.js";
import { TITLE_COLORS } from "../data/title.js";
import { HERO_LOOK } from "../data/hero-look.js";
import { TEXT } from "../data/view.js";
import { createChangelog } from "./changelog.js";
import { createTitleBadge } from "./title-badge.js";
import { createTitleStage } from "./title-stage.js";

/** @typedef {import("../data/keys.js").KeyAction} KeyAction */
/** @typedef {Pick<import("./render.js").ViewState, "resumable" | "quality" | "heroLook" | "heroName">} TitleView */
/** @typedef {{ onNewGame: () => void, onContinue: () => void, onOpenDex: () => void, onOpenGuide: () => void, onSettings: () => void, onCursor: () => void, onExpedition: (kind: import("../input/expeditions.js").OpenPanel) => void, titles: () => import("./achievements.js").Titles, onWear: (id: string | null) => void }} TitleHandlers */

const labels = [
  TITLE_TEXT.start, TITLE_TEXT.resume, EXPEDITION_TEXT.openStock, ACHIEVEMENT_TEXT.title,
  TEXT.settingsTitle, GUIDE_TEXT.open, DEX_TEXT.open, EXPEDITION_TEXT.openRecords,
  CREDITS_TEXT.title, HERO_TITLE_TEXT.change,
];
/** クレジットは画面の下に小さく、名前と称号はロゴの下に置く。残りがメニューの枠 */
const menuCount = labels.length - 2;
const creditSlot = menuCount;
const nameSlot = menuCount + 1;
const resumeSlot = 1;
const compactTitleQuery = "(max-width: 720px) and (orientation: portrait), (max-width: 520px)";

/** ボタンを1列または2列に置き、画面の高さに合わせて行と余白を縮める。 @param {number} height @param {boolean} compact */
export function titleMenuLayout(height, compact) {
  const rows = compact ? 1 + Math.ceil((menuCount - 1) / 2) : menuCount;
  const budget = Math.min(compact ? 355 : 650, Math.floor(height * (compact ? 0.52 : 0.71)));
  const padding = Math.min(12, Math.floor(height * 0.017));
  const gap = Math.min(8, Math.floor(height * 0.011));
  const extra = Math.min(13, Math.floor(height * 0.016));
  const spacing = padding * 2 + gap * (rows - 1) + 2;
  const row = Math.max(1, Math.floor((budget - spacing - extra) / rows));
  return { row, primary: row + extra, padding, gap, font: Math.min(28.5, row * 0.54), height: rows * row + extra + spacing };
}

/**
 * 決定できる位置を返す。上下移動では端で折り返し、中断セーブがなければ「続きから」を、称号がなければ名前と称号を飛ばす。
 * @param {number} current @param {-1 | 0 | 1} step 0 は決定
 * @param {boolean} resumable
 * @param {boolean} [titled] 称号を 1 つでも持っているか
 */
export function titleMenuChoice(current, step, resumable, titled = false) {
  const enabled = (/** @type {number} */ i) => (i !== resumeSlot || resumable) && (i !== nameSlot || titled);
  if (step === 0) return enabled(current) ? current : null;
  const wrap = (/** @type {number} */ i) => (i + labels.length) % labels.length;
  const next = wrap(current + step);
  return enabled(next) ? next : wrap(next + step);
}

/** サブタイトルを「、」の後で分ける。1 行に入らない幅では、この区切りで折り返す。 @param {string} text @returns {string[]} */
export function subtitleParts(text) {
  return text.split(/(?<=、)/);
}

/** タイトルの操作と、メニューに重ならない隊列の表示を作る。 @param {TitleHandlers} handlers */
export function createTitleScreen(handlers) {
  document.title = PAGE_TITLE;
  const element = document.createElement("div");
  element.className = "title-screen";
  for (const [name, color] of Object.entries(TITLE_COLORS)) element.style.setProperty(`--title-${name}`, color);
  const content = document.createElement("div");
  content.className = "title-layout";
  const brand = document.createElement("header");
  brand.className = "title-brand";
  const english = document.createElement("div");
  english.className = "title-brand-english";
  english.lang = "en";
  english.textContent = TITLE_TEXT.nameEn;
  const heading = document.createElement("h1");
  for (const part of TITLE_TEXT.nameParts) {
    const word = document.createElement("span");
    word.textContent = part;
    heading.append(word);
  }
  const subtitle = document.createElement("p");
  subtitle.append(...subtitleParts(TITLE_TEXT.subtitle).map((part) => {
    const span = document.createElement("span");
    span.textContent = part;
    return span;
  }));
  brand.append(english, heading, subtitle);
  const menu = document.createElement("nav");
  menu.className = "title-menu";
  menu.setAttribute("aria-label", TITLE_TEXT.menu);
  const compact = matchMedia(compactTitleQuery);
  const fitMenu = () => {
    if (!element.clientHeight) return;
    const { row, primary, padding, gap, font } = titleMenuLayout(element.clientHeight, compact.matches);
    for (const [key, px] of Object.entries({ row, primary, padding, gap, font })) {
      menu.style.setProperty(`--title-menu-${key}`, `${px}px`);
    }
  };
  new ResizeObserver(fitMenu).observe(element);
  compact.addEventListener("change", fitMenu);
  const lane = document.createElement("div");
  lane.className = "title-walk-lane";
  lane.setAttribute("aria-hidden", "true");
  const scroll = document.createElement("div");
  scroll.className = "title-scroll";
  const updates = document.createElement("details");
  updates.className = "title-updates";
  const stage = createTitleStage();
  const summary = document.createElement("summary");
  summary.textContent = CHANGELOG_TEXT.title;
  updates.append(summary, createChangelog());

  let cursor = 0, active = false, resumable = false, titled = false, shownHero = "";
  const actions = [
    handlers.onNewGame, handlers.onContinue, () => handlers.onExpedition("stock"), () => handlers.onExpedition("achievements"),
    handlers.onSettings, handlers.onOpenGuide, handlers.onOpenDex, () => handlers.onExpedition("history"),
    () => handlers.onExpedition("credits"), () => handlers.onExpedition("titles"),
  ];
  const saveDetails = document.createElement("small");
  const buttons = labels.map((label, i) => {
    const button = document.createElement("button");
    button.type = "button";
    const span = document.createElement("span");
    span.textContent = label;
    button.append(span);
    if (i === resumeSlot) button.append(saveDetails);
    button.addEventListener("focus", () => mark(i));
    button.addEventListener("click", () => {
      if (!active || element.closest("[inert]") || titleMenuChoice(i, 0, resumable, titled) === null) return;
      mark(i);
      actions[i]();
    });
    return button;
  });
  menu.append(...buttons.slice(0, menuCount));
  const footer = document.createElement("div");
  footer.className = "title-footer";
  const version = document.createElement("small");
  version.textContent = CREDITS_TEXT.version;
  footer.append(version, buttons[creditSlot]);
  const heroButton = buttons[nameSlot];
  heroButton.className = "title-hero";
  heroButton.hidden = true;
  brand.append(heroButton);
  /** 名前と名乗っている称号。称号が 1 つもなければ出さない @param {string} name */
  const showHero = (name) => {
    const { owned, worn } = handlers.titles();
    titled = owned.length > 0;
    heroButton.hidden = !titled;
    const key = JSON.stringify([name, worn?.title]);
    if (!titled || key === shownHero) return;
    shownHero = key;
    const who = document.createElement("span");
    who.textContent = name;
    const none = document.createElement("small");
    none.textContent = HERO_TITLE_TEXT.none;
    heroButton.replaceChildren(who, worn ? createTitleBadge(worn.title) : none);
    heroButton.setAttribute("aria-label", `${name} ${worn?.title ?? HERO_TITLE_TEXT.none}。${HERO_TITLE_TEXT.change}`);
  };
  content.append(brand, lane, menu, updates, footer);
  scroll.append(content);
  element.append(stage.canvas, scroll);
  element.addEventListener("click", (event) => event.stopPropagation());
  const prefersStill = matchMedia("(prefers-reduced-motion: reduce)");
  /** @type {NonNullable<TitleView["quality"]>} */
  let quality = "normal";
  /** @type {NonNullable<TitleView["heroLook"]>} */
  let look = HERO_LOOK.default;
  const updateStage = () => {
    if (active) stage.update(prefersStill.matches ? "off" : quality, look, performance.now());
  };
  prefersStill.addEventListener("change", updateStage);

  /** @param {number} index */
  function mark(index) {
    cursor = index;
    for (const [i, button] of buttons.entries()) button.toggleAttribute("data-current", i === cursor);
  }

  return {
    element,
    /** @param {import("../core/reduce.js").GameState} state @param {TitleView} view */
    show(state, view) {
      const first = !active;
      active = true;
      if (first) stage.start(state.seed, state.bossUnlock);
      if (first) fitMenu();
      if (first || resumable !== view.resumable) {
        resumable = view.resumable;
        buttons[resumeSlot].disabled = !resumable;
        mark(resumable ? resumeSlot : 0);
      }
      showHero(view.heroName || heroName(state));
      saveDetails.textContent = resumable ? TITLE_TEXT.saveDetails({ ...state, level: state.player.level }) : "";
      quality = view.quality ?? "normal";
      look = view.heroLook ?? HERO_LOOK.default;
      updateStage();
    },
    hide() { active = false; },
    /** @param {number} now */
    draw(now) { if (active) stage.draw(now); },
    /** @param {KeyAction} input */
    input(input) {
      if (!active || element.closest("[inert]")) return false;
      const step = input.type === "confirm" ? 0 : input.type === "move" && input.dir === "s" ? 1 : input.type === "move" && input.dir === "n" ? -1 : null;
      if (step === null) return false;
      const next = titleMenuChoice(cursor, step, resumable, titled);
      if (next === null) return true;
      if (step === 0) buttons[next].click();
      else {
        mark(next);
        buttons[next].focus({ preventScroll: true });
        handlers.onCursor();
      }
      return true;
    },
  };
}
