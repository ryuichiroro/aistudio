// 本文の書体（fonts/ の game-text-*.woff2）に入れる文字の一覧（GD 234 章）。作り直す手順は docs/ASSETS.md。
// 使い方: node apps/games/roguelike/scripts/font-chars.js <書き出すファイル>
import { readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { transformSync } from "esbuild";

const APP = fileURLToPath(new URL("..", import.meta.url));
/** 開発用ページだけで使う所 */
const DEV_ONLY = /[\\/]fx-lab[\\/]/;

/** @param {string} text @returns {string[]} 重なりのない、文字コード順の文字（改行などは除く） */
const unique = (text) => [...new Set(text)].filter((c) => (c.codePointAt(0) ?? 0) >= 0x20).sort((a, b) => (a.codePointAt(0) ?? 0) - (b.codePointAt(0) ?? 0));

/**
 * src の下の JavaScript に書いてある文字（コメントは除く）。
 * @param {string} dir アプリからの場所（例: "src/data"）
 * @returns {string[]}
 */
export function charsIn(dir) {
  const files = readdirSync(join(APP, dir), { recursive: true, encoding: "utf8" }).filter((f) => f.endsWith(".js")).map((f) => join(APP, dir, f)).filter((f) => !DEV_ONLY.test(f));
  return unique(files.map((f) => transformSync(readFileSync(f, "utf8"), { charset: "utf8", legalComments: "none", minifyWhitespace: true }).code).join(""));
}

/** JIS X 0208 の区点の範囲の文字 @param {number} from @param {number} to 区（両端を含む） @returns {string} */
function jisRows(from, to) {
  const bytes = [];
  for (let row = from; row <= to; row++) for (let cell = 1; cell <= 94; cell++) bytes.push(0xa0 + row, 0xa0 + cell);
  return new TextDecoder("euc-jp").decode(new Uint8Array(bytes)).replaceAll("\ufffd", "");
}

/** 名前の入力などで使う基本の文字: 英数字・記号・かな（1〜8 区）と、JIS 第 1 水準の漢字（16〜47 区） @returns {string[]} */
export function basicChars() {
  const ascii = Array.from({ length: 95 }, (_, i) => String.fromCharCode(0x20 + i)).join("");
  return unique(ascii + jisRows(1, 8) + jisRows(16, 47));
}

/** 書体に入れる文字のすべて @returns {string[]} */
export const fontChars = () => unique([...basicChars(), ...charsIn("src")].join(""));

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  writeFileSync(process.argv[2], fontChars().join(""));
}
