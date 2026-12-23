// 窓の共通の枠（GD 243 章）: 左上の見出しと補足、右上の「閉じる」「戻る」、縦に送る中身、下のボタンの列。見た目は windows.css、値は data/design.js の WINDOW。描画のみ。
import { WINDOW_TEXT } from "../data/design.js";
import { createButton } from "./button.js";
import { setKeyText } from "./key-text.js";

/** normal ふつう / alert 注意が必要 / menu 小さなメニュー @typedef {"normal" | "alert" | "menu"} WindowLine */
/** @typedef {"small" | "medium" | "large"} WindowSize */
/** close 見るだけの窓 / back 1 つ前の画面に帰る窓 @typedef {keyof typeof WINDOW_TEXT} CloseKind */
/**
 * @typedef {object} GameWindow
 * @property {HTMLElement} element
 * @property {HTMLElement} body 縦に送る中身
 * @property {HTMLElement} foot 下のボタンの列（中身は actions で入れる）
 * @property {HTMLElement} corner 右上のボタンの左の欄
 * @property {HTMLButtonElement | null} close 右上のボタン（onClose がなければ null）
 * @property {(title: string | HTMLElement[], note?: string) => void} heading 見出しと短い補足（`{…}` はキーの案内）
 * @property {(buttons: readonly HTMLElement[]) => void} actions 下のボタンを、決まった並びで入れる
 * @property {(line: WindowLine) => void} line 枠の色を替える
 * @property {(size: WindowSize, fit?: boolean) => void} size 大きさを替える。fit なら、幅を中身に合わせる
 * @property {(kind: CloseKind | null) => void} closeAs 右上のボタンの言い方。null は出さない（下に「やめる」のある中身）
 * @property {(above: readonly HTMLElement[], below?: readonly HTMLElement[]) => void} pin 送る中身の上と下に、動かさない部品を置く（タブなど）
 * @property {(on: boolean) => void} show
 */

/** @param {string} name クラス名 @param {string} [tag] @returns {HTMLElement} */
function box(name, tag = "div") {
  const el = document.createElement(tag);
  el.className = name;
  return el;
}

/** 種類の順。同じ種類の中は、渡した順のまま @param {HTMLElement} b */
const rank = (b) => ["btn-decide", "", "btn-danger", "btn-cancel"].findIndex((c, i) => (i === 1 ? !/btn-(decide|danger|cancel)/.test(b.className) : b.className.split(" ").includes(c)));

/** 下のボタンの並び: 決める・ほか・取り消せない操作・やめる @template {HTMLElement} T @param {readonly T[]} buttons @returns {T[]} */
export const actionOrder = (buttons) => [...buttons].sort((a, b) => rank(a) - rank(b));

/**
 * 窓を作る（閉じた状態）。中のクリックは外へ伝えない。
 * @param {string} name data-dialog の名前（枠の外を押したかの判定。input/outside.js）
 * @param {object} options
 * @param {string} [options.zIndex] data/design.js の Z。幕（win-backdrop）の中に置く窓では省く
 * @param {WindowSize} [options.size]
 * @param {boolean} [options.fit] 幅を中身に合わせるか（size は上限になる）
 * @param {WindowLine} [options.line]
 * @param {boolean} [options.dim] 周りを暗くするか（背後を押せない窓）
 * @param {() => void} [options.onClose] 右上のボタン。省くとボタンを出さない（選ぶまで閉じない窓と、下に「やめる」のある窓）
 * @param {string} [options.closeSound]
 * @param {string} [options.tag]
 * @returns {GameWindow}
 */
export function createWindow(name, { zIndex, size = "small", fit = false, line = "normal", dim = false, onClose, closeSound = "cancel", tag }) {
  const element = box("", tag);
  element.dataset.dialog = name;
  if (dim) element.dataset.dim = "";
  element.style.display = "none";
  if (zIndex) element.style.zIndex = zIndex;
  element.addEventListener("click", (e) => e.stopPropagation());
  const title = box("win-title"), note = box("win-note"), titles = box("win-titles"), corner = box("win-corner"), head = box("win-head");
  titles.append(title, note);
  head.append(titles, corner);
  const close = onClose ? createButton(WINDOW_TEXT.close, onClose, { kind: "cancel", sound: closeSound }) : null;
  if (close) {
    close.className += " win-close";
    head.append(close);
  }
  const body = box("win-body"), foot = box("win-foot");
  element.append(head, body, foot);
  /** @type {GameWindow} */
  const self = {
    element, body, foot, corner, close,
    heading(text, about = "") {
      setKeyText(title, typeof text === "string" ? text : "");
      if (typeof text !== "string") title.replaceChildren(...text);
      setKeyText(note, about);
    },
    actions: (buttons) => foot.replaceChildren(...actionOrder(buttons)),
    line(next) { element.dataset.line = next; },
    size(next, narrow = false) { element.className = ["win", `win-${next}`, ...(narrow ? ["win-fit"] : [])].join(" "); },
    closeAs(kind) {
      if (!close) return;
      close.style.display = kind ? "" : "none";
      if (kind) setKeyText(close, WINDOW_TEXT[kind]);
    },
    pin: (above, below = []) => element.replaceChildren(head, ...above, body, ...below, foot),
    show(on) { element.style.display = on ? "flex" : "none"; },
  };
  self.size(size, fit);
  self.line(line);
  return self;
}

/** 小さなメニューの枠（閉じた状態）。見出しと中身は、使う側が直接入れる @param {{ zIndex: string }} options @returns {HTMLElement} */
export function createMenuFrame({ zIndex }) {
  const element = box("win win-menu");
  element.dataset.line = "menu";
  Object.assign(element.style, { display: "none", zIndex });
  element.addEventListener("click", (e) => e.stopPropagation());
  return element;
}
