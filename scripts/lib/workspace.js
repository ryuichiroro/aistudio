// ワークスペースのアプリとパッケージを列挙する（scripts 共通）。
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

/** リポジトリのルート（絶対パス） */
export const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..", "..");

/**
 * @typedef {{ dir: string, name: string, pkg: Record<string, any> }} Project
 * dir はルートからの相対パス（区切りは "/"）
 */

/**
 * パターン "a/*" や "a/*\/*" に一致し package.json を持つフォルダを列挙する。
 * @param {string[]} segments 例: ["apps", "*", "*"]
 * @returns {Project[]}
 */
function findProjects(segments) {
  /** @type {string[]} */
  let dirs = [""];
  for (const seg of segments) {
    /** @type {string[]} */
    const next = [];
    for (const d of dirs) {
      const abs = join(ROOT, d);
      if (!existsSync(abs)) continue;
      if (seg !== "*") { next.push(d ? `${d}/${seg}` : seg); continue; }
      for (const e of readdirSync(abs, { withFileTypes: true })) {
        if (e.isDirectory() && !e.name.startsWith(".")) next.push(d ? `${d}/${e.name}` : e.name);
      }
    }
    dirs = next;
  }
  return dirs
    .filter((d) => existsSync(join(ROOT, d, "package.json")))
    .map((d) => {
      const pkg = JSON.parse(readFileSync(join(ROOT, d, "package.json"), "utf8"));
      return { dir: d, name: pkg.name, pkg };
    });
}

/** @returns {Project[]} apps/<種類>/<名前> の一覧 */
export function listApps() {
  return findProjects(["apps", "*", "*"]);
}

/** @returns {Project[]} packages/<名前> の一覧 */
export function listPackages() {
  return findProjects(["packages", "*"]);
}
