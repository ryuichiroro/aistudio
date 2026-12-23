// GitHub Pages に載せるファイルを _site に作る（階層はそのまま）。使い方: node scripts/pages.js
// アプリの部品（src と packages）は 1 つの JavaScript にまとめて載せる（lib/site-bundle.js）。
// まとめる前の部品と、開発用のもの（node_modules・テスト・文書・スクリプト・設定・開発用ページ・使っていない旧素材）は載せない。
import { cpSync, rmSync, existsSync } from "node:fs";
import { basename, join, relative, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";
import { bundleApp } from "./lib/site-bundle.js";
import { ROOT, listApps } from "./lib/workspace.js";

/** ルートで載せるもの */
const TOP = ["index.html", "favicon.svg", "LICENSE", "apps"];

/** 載せない名前（どの階層でも） */
const SKIP_NAMES = new Set([
  "node_modules", ".git", ".github", ".claude", "test", "docs", "scripts", "src",
  "package.json", "package-lock.json", "tsconfig.json", "sprites.html", "fx-lab.html", "fx-lab",
  "art-archive",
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

/**
 * 公開用のファイルを out に書き出す（out は先に空にする）。
 * @param {string} [out] 書き出し先の絶対パス。既定はリポジトリ直下の _site
 * @returns {Promise<string>} 書き出し先
 */
export async function buildSite(out = join(ROOT, "_site")) {
  if (existsSync(out)) rmSync(out, { recursive: true, force: true });
  for (const name of TOP) cpSync(join(ROOT, name), join(out, name), { recursive: true, filter: include });
  for (const { dir } of listApps()) await bundleApp(join(ROOT, dir), join(out, dir));
  return out;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  console.log(`pages: ${relative(ROOT, await buildSite())} に書き出しました`);
}
