// GitHub Pages に載せるファイルを _site にコピーする（階層はそのまま）。使い方: node scripts/pages.js
// 開発用のもの（node_modules・テスト・文書・スクリプト・設定・開発用ページ）は載せない。
import { cpSync, rmSync, existsSync, readdirSync } from "node:fs";
import { basename, join, relative, sep } from "node:path";
import { ROOT } from "./lib/workspace.js";

const OUT = join(ROOT, "_site");

/** 載せない名前（どの階層でも） */
const SKIP_NAMES = new Set([
  "node_modules", ".git", ".github", ".claude", "_site", "test", "docs", "scripts",
  "package.json", "package-lock.json", "tsconfig.json", "sprites.html", "fx-lab.html", "fx-lab",
]);

/**
 * 載せるファイル・フォルダか。
 * @param {string} src 絶対パス
 * @returns {boolean}
 */
function include(src) {
  const rel = relative(ROOT, src);
  const name = basename(src);
  if (rel.split(sep).some((part) => SKIP_NAMES.has(part))) return false;
  if (name.startsWith(".") || name.endsWith(".md")) return false;
  return true;
}

if (existsSync(OUT)) rmSync(OUT, { recursive: true, force: true });
for (const name of readdirSync(ROOT)) {
  const src = join(ROOT, name);
  if (include(src)) cpSync(src, join(OUT, name), { recursive: true, filter: include });
}
if (!existsSync(join(OUT, "index.html"))) throw new Error("pages: index.html がありません");
console.log(`pages: ${relative(ROOT, OUT)} に書き出しました`);
