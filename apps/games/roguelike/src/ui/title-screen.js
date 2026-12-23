import { heroName } from "../core/hero-name.js";
import { HERO_TITLE_TEXT } from "../data/hero-title.js";
import { CHANGELOG_TEXT } from "../data/changelog.js";
import { CREDITS_TEXT } from "../data/credits.js";
import { GUIDE_TEXT } from "../data/guide.js";
import { PAGE_TITLE, TITLE_TEXT } from "../data/strings.ja.js";
import { TITLE_COLORS } from "../data/title.js";
import { HERO_LOOK } from "../data/hero-look.js";
import { TEXT } from "../data/view.js";
import { createButton, setKind } from "./button.js";
import { createChangelog } from "./changelog.js";
import { createTitleBadge } from "./title-badge.js";
import { titleMenuItems, titleMenuLayout, titleMenuStep } from "./title-menu.js";
import { createTitleStage } from "./title-stage.js";

/** @typedef {import("../data/keys.js").KeyAction} KeyAction */
/** @typedef {Pick<import("./render.js").ViewState, "resumable" | "quality" | "heroLook" | "heroName">} TitleView */
/** @typedef {import("./title-menu.js").TitleItemId} TitleItemId */
/** @typedef {{ onNewGame: () => void, onContinue: () => void, onTitleMenu: (ask: import("./title-asks.js").TitleAsk | null) => void, onOpenGuide: () => void, onSettings: () => void, onCursor: () => void, onExpedition: (kind: import("../input/expeditions.js").OpenPanel) => void, titles: () => import("./achievements.js").Titles, onWear: (id: string | null) => void }} TitleHandlers */

const compactTitleQuery = "(max-width: 720px) and (orientation: portrait), (max-width: 520px)";

/** サブタイトルを「、」の後で分ける。1 行に入らない幅では、この区切りで折り返す。 @param {string} text @returns {string[]} */
export function subtitleParts(text) {
  return text.split(/(?<=、)/);
}

/** タイトルの操作と、文字の後ろを歩く隊列の表示を作る。 @param {TitleHandlers} handlers */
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
  const logo = document.createElement("div");
  logo.className = "title-logo";
  logo.append(english, heading, subtitle);
  brand.append(logo);
  const menu = document.createElement("nav");
  menu.className = "title-menu";
  menu.setAttribute("aria-label", TITLE_TEXT.menu);
  /** @type {TitleItemId} */
  let cursor = "start";
  let active = false, resumable = false, titled = false, shownHero = "";
  const compact = matchMedia(compactTitleQuery);
  const fitMenu = () => {
    if (!element.clientHeight) return;
    const { row, primary, padding, gap, font } = titleMenuLayout(element.clientHeight, compact.matches, titleMenuItems(resumable).length);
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
  const summary = document.createElement("summary");
  summary.textContent = CHANGELOG_TEXT.title;
  updates.append(summary, createChangelog());

  const saveDetails = document.createElement("small");
  /** @type {Record<TitleItemId, () => void>} */
  const actions = {
    resume: handlers.onContinue, start: handlers.onNewGame, companions: () => handlers.onTitleMenu("hub"), help: handlers.onOpenGuide, settings: handlers.onSettings,
    credits: () => handlers.onExpedition("credits"), hero: () => handlers.onExpedition("titles"),
  };
  /** @param {TitleItemId} id @param {string} text @param {HTMLButtonElement} [button] 省くと共通のボタン */
  const item = (id, text, button = createButton("")) => {
    const span = document.createElement("span");
    span.textContent = text;
    button.type = "button";
    button.append(span);
    button.addEventListener("focus", () => mark(id));
    button.addEventListener("click", () => {
      if (!active || element.closest("[inert]")) return;
      mark(id);
      actions[id]();
    });
    return button;
  };
  /** @type {Record<TitleItemId, HTMLButtonElement>} */
  const buttons = {
    resume: item("resume", TITLE_TEXT.resume), start: item("start", TITLE_TEXT.start), companions: item("companions", TITLE_TEXT.companions),
    help: item("help", GUIDE_TEXT.open), settings: item("settings", TEXT.settingsTitle),
    credits: item("credits", CREDITS_TEXT.title, document.createElement("button")), hero: item("hero", HERO_TITLE_TEXT.change, document.createElement("button")),
  };
  buttons.resume.append(saveDetails);
  /** 続きの有無に合わせてボタンを並べ直し、一番上だけを決定の金にして選ぶ */
  const arrange = () => {
    const items = titleMenuItems(resumable);
    /** @type {HTMLElement} */ (buttons.start.firstChild).textContent = resumable ? TITLE_TEXT.startOver : TITLE_TEXT.start;
    items.forEach((id, i) => setKind(buttons[id], i === 0 ? "decide" : "normal"));
    menu.replaceChildren(...items.map((id) => buttons[id]));
    fitMenu();
    mark(items[0]);
  };
  const footer = document.createElement("div");
  footer.className = "title-footer";
  const version = document.createElement("small");
  version.textContent = CREDITS_TEXT.version;
  footer.append(version, buttons.credits);
  const heroButton = buttons.hero;
  heroButton.className = "title-hero";
  heroButton.hidden = true;
  brand.append(heroButton);
  const stage = createTitleStage(() => {
    fitMenu(); // 画面の大きさが変わった直後は、メニューがまだ前の大きさのことがある
    const from = element.getBoundingClientRect();
    return [logo, heroButton, menu, updates, footer].map((el) => el.getBoundingClientRect()).filter((r) => r.width > 0)
      .map((r) => ({ left: r.left - from.left, top: r.top - from.top, right: r.right - from.left, bottom: r.bottom - from.top }));
  });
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

  /** @param {TitleItemId} id */
  function mark(id) {
    delete buttons[cursor].dataset.current;
    cursor = id;
    buttons[id].dataset.current = "true";
  }

  return {
    element,
    /** @param {import("../core/reduce.js").GameState} state @param {TitleView} view */
    show(state, view) {
      const first = !active;
      active = true;
      if (first) stage.start(state.seed, state.bossUnlock);
      if (first || resumable !== view.resumable) {
        resumable = view.resumable;
        arrange();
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
      if (input.type === "confirm") buttons[cursor].click();
      else if (input.type === "move" && (input.dir === "n" || input.dir === "s")) {
        mark(titleMenuStep(cursor, input.dir === "n" ? -1 : 1, resumable, titled));
        buttons[cursor].focus({ preventScroll: true });
        handlers.onCursor();
      } else return false;
      return true;
    },
  };
}
