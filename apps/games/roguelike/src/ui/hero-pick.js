// 冒険の前に主人公を選ぶ画面の中身（GD 249 章）。上に全員の正面絵、下に選んでいる 1 人の戦い方。移動キーで替え、決定で進む。描画のみ。
import { HERO_CHOICES, HERO_LOOK } from "../data/hero-look.js";
import { HERO_KIT_TEXT as T, heroKit } from "../data/heroes.js";
import { NAME_TEXT } from "../data/hero-name.js";
import { THEME } from "../data/view.js";
import { createButton, setCurrent } from "./button.js";
import { nextChoice } from "./dungeon-pick.js";
import { heroKitRows } from "./hero-kit.js";
import { line } from "./learn.js";
import { KEEP_WORDS, phrases } from "./phrase.js";
import { spriteCanvas } from "./sprite-cache.js";

/** @typedef {import("../data/hero-look.js").HeroLook} HeroLook */

/**
 * @param {{ onChoose: (id: HeroLook) => void, onOk: () => void, select: import("./selection-sound.js").Select }} handlers onChoose は選び替え、onOk は決定
 * @returns {{ element: HTMLElement, ok: HTMLButtonElement, update: (hero: HeroLook, resumable: boolean) => void, focus: () => void, key: (e: KeyboardEvent) => void }} ok は窓の下に置く決定。focus は画面に出したあとに呼ぶ
 */
export function createHeroPick({ onChoose, onOk, select }) {
  const element = document.createElement("div");
  Object.assign(element.style, { display: "grid", gap: "var(--space-lg)" });
  const cards = document.createElement("div");
  cards.setAttribute("role", "group");
  cards.setAttribute("aria-label", T.pick);
  Object.assign(cards.style, { display: "grid", gridTemplateColumns: `repeat(${HERO_CHOICES.length}, minmax(0, 1fr))`, gap: "var(--space-md)" });
  const detail = document.createElement("div"); // 全員の説明を同じ場所に重ね、選び替えても窓の高さを変えない
  detail.style.display = "grid";
  /** @type {HeroLook} */
  let hero = HERO_LOOK.default;
  const options = HERO_CHOICES.map(({ id, name, detail: look, sprite }, i) => {
    const card = createButton("", () => onChoose(id), { sound: "cursor" });
    card.dataset.hero = id;
    Object.assign(card.style, { minWidth: "0", padding: "var(--space-md) 2px" });
    const canvas = spriteCanvas(sprite.rows, sprite.palette, HERO_LOOK.scale);
    Object.assign(canvas.style, { display: "block", margin: "0 auto", width: "min(96px, 90%, calc(22 * var(--dvh, 1dvh)))", height: "auto", imageRendering: "pixelated" });
    const label = line(phrases(T.option(i, name)), THEME.strong);
    Object.assign(label.style, KEEP_WORDS, { textWrap: "balance" });
    card.append(canvas, label);
    cards.append(card);
    const about = document.createElement("div");
    Object.assign(about.style, { gridArea: "1 / 1", display: "grid", alignContent: "start", gap: "var(--space-sm)", minWidth: "0" });
    const kit = heroKit(id);
    about.append(line(look, THEME.muted), ...(kit ? [heroKitRows(kit)] : []));
    detail.append(about);
    return { id, card, about };
  });
  const discard = line(NAME_TEXT.discard, THEME.danger);
  element.append(cards, detail, line(T.about, THEME.muted), discard);
  const ok = createButton(T.ok, onOk, { kind: "decide" });
  return {
    element,
    ok,
    update(next, resumable) {
      hero = next;
      discard.style.display = resumable ? "" : "none";
      for (const { id, card, about } of options) {
        setCurrent(card, id === hero);
        card.setAttribute("aria-pressed", String(id === hero));
        about.style.visibility = id === hero ? "visible" : "hidden";
      }
    },
    focus: () => ok.focus(),
    key(e) {
      if (e.ctrlKey || e.altKey || e.metaKey) return;
      const next = nextChoice(e.code, options.findIndex((o) => o.id === hero), options.length);
      if (next === null) return;
      e.preventDefault();
      e.stopPropagation();
      onChoose(options[next].id);
      ok.focus(); // どこを見ていても、決定 1 回で進めるように
      select("cursor");
    },
  };
}
