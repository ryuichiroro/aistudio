// node:test を実行し、成功時は 1 行、失敗時は失敗箇所だけを出す。
// 使い方: npm test [-- <名前>]   名前はパッケージ名（rng / @kit/rng）かアプリ名（roguelike）
import { run } from "node:test";
import { existsSync, readdirSync } from "node:fs";
import { join, relative } from "node:path";
import { ROOT, listApps, listPackages } from "./lib/workspace.js";

const filter = process.argv[2];
const started = performance.now();

const projects = [...listPackages(), ...listApps()].filter(
  (p) => !filter || p.name === filter || p.name === `@kit/${filter}` || p.dir.endsWith(`/${filter}`),
);
if (filter && projects.length === 0) {
  console.error(`test: 「${filter}」に一致するパッケージ/アプリがありません`);
  process.exit(1);
}

const files = projects.flatMap((p) => {
  const dir = join(ROOT, p.dir, "test");
  if (!existsSync(dir)) return [];
  return readdirSync(dir).filter((f) => f.endsWith(".test.js")).map((f) => join(dir, f));
});

/** @param {string} file */
const rel = (file) => relative(ROOT, file).split("\\").join("/");

/**
 * 失敗の原因となったエラーを取り出す（node:test はエラーを包むため）。
 * @param {any} error
 * @returns {string}
 */
function describe(error) {
  const cause = error?.cause ?? error;
  const text = cause instanceof Error ? cause.message : String(cause);
  const lines = text.split("\n").filter((l) => l.trim() !== "");
  return lines.slice(0, 15).map((l) => `    ${l}`).join("\n") + (lines.length > 15 ? "\n    …" : "");
}

let passed = 0;
/** @type {string[]} */
const failures = [];

if (files.length > 0) {
  for await (const event of run({ files, concurrency: true })) {
    const data = /** @type {any} */ (event.data);
    if (event.type === "test:pass") {
      if (data.details?.type !== "suite") passed++;
    } else if (event.type === "test:fail") {
      if (data.details?.type === "suite" || data.details?.error?.failureType === "subtestsFailed") continue;
      const where = data.file ? `${rel(data.file)}${data.line ? `:${data.line}` : ""}` : "";
      failures.push(`  ✗ ${data.name} — ${where}\n${describe(data.details?.error)}`);
    }
  }
}

const secs = ((performance.now() - started) / 1000).toFixed(1);
const scope = filter ? ` [${filter}]` : "";
if (failures.length === 0) {
  console.log(`test: OK ${passed} 件${scope} (${secs}s)`);
} else {
  console.log(`test: NG ${failures.length} 件失敗 / ${passed + failures.length} 件${scope}`);
  console.log(failures.join("\n"));
  process.exitCode = 1;
}
