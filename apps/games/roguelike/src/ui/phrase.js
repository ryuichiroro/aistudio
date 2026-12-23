// 日本語の文を、単語の途中で折り返さないようにする（GD 230 章）。DOM を使わない。word-break: keep-all の要素に入れて使う。

/** 折り返してよい所の印（幅のない空白）と、折り返さない印・空白 */
const BREAK = "\u200b", JOIN = "\u2060", NBSP = "\u00a0";
const words = typeof Intl !== "undefined" && "Segmenter" in Intl ? new Intl.Segmenter("ja", { granularity: "word" }) : null;

/** 前の語と離さない語か: 助詞・送りがな（ひらがな）、開きかっこの次、続くカタカナ（クールタイム）、「3 体」「中ボス」「拾い方」のような 1 文字の漢字 @param {string} prev @param {string} next */
function sticks(prev, next) {
  if (!/^[\p{Script=Han}\p{Script=Katakana}A-Za-z0-9]/u.test(next)) return true;
  if (/[0-9A-Za-z+\u00a0]$/.test(prev)) return true;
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
    const list = words ? [...words.segment(kept)].map((s) => s.segment) : [kept];
    return list.map((word, i) => (i > 0 && !sticks(list[i - 1], word) ? BREAK : "") + word).join("").replace(/([」）])(?=\p{Script=Hiragana})/gu, `$1${JOIN}`);
  }).join("");
}
