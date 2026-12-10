// 各アプリ直下の HTML（index.html と、印のある開発用ページ）に、package.json の @kit/* 依存（推移的）から import map を書き込む。
import { readFileSync, readdirSync, writeFileSync } from "node:fs";
import { join, relative } from "node:path";
import { ROOT, listApps, listPackages } from "./lib/workspace.js";

const START = "<!-- importmap:start -->";
const END = "<!-- importmap:end -->";

const packages = new Map(listPackages().map((p) => [p.name, p]));

/**
 * @kit/* の依存を推移的に集める。
 * @param {Record<string, any>} pkg
 * @param {string} owner エラー表示用
 * @param {Set<string>} [seen]
 * @returns {Set<string>}
 */
function collectKitDeps(pkg, owner, seen = new Set()) {
  for (const name of Object.keys(pkg.dependencies ?? {})) {
    if (!name.startsWith("@kit/") || seen.has(name)) continue;
    const dep = packages.get(name);
    if (!dep) throw new Error(`${owner}: ${name} が packages/ にありません`);
    seen.add(name);
    collectKitDeps(dep.pkg, name, seen);
  }
  return seen;
}

/**
 * @param {string} appDir
 * @param {Set<string>} deps
 * @param {string} indent
 * @returns {string}
 */
function renderImportMap(appDir, deps, indent) {
  /** @type {Record<string, string>} */
  const imports = {};
  for (const name of [...deps].sort()) {
    const target = join(ROOT, /** @type {any} */ (packages.get(name)).dir, "src", "index.js");
    imports[name] = relative(join(ROOT, appDir), target).split("\\").join("/");
  }
  const json = JSON.stringify({ imports }, null, 2).split("\n").join(`\n${indent}`);
  return `${START}\n${indent}<script type="importmap">\n${indent}${json}\n${indent}</script>\n${indent}${END}`;
}

let changed = 0;
let total = 0;
try {
  for (const app of listApps()) {
    const deps = collectKitDeps(app.pkg, app.name);
    const pages = readdirSync(join(ROOT, app.dir)).filter((f) => f.endsWith(".html")).sort();
    for (const page of pages) {
      const file = join(ROOT, app.dir, page);
      const html = readFileSync(file, "utf8");
      const s = html.indexOf(START);
      const e = html.indexOf(END);
      if (s < 0 && page !== "index.html") continue;
      if (s < 0 || e < s) throw new Error(`${app.dir}/${page}: ${START} 〜 ${END} がありません`);
      const indent = html.slice(html.lastIndexOf("\n", s) + 1, s);
      const next = html.slice(0, s) + renderImportMap(app.dir, deps, indent) + html.slice(e + END.length);
      total++;
      if (next !== html) { writeFileSync(file, next); changed++; }
    }
  }
} catch (err) {
  console.error(`sync: 失敗 — ${/** @type {Error} */ (err).message}`);
  process.exit(1);
}
console.log(`sync: ${total} ページ中 ${changed} 件を更新`);
