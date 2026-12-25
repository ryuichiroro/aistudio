// 日本語の文を、単語の途中で折り返さないようにする（GD 230・235 章）。文に折り返してよい印を入れ（phrases）、印と空白だけで折り返す見た目（KEEP_WORDS）の要素に入れる。
// keep-all の扱いはブラウザで違う（Safari は句読点やかっこの所で折り返さないことがある）ので、折り返してよい所はすべて印で示す。

/** 折り返してよい所の印（幅のない空白）と、折り返さない印・空白 */
const BREAK = "\u200b", JOIN = "\u2060", NBSP = "\u00a0";
/** 折り返しの見た目。印だけで折り返し、1 語が幅より長いときだけ途中で切る */
export const KEEP_WORDS = Object.freeze({ wordBreak: "keep-all", overflowWrap: "break-word" });

const words = typeof Intl !== "undefined" && "Segmenter" in Intl ? new Intl.Segmenter("ja", { granularity: "word" }) : null;

/** 語に分ける。Intl.Segmenter がないブラウザでは、文字の種類の変わり目で分ける @param {string} text @returns {string[]} */
const split = (text) => (words ? [...words.segment(text)].map((s) => s.segment) : text.match(/\p{Script=Han}+|[\p{Script=Katakana}ー]+|\p{Script=Hiragana}+|[0-9A-Za-z]+|[^]/gu) ?? []);

/** 前の語と離さない語か: 助詞・送りがな（ひらがな）、開きかっこの次、続くカタカナ（クールタイム）、「3 体」「中ボス」「拾い方」のような 1 文字の漢字 @param {string} prev @param {string} next */
function sticks(prev, next) {
  if (/^[「（]/.test(next)) return prev === "" || /[「（\u2060]$/.test(prev);
  if (/[、。]$/.test(prev)) return /^[、。」）\s]/.test(next);
  if (!/^[\p{Script=Han}\p{Script=Katakana}A-Za-z0-9]/u.test(next)) return true;
  if (/[0-9A-Za-z+×\u00a0]$/.test(prev)) return true;
  if (/[「（]$/.test(prev) || next === "方" || /^\p{Script=Han}$/u.test(prev)) return true;
  if (/[\p{Script=Katakana}ー]$/u.test(prev) && /^\p{Script=Katakana}/u.test(next)) return true;
  return /^\p{Script=Han}$/u.test(next) && /[\p{Script=Han}\p{Script=Katakana}ー]$/u.test(prev);
}

/**
 * 語の切れ目に折り返してよい印を入れた文。{…}（キーの案内）の中はひとまとまりにする。見える文字は変わらない。
 * @param {string} text
 * @returns {string}
 */
export function phrases(text) {
  return text.split(/(\{[^{}]*\})/).map((part) => {
    if (part.startsWith("{")) return part.replaceAll(" ", NBSP);
    const kept = part.replace(/([0-9]) (?=[\p{Script=Han}\p{Script=Katakana}])/gu, `$1${NBSP}`).replace(/ (?=\p{Script=Hiragana})/gu, NBSP);
    const list = split(kept);
    return list.map((word, i) => (i > 0 && !sticks(list[i - 1], word) ? BREAK : "") + word).join("").replace(/([」）])(?=\p{Script=Hiragana})/gu, `$1${JOIN}`);
  }).join("");
}

/**
 * 2 行までに分けて全部出すのに要る幅（em）。半角は 0.65 文字と数える。
 * @param {string} text @returns {number}
 */
export function twoLineWidth(text) {
  const widths = phrases(text).split(BREAK).map((word) => [...word].reduce((sum, c) => sum + (c === JOIN ? 0 : c.charCodeAt(0) < 128 ? 0.65 : 1), 0));
  const all = widths.reduce((sum, w) => sum + w, 0);
  let first = 0;
  return widths.reduce((best, w) => { first += w; return Math.min(best, Math.max(first, all - first)); }, all);
}

/** 要素に、語の途中で折り返さない文を入れる @template {HTMLElement} T @param {T} el @param {string} text @returns {T} */
export function setPhrases(el, text) {
  el.textContent = phrases(text);
  Object.assign(el.style, KEEP_WORDS);
  return el;
}
