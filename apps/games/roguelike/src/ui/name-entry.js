import { Z } from "../data/design.js";
import { HERO_CHOICES, HERO_LOOK } from "../data/hero-look.js";
import { spriteCanvas } from "./sprite-cache.js";
/** @typedef {import("../data/hero-look.js").HeroLook} HeroLook */
// 主人公の名前を決める画面（GD 58 章）。初めての冒険の前と、設定から変えるときに出す。描画と入力の受け取りのみ。
import { THEME } from "../data/view.js";
import { HERO_NAME, NAME_TEXT } from "../data/hero-name.js";
import { MESSAGES } from "../data/messages.js";
import { createButton, setCurrent } from "./button.js";
import { setKeyText } from "./key-text.js";
import { createWindow } from "./window.js";

/**
 * 画面を作る。開いている間のキーは外へ伝えない（文字を打ってもゲームは動かない）。日本語の変換を決める Enter では始めない。
 * @param {{ onName: (name: string | null, look?: HeroLook) => void }} handlers null は戻る
 * @returns {{ element: HTMLElement, settle: () => void, update: (view: { naming: "first" | "rename" | null, heroName: string | null, heroLook?: HeroLook, resumable: boolean }) => void }} heroName は開いたときに入れておく名前
 */
export function createNameEntry(handlers) {
  const win = createWindow("name", { zIndex: Z.entry, onClose: () => cancel() });
  const { element, body } = win;
  element.className += " win-top"; // 上寄りに置き、スマホの文字入力で隠れないようにする
  win.closeAs("back");
  win.heading(NAME_TEXT.title);
  const input = document.createElement("input");
  input.setAttribute("aria-label", NAME_TEXT.title);
  Object.assign(input, { id: "hero-name", type: "text", maxLength: HERO_NAME.max, placeholder: MESSAGES.you, autocomplete: "off", spellcheck: false, enterKeyHint: "go" });
  Object.assign(input.style, { // 16px 未満だと iOS が画面を拡大する
    font: "inherit", fontSize: "18px", minHeight: "44px", boxSizing: "border-box", width: "100%", padding: "0 10px", userSelect: "text",
    color: THEME.text, background: THEME.background, border: `1px solid ${THEME.border}`, borderRadius: `${THEME.radius}px`,
  });
  input.style.setProperty("-webkit-user-select", "text");
  input.addEventListener("contextmenu", (e) => e.stopPropagation()); // 貼り付けのメニューは出す
  const note = document.createElement("div");
  note.className = "name-look-note";
  Object.assign(note.style, { color: THEME.muted, fontSize: "0.86em" });
  const discard = document.createElement("div");
  discard.textContent = NAME_TEXT.discard;
  Object.assign(discard.style, { color: THEME.danger, fontSize: "0.86em" });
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
  win.actions([ok]);
  body.append(choices, input, note, discard);
  element.addEventListener("keydown", (e) => {
    e.stopPropagation();
    if (e.isComposing || e.keyCode === 229) return; // 変換中
    if (e.key === "Escape") { e.preventDefault(); win.close?.click(); }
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
      win.show(open);
      if (!open) return;
      const first = view.naming === "first";
      choose(view.heroLook ?? HERO_LOOK.default);
      note.textContent = [HERO_LOOK.note, NAME_TEXT.note(HERO_NAME.max, MESSAGES.you), ...(first ? [NAME_TEXT.later] : [])].join("。");
      setKeyText(ok, first ? NAME_TEXT.ok : NAME_TEXT.rename);
      discard.style.display = first && view.resumable ? "block" : "none";
      input.value = view.heroName ?? "";
      body.scrollTop = 0;
      if (matchMedia("(pointer: coarse)").matches) choices.querySelector('[aria-pressed="true"]')?.scrollIntoView({ block: "nearest" });
    },
  };
}
