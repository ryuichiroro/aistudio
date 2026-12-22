// GitHub Pages に載せるファイルを _site にコピーする（階層はそのまま）。使い方: node scripts/pages.js
// 開発用のもの（node_modules・テスト・文書・スクリプト・設定・開発用ページ・使っていない旧素材・手元だけの試遊の絵）は載せない。
// 名前が X.public.js のファイルは、公開用では X.js の中身として載せる（手元の X.js は開発用のものを読み込める）。
import { cpSync, rmSync, existsSync, readdirSync, renameSync } from "node:fs";
import { basename, join, relative, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";
import { ROOT } from "./lib/workspace.js";

/** 載せない名前（どの階層でも） */
const SKIP_NAMES = new Set([
  "node_modules", ".git", ".github", ".claude", "_site", "test", "docs", "scripts",
  "package.json", "package-lock.json", "tsconfig.json", "sprites.html", "fx-lab.html", "fx-lab",
  "art-archive", "vinnagi-trial.js",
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

/** X.public.js を X.js に置き換える @param {string} dir */
function usePublicVersions(dir) {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) usePublicVersions(path);
    else if (entry.name.endsWith(".public.js")) renameSync(path, path.replace(/\.public\.js$/, ".js"));
  }
}

/**
 * 公開用のファイルを out に書き出す（out は先に空にする）。
 * @param {string} [out] 書き出し先の絶対パス。既定はリポジトリ直下の _site
 * @returns {string} 書き出し先
 */
export function buildSite(out = join(ROOT, "_site")) {
  if (existsSync(out)) rmSync(out, { recursive: true, force: true });
  for (const name of readdirSync(ROOT)) {
    const src = join(ROOT, name);
    if (include(src)) cpSync(src, join(out, name), { recursive: true, filter: include });
  }
  usePublicVersions(out);
  if (!existsSync(join(out, "index.html"))) throw new Error("pages: index.html がありません");
  return out;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  console.log(`pages: ${relative(ROOT, buildSite())} に書き出しました`);
}
