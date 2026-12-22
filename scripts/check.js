// src の JS の行数（1 ファイル 300 行以内）と型（tsc の checkJs）を検査し、成功時は 1 行、失敗時は超えたファイルとエラー行だけを出す。使い方: npm run check
import { spawnSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { findLongFiles, longFilesReport } from "./lib/line-limit.js";
import { ROOT, listApps, listPackages } from "./lib/workspace.js";

const tsDir = join(ROOT, "node_modules", "typescript");
const tsPkg = JSON.parse(readFileSync(join(tsDir, "package.json"), "utf8"));
const tsc = join(tsDir, typeof tsPkg.bin === "string" ? tsPkg.bin : tsPkg.bin.tsc);

const started = performance.now();
const longFiles = findLongFiles(ROOT, [...listPackages(), ...listApps()].map((p) => p.dir));
const result = spawnSync(process.execPath, [tsc, "-p", "tsconfig.json", "--pretty", "false"], {
  cwd: ROOT,
  encoding: "utf8",
});
const secs = ((performance.now() - started) / 1000).toFixed(1);

if (longFiles.length > 0) {
  console.log(longFilesReport(longFiles));
  process.exitCode = 1;
}
if (result.status !== 0) {
  const output = `${result.stdout ?? ""}${result.stderr ?? ""}`.trim();
  const lines = output.split(/\r?\n/);
  const errors = lines.filter((l) => /error TS\d+/.test(l)).length;
  console.log(`check: NG tsc ${errors} 件`);
  console.log(lines.slice(0, 40).join("\n") + (lines.length > 40 ? `\n… 他 ${lines.length - 40} 行` : ""));
  process.exitCode = 1;
} else if (longFiles.length === 0) {
  console.log(`check: OK 行数・tsc (${secs}s)`);
}
