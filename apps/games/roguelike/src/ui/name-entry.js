// 主人公の名前を決める画面（GD 58 章）。初めての冒険の前と、設定から変えるときに出す。描画と入力の受け取りのみ。
import { THEME, TOUCH } from "../data/view.js";
import { HERO_NAME, NAME_TEXT } from "../data/hero-name.js";
import { MESSAGES } from "../data/messages.js";
import { setKeyText } from "./key-text.js";

/**
 * 画面を作る。開いている間のキーは外へ伝えない（文字を打ってもゲームは動かない）。日本語の変換を決める Enter では始めない。
 * @param {{ onName: (name: string | null) => void }} handlers null は戻る
 * @returns {{ element: HTMLElement, update: (view: { naming: "first" | "rename" | null, heroName: string | null, resumable: boolean }) => void }} heroName は開いたときに入れておく名前
 */
export function createNameEntry(handlers) {
  const element = document.createElement("div");
  Object.assign(element.style, { // 上寄りに置き、スマホの文字入力で隠れないようにする
    position: "absolute", left: "50%", top: "10%", transform: "translateX(-50%)", display: "none", zIndex: "4", boxSizing: "border-box",
    flexDirection: "column", gap: "10px", padding: "14px 16px", width: "min(92vw, 360px)",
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
  Object.assign(note.style, { color: THEME.muted, fontSize: "0.85em" });
  const discard = document.createElement("div");
  discard.textContent = NAME_TEXT.discard;
  Object.assign(discard.style, { color: THEME.danger, fontSize: "0.85em" });
  const row = document.createElement("div");
  Object.assign(row.style, { display: "flex", gap: `${TOUCH.gap * 2}px`, flexWrap: "wrap" });
  const submit = () => { input.blur(); handlers.onName(input.value); };
  const cancel = () => { input.blur(); handlers.onName(null); };
  const ok = button(NAME_TEXT.ok, submit, THEME.accent);
  row.append(ok, button(NAME_TEXT.cancel, cancel, THEME.border));
  element.append(title, input, note, discard, row);
  element.addEventListener("click", (e) => e.stopPropagation());
  element.addEventListener("keydown", (e) => {
    e.stopPropagation();
    if (e.isComposing || e.keyCode === 229) return; // 変換中
    if (e.key === "Escape") { e.preventDefault(); cancel(); }
    else if (e.key === "Enter" && e.target === input) { e.preventDefault(); if (!e.repeat) submit(); }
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
      note.textContent = [NAME_TEXT.note(HERO_NAME.max, MESSAGES.you), ...(first ? [NAME_TEXT.later] : [])].join("。");
      setKeyText(ok, first ? NAME_TEXT.ok : NAME_TEXT.rename);
      discard.style.display = first && view.resumable ? "block" : "none";
      input.value = view.heroName ?? "";
      input.focus();
      input.select();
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
