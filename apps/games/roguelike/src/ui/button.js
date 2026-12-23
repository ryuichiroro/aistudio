// ボタンの共通の部品（GD 212 章）。見た目は buttons.css。src/ui のボタンはここで作る（例外は test/button.test.js の一覧）。
import { setKeyText } from "./key-text.js";

/** normal 通常 / decide 決定（金の塗り。1 つの画面で原則 1 つ） / danger 取り消せない操作 / cancel やめる・戻る・閉じる（GD 243 章） / small 小 @typedef {"normal" | "decide" | "danger" | "cancel" | "small"} ButtonKind */
/** row 左寄せの 1 行 / card 説明つきの選択肢 / tool 高さの決まった冒険中のボタン / tab 同じくタブ / page 窓の中のタブ（ui/tabs.js） @typedef {"row" | "card" | "tool" | "tab" | "page"} ButtonLayout */

/**
 * ボタンを作る。使用不可（aria-disabled）の間は onClick を呼ばない。
 * @param {string} label `{…}` はキーの案内
 * @param {(e: MouseEvent) => void} [onClick]
 * @param {object} [options]
 * @param {ButtonKind} [options.kind]
 * @param {ButtonLayout} [options.layout]
 * @param {boolean} [options.disabled] 使用不可か（あとから変えるのは setDisabled）
 * @param {boolean} [options.current] 選んでいるものか（あとから変えるのは setCurrent）
 * @param {boolean} [options.pressed] 選ぶ・外すの切り替えなら、その状態
 * @param {string} [options.sound] 押したときの音（data-choice-sound）
 * @param {Document} [options.doc]
 * @returns {HTMLButtonElement}
 */
export function createButton(label, onClick, { kind = "normal", layout, disabled = false, current = false, pressed, sound, doc = document } = {}) {
  const button = doc.createElement("button");
  button.type = "button";
  button.className = ["btn", `btn-${kind}`, ...(layout ? [`btn-${layout}`] : [])].join(" ");
  if (label) setKeyText(button, label);
  if (sound) button.dataset.choiceSound = sound;
  if (pressed !== undefined) button.setAttribute("aria-pressed", String(pressed));
  if (disabled) setDisabled(button, true);
  if (current) setCurrent(button, true);
  if (onClick) button.addEventListener("click", (e) => { if (button.getAttribute("aria-disabled") !== "true") onClick(e); });
  return button;
}

/** 使用不可にする・戻す（フォーカスと説明は残す） @param {HTMLElement} button @param {boolean} on */
export function setDisabled(button, on) { button.setAttribute("aria-disabled", String(on)); }

/** 外側の線の色を変える（ねらい目・状態の印。縁の立体は残る）。null で元に戻す @param {HTMLElement} button @param {string | null} color */
export function setLine(button, color) {
  if (color === null) button.style.removeProperty("--btn-line");
  else button.style.setProperty("--btn-line", color);
}

/** 通常と決定を切り替える（金の塗りを、画面の中の 1 つに移すとき） @param {HTMLElement} button @param {"normal" | "decide"} kind */
export function setKind(button, kind) {
  button.classList.toggle("btn-decide", kind === "decide");
  button.classList.toggle("btn-normal", kind === "normal");
}

/** 選んでいるものとして、枠と文字を強調する @param {HTMLElement} button @param {boolean} on */
export function setCurrent(button, on) { button.dataset.current = String(on); }
