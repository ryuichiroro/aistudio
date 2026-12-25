// 自動プレイを複数のスレッドで分けて回し、記録を JSON に残す（balance.js から使う）。このファイル自身がスレッドの中身も兼ねる。
import { Worker, isMainThread, parentPort, workerData } from "node:worker_threads";
import { availableParallelism } from "node:os";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname } from "node:path";
import { measureRun } from "./measure.js";
import { stockSpeciesFor } from "./balance-stock.js";

/** @typedef {import("./measure.js").RunRecord} RunRecord */
/** @typedef {import("../src/data/dungeons.js").DungeonId} DungeonId */
/** 保存する形。runs はシードの順 @typedef {{ version: 1, at: string, seconds: number, runs: RunRecord[] }} RunFile */

/** ほかの作業のために空けておくスレッドの数 */
const SPARE_THREADS = 6;
/** 進み具合を出す間隔（回） */
const PROGRESS = 50;

if (!isMainThread && workerData === "balance-run") parentPort?.on("message", (/** @type {{ seed: number, dungeon: DungeonId } & import("./measure.js").RunOptions} */ { seed, dungeon, ...options }) => parentPort?.postMessage(measureRun(seed, "careful", true, dungeon, options)));

/**
 * シード first〜count の冒険を慎重な遊び方で回し、シードの順で返す。同じゲームなら、いつ何スレッドで回しても同じ記録。
 * @param {number} count
 * @param {DungeonId} [dungeon] 挑むダンジョン（既定は通常）
 * @param {{ condition?: import("./balance-conditions.js").Condition, stock?: boolean, halfThreads?: boolean, hero?: import("../src/data/hero-look.js").HeroId, art?: string, skill?: string, passive?: string, best?: boolean, first?: number }} [options] 仲間のクラスのロックなどの条件（既定は解放済み）、終盤種の同行、通常の半分の並列数、必ず覚える大技、候補に出たら必ず覚える技、候補に出たら必ず選ぶパッシブ、優秀な仲間を連れて行くか。first は最初のシード（既定は 1）
 * @returns {Promise<RunFile>}
 */
export async function runAll(count, dungeon = "normal", { condition = "open", stock = false, halfThreads = false, hero, art, skill, passive, best, first = 1 } = {}) {
  const started = Date.now();
  const queue = Array.from({ length: count - first + 1 }, (_, i) => first + i);
  /** @type {RunRecord[]} */
  const runs = [];
  const cores = availableParallelism();
  const usual = Math.max(Math.ceil(cores / 2), cores - SPARE_THREADS);
  const threads = Math.min(queue.length, halfThreads ? Math.max(1, Math.floor(usual / 2)) : usual);
  await Promise.all(Array.from({ length: threads }, () => new Promise((resolve, reject) => {
    const worker = new Worker(new URL(import.meta.url), { workerData: "balance-run" });
    const next = () => { const seed = queue.shift(); if (seed !== undefined) worker.postMessage({ seed, dungeon, condition, hero, art, skill, passive, best, species: stock ? stockSpeciesFor(seed) : undefined }); else worker.terminate().then(resolve, reject); };
    worker.on("message", (record) => {
      runs.push(record);
      if (runs.length % PROGRESS === 0) console.log(`balance: ${runs.length} / ${count - first + 1} 回（${Math.round((Date.now() - started) / 1000)} 秒）`);
      next();
    });
    worker.on("error", reject);
    next();
  })));
  return { version: 1, at: new Date().toISOString(), seconds: Math.round((Date.now() - started) / 1000), runs: runs.sort((a, b) => a.seed - b.seed) };
}

/** @param {string} path @param {unknown} data フォルダがなければ作って JSON を書く */
export function writeJson(path, data) {
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, `${JSON.stringify(data)}\n`);
}

/** @param {string} path @returns {RunFile} */
export function readRuns(path) {
  const data = JSON.parse(readFileSync(path, "utf8"));
  if (data?.version !== 1 || !Array.isArray(data.runs)) throw new Error(`計測の記録ではありません: ${path}`);
  return data;
}
