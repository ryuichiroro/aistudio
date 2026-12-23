import { Z } from "../data/design.js";
import { HERO_CHOICES, HERO_LOOK } from "../data/hero-look.js";
import { spriteCanvas } from "./sprite-cache.js";
/** @typedef {import("../data/hero-look.js").HeroLook} HeroLook */
// 主人公の名前を決める画面（GD 58 章）。初めての冒険の前と、設定から変えるときに出す。描画と入力の受け取りのみ。
import { THEME, TOUCH } from "../data/view.js";
import { HERO_NAME, NAME_TEXT } from "../data/hero-name.js";
import { MESSAGES } from "../data/messages.js";
import { createButton, setCurrent } from "./button.js";
import { setKeyText } from "./key-text.js";

/**
 * 画面を作る。開いている間のキーは外へ伝えない（文字を打ってもゲームは動かない）。日本語の変換を決める Enter では始めない。
 * @param {{ onName: (name: string | null, look?: HeroLook) => void }} handlers null は戻る
 * @returns {{ element: HTMLElement, settle: () => void, update: (view: { naming: "first" | "rename" | null, heroName: string | null, heroLook?: HeroLook, resumable: boolean }) => void }} heroName は開いたときに入れておく名前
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
      setCurrent(option, active);
    }
  }
  for (const { id, name, detail, sprite } of HERO_CHOICES) {
    const option = createButton("", () => choose(id), { sound: "cursor" });
    option.value = id;
    Object.assign(option.style, { padding: "7px 1px", fontSize: "14px" });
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
  const ok = createButton(NAME_TEXT.ok, submit, { kind: "decide" });
  const back = createButton(NAME_TEXT.cancel, cancel, { sound: "cancel" });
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
  let settled = true;
  return {
    element,
    /** 窓を開いたあとに呼ぶ: 入力欄を選ぶ（それまでは背後にあるものとして選べなくしてあり、フォーカスを置けない。ui/layers.js） */
    settle() {
      if (settled) return;
      settled = true;
      if (!matchMedia("(pointer: coarse)").matches) { input.focus(); input.select(); }
    },
    update(view) {
      if ((view.naming !== null) === open) return;
      open = view.naming !== null;
      settled = !open;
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
    },
  };
}
