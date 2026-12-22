// 「1 ファイル 300 行以内」（CLAUDE.md のルール 7）の検査。check.js から使う。
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

/** 1 ファイルの最大の行数 */
export const MAX_LINES = 300;

/**
 * 検査しないフォルダ（プロジェクトからの相対パス）。
 * ドット絵は文字列の行がそのまま絵の高さなので、行数はロジックの複雑さを表さず、分けると 1 枚の絵や 1 系統の絵が散らばる。
 */
const EXEMPT_DIRS = Object.freeze(["src/data/sprites/"]);

/**
 * 行数（最後の改行のあとは数えない）。
 * @param {string} text
 * @returns {number}
 */
export function countLines(text) {
  if (text === "") return 0;
  return text.split("\n").length - (text.endsWith("\n") ? 1 : 0);
}

/**
 * プロジェクトの src の JS のうち、MAX_LINES を超えるもの（行数の多い順）。
 * @param {string} root リポジトリのルート（絶対パス）
 * @param {readonly string[]} dirs プロジェクトのフォルダ（ルートからの相対パス。区切りは "/"）
 * @returns {{ file: string, lines: number }[]} file はルートからの相対パス
 */
export function findLongFiles(root, dirs) {
  return dirs.flatMap((dir) => {
    const src = join(root, dir, "src");
    if (!existsSync(src)) return [];
    return readdirSync(src, { recursive: true, encoding: "utf8" })
      .map((f) => `src/${f.split("\\").join("/")}`)
      .filter((f) => f.endsWith(".js") && !EXEMPT_DIRS.some((d) => f.startsWith(d)))
      .map((f) => ({ file: `${dir}/${f}`, lines: countLines(readFileSync(join(root, dir, f), "utf8")) }));
  }).filter((f) => f.lines > MAX_LINES).sort((a, b) => b.lines - a.lines);
}

/**
 * 超過したファイルを知らせる文（1 行目が件数、続けてファイル名と行数）。
 * @param {readonly { file: string, lines: number }[]} files
 * @returns {string}
 */
export function longFilesReport(files) {
  return [`check: NG 行数 ${files.length} 件（1 ファイル ${MAX_LINES} 行まで。役割のまとまりで分ける）`, ...files.map((f) => `${f.file}: ${f.lines} 行`)].join("\n");
}
