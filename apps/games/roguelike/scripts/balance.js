// バランスの計測（npm run balance）。慎重に進む自動プレイを回し、docs/BALANCE.md の自動の部分を作り直す。手で書いた部分は残す。
// 使い方: npm run balance [-- 回数（既定 400、200 以上）]
import { Worker, isMainThread, parentPort } from "node:worker_threads";
import { availableParallelism } from "node:os";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { measureRun } from "./measure.js";
import { buildReport, replaceAuto } from "./balance-report.js";

const DEFAULT_RUNS = 400;
const MIN_RUNS = 200;
const MAX_WORKERS = 16;
const OUTPUT = fileURLToPath(new URL("../../../../docs/BALANCE.md", import.meta.url));

/** @typedef {import("./measure.js").RunRecord} RunRecord */

if (isMainThread) {
  const runs = Math.max(MIN_RUNS, Math.floor(Number(process.argv[2] ?? DEFAULT_RUNS)) || DEFAULT_RUNS);
  const started = Date.now();
  const data = await runAll(Array.from({ length: runs }, (_, i) => i + 1));
  const now = new Date();
  const date = [now.getFullYear(), now.getMonth() + 1, now.getDate()].map((n) => String(n).padStart(2, "0")).join("-");
  const text = existsSync(OUTPUT) ? readFileSync(OUTPUT, "utf8") : "# バランスの分析\n";
  writeFileSync(OUTPUT, replaceAuto(text, buildReport(data, { date })));
  console.log(`balance: クリア率 ${((data.filter((r) => r.result === "cleared").length / runs) * 100).toFixed(1)}%（${runs} 回）`);
  console.log(`balance: docs/BALANCE.md を作り直しました（${Math.round((Date.now() - started) / 1000)} 秒）`);
} else {
  parentPort?.on("message", (/** @type {number} */ seed) => parentPort?.postMessage(measureRun(seed, "careful")));
}

/**
 * seeds の冒険を複数のスレッドで分けて回し、シードの順で返す。
 * @param {number[]} seeds
 * @returns {Promise<RunRecord[]>}
 */
async function runAll(seeds) {
  const queue = seeds.slice();
  /** @type {RunRecord[]} */
  const out = [];
  const count = Math.min(MAX_WORKERS, availableParallelism(), seeds.length);
  await Promise.all(Array.from({ length: count }, () => new Promise((resolve, reject) => {
    const worker = new Worker(new URL(import.meta.url));
    const next = () => { const seed = queue.shift(); if (seed !== undefined) worker.postMessage(seed); else worker.terminate().then(resolve, reject); };
    worker.on("message", (record) => { out.push(record); next(); });
    worker.on("error", reject);
    next();
  })));
  return out.sort((a, b) => a.seed - b.seed);
}
