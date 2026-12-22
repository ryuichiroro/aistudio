// クレジット画面の中身（GD 210 章）: 制作者と、同梱フォントと他者のプログラムの著作権表示・ライセンス。描画のみ。
import { CODE_CREDITS, CREDITS_TEXT as T, FONT_CREDITS, FONT_DIR } from "../data/credits.js";
import { GAME_NAME } from "../data/strings.ja.js";
import { THEME } from "../data/view.js";
import { line } from "./learn.js";

/** @param {string} text @returns {HTMLElement} */
function heading(text) {
  const el = document.createElement("h3");
  el.textContent = text;
  Object.assign(el.style, { margin: "18px 0 4px", fontSize: "1em", color: THEME.accent });
  return el;
}

/** 長い URL もスマホの幅で折り返す行 @param {string} text @param {string} color @returns {HTMLElement} */
function row(text, color) {
  const el = line(text, color);
  el.style.overflowWrap = "anywhere";
  return el;
}

/** 1 件分: 名前、説明の行、別のタブで開くリンク @param {string} name @param {readonly string[]} notes @param {string} label @param {string} href @returns {HTMLElement} */
function entryOf(name, notes, label, href) {
  const entry = document.createElement("div");
  const link = document.createElement("a");
  Object.assign(link, { href, target: "_blank", rel: "noopener", textContent: label });
  Object.assign(link.style, { display: "inline-block", padding: "10px 0", color: THEME.accent });
  link.addEventListener("keydown", (e) => { if (e.key === "Enter") e.stopPropagation(); }); // ゲームの決定キーにせず、リンクを開く
  entry.append(row(name, THEME.text), ...notes.map((note) => row(note, THEME.muted)), link);
  Object.assign(entry.style, { padding: "8px 0", borderBottom: `1px solid ${THEME.border}` });
  return entry;
}

/** クレジット画面の中身: 名前とバージョン、制作、使用フォント、使用プログラムの順。 @returns {HTMLElement[]} */
export function creditList() {
  return [row(T.heading(GAME_NAME.ja), THEME.text), heading(T.author), row(T.authorName, THEME.text), row(T.copyright, THEME.muted), row(T.terms, THEME.muted),
    heading(T.fonts), row(T.fontNote, THEME.muted), ...FONT_CREDITS.map((f) => entryOf(f.name, [f.copyright, f.license], T.fullLicense, FONT_DIR + f.licenseFile)),
    heading(T.code), row(T.codeNote, THEME.muted), ...CODE_CREDITS.map((c) => entryOf(c.name, [c.author, c.license], T.source, c.url))];
}
