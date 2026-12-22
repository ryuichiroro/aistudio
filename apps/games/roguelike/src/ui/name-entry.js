import { Z } from "../data/design.js";
import { HERO_CHOICES, HERO_LOOK } from "../data/hero-look.js";
import { spriteCanvas } from "./sprite-cache.js";
/** @typedef {import("../data/hero-look.js").HeroLook} HeroLook */
// 主人公の名前を決める画面（GD 58 章）。初めての冒険の前と、設定から変えるときに出す。描画と入力の受け取りのみ。
import { THEME, TOUCH } from "../data/view.js";
import { HERO_NAME, NAME_TEXT } from "../data/hero-name.js";
import { MESSAGES } from "../data/messages.js";
import { setKeyText } from "./key-text.js";

/**
 * 画面を作る。開いている間のキーは外へ伝えない（文字を打ってもゲームは動かない）。日本語の変換を決める Enter では始めない。
 * @param {{ onName: (name: string | null, look?: HeroLook) => void }} handlers null は戻る
 * @returns {{ element: HTMLElement, update: (view: { naming: "first" | "rename" | null, heroName: string | null, heroLook?: HeroLook, resumable: boolean }) => void }} heroName は開いたときに入れておく名前
 */
export function createNameEntry(handlers) {
  const element = document.createElement("div");
  Object.assign(element.style, { // 上寄りに置き、スマホの文字入力で隠れないようにする
    position: "absolute", left: "50%", top: "4%", maxHeight: "calc(92 * var(--dvh, 1dvh))", overflowY: "auto", touchAction: "pan-y", transform: "translateX(-50%)", display: "none", zIndex: Z.entry, boxSizing: "border-box",
    flexDirection: "column", gap: "10px", padding: "14px 16px", width: "min(calc(92 * var(--vw, 1vw)), 360px)",
    background: THEME.panel, border: `1px solid ${THEME.accent}`, borderRadius: `${THEME.radius}px`,
  });
  element.dataset.dialog = "name";
  const title = document.createElement("label");
  title.textContent = NAME_TEXT.title;
  title.htmlFor = "hero-name";
  title.style.color = THEME.accent;
  const input = document.createElement("input");
  Object.assign(input, { id: "hero-name", type: "text", maxLength: HERO_NAME.max, placeholder: MESSAGES.you, autocomplete: "off", spellcheck: false, enterKeyHint: "go" });
  Object.assign(input.style, { // 16px 未満だと iOS が画面を拡大する
    font: "inherit", fontSize: "18px", minHeight: "44px", boxSizing: "border-box", width: "100%", padding: "0 10px", userSelect: "text",
    color: THEME.text, background: THEME.background, border: `1px solid ${THEME.border}`, borderRadius: `${THEME.radius}px`,
  });
  input.style.setProperty("-webkit-user-select", "text");
  input.addEventListener("contextmenu", (e) => e.stopPropagation()); // 貼り付けのメニューは出す
  const note = document.createElement("div");
  note.className = "name-look-note";
  Object.assign(note.style, { color: THEME.muted, fontSize: "0.85em" });
  const discard = document.createElement("div");
  discard.textContent = NAME_TEXT.discard;
  Object.assign(discard.style, { color: THEME.danger, fontSize: "0.85em" });
  const row = document.createElement("div");
  Object.assign(row.style, { display: "flex", gap: `${TOUCH.gap * 2}px`, flexWrap: "wrap" });
  const choices = document.createElement("div");
  choices.className = "name-look-choices";
  choices.setAttribute("role", "group");
  choices.setAttribute("aria-label", HERO_LOOK.label);
  Object.assign(choices.style, { display: "grid", gridTemplateColumns: "1fr 1fr", gap: "8px" });
  /** @type {HeroLook} */
  let selected = HERO_LOOK.default;
  /** @param {HeroLook} id */
  function choose(id) {
    selected = id;
    for (const option of choices.querySelectorAll("button")) {
      const active = option.value === selected;
      option.setAttribute("aria-pressed", String(active));
      option.style.borderColor = active ? THEME.accent : THEME.border;
      option.style.color = active ? THEME.accent : THEME.text;
      option.style.background = active ? THEME.background : "transparent";
    }
  }
  for (const { id, name, detail, sprite } of HERO_CHOICES) {
    const option = button("", () => choose(id), THEME.border);
    option.dataset.choiceSound = "cursor";
    option.value = id;
    Object.assign(option.style, { padding: "6px 0", fontSize: "14px", borderWidth: "2px" });
    const canvas = spriteCanvas(sprite.rows, sprite.palette, HERO_LOOK.scale);
    Object.assign(canvas.style, { display: "block", margin: "auto", width: "min(96px, calc(22 * var(--dvh, 1dvh)))", imageRendering: "pixelated" });
    const description = document.createElement("span");
    description.className = "name-look-detail";
    description.textContent = detail;
    option.append(canvas, id + "　" + name, description);
    choices.append(option);
  }
  const submit = () => { input.blur(); handlers.onName(input.value, selected); };
  const cancel = () => { input.blur(); handlers.onName(null); };
  const ok = button(NAME_TEXT.ok, submit, THEME.accent);
  const back = button(NAME_TEXT.cancel, cancel, THEME.border);
  back.dataset.choiceSound = "cancel";
  back.dataset.titlePaneBack = "";
  row.append(ok, back);
  element.append(title, choices, input, note, discard, row);
  element.addEventListener("click", (e) => e.stopPropagation());
  element.addEventListener("keydown", (e) => {
    e.stopPropagation();
    if (e.isComposing || e.keyCode === 229) return; // 変換中
    if (e.key === "Escape") { e.preventDefault(); back.click(); }
    else if (e.key === "Enter" && e.target === input) { e.preventDefault(); if (!e.repeat) ok.click(); }
  });

  let open = false;
  return {
    element,
    update(view) {
      if ((view.naming !== null) === open) return;
      open = view.naming !== null;
      element.style.display = open ? "flex" : "none";
      if (!open) return;
      const first = view.naming === "first";
      choose(view.heroLook ?? HERO_LOOK.default);
      note.textContent = [HERO_LOOK.note, NAME_TEXT.note(HERO_NAME.max, MESSAGES.you), ...(first ? [NAME_TEXT.later] : [])].join("。");
      setKeyText(ok, first ? NAME_TEXT.ok : NAME_TEXT.rename);
      discard.style.display = first && view.resumable ? "block" : "none";
      input.value = view.heroName ?? "";
      element.scrollTop = 0;
      if (matchMedia("(pointer: coarse)").matches) choices.querySelector('[aria-pressed="true"]')?.scrollIntoView({ block: "nearest" });
      else { input.focus(); input.select(); }
    },
  };
}

/** @param {string} label @param {() => void} onClick @param {string} border @returns {HTMLButtonElement} */
function button(label, onClick, border) {
  const b = document.createElement("button");
  b.type = "button";
  setKeyText(b, label);
  Object.assign(b.style, {
    font: "inherit", color: THEME.text, background: "transparent", border: `1px solid ${border}`, borderRadius: `${THEME.radius}px`,
    padding: "0 12px", minHeight: "44px", cursor: "pointer", touchAction: "manipulation",
  });
  b.addEventListener("click", onClick);
  return b;
}
