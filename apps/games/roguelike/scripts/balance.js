// バランスの計測。慎重に進む自動プレイをシード 1 から回し、記録を .balance/<名前>.json に残す。
// npm run balance                       … 最終確認。400 回を latest に残し、docs/BALANCE.md の自動の部分を作り直す（手で書いた部分は残す）
// npm run balance trial <名前> [回数] [ダンジョン] [条件] … 試し（既定 200 回・normal。強敵は hard、ぬしの巣窟は nushiDen。条件は仲間のクラス: 既定の open は解放済み、locked はロックして始める。切り分け用は balance-conditions.js）。どこかに hero=A と書くと主人公を指定できる（省くと、特性・専用技・弱点のない性能）。hero= と一緒に art=<大技の id> を書くと、必ずその大技を覚える（省くと、シードの偶数・奇数で選ぶ）。skill=<技の id> は、レベルアップの候補に出たら必ずその技を覚える（hero= がなくてもよい）。passive=<パッシブの id> も同じ。docs は変えない
// npm run balance extend <名前> <回数> [ダンジョン] [条件] … 試しの記録に、足りないシードだけを足して <回数> にする（ダンジョン・条件・hero・art・skill・passive は、前と同じものを書く）
// npm run balance compare <前> <後>      … 2 つの記録を同じシードどうしで比べ、表を出して <前>-<後>.json に残す
// npm run balance sum <名前…> [uses=<技の id>,…] … 記録をまとめて、クリア率・倒れた階・とどめの敵・技の使用回数を出す。trial に mates=best を付けると、優秀な仲間を連れて行く（GD 278 章）
// npm run balance arts <A> <B>           … 同じ主人公で art= だけを変えた 2 つの記録から、大技の強さと使い方を比べる
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { buildReport, replaceAuto } from "./balance-report.js";
import { compareRuns, compareTable } from "./balance-compare.js";
import { artTable, compareArts } from "./balance-arts.js";
import { DUNGEONS } from "../src/data/dungeons.js";
import { readRuns, runAll, writeJson } from "./balance-run.js";
import { stockRows } from "./balance-stock.js";
import { CONDITIONS } from "./balance-conditions.js";
import { takeHero } from "./hero-arg.js";
import { summary } from "./balance-sum.js";

/** 優秀な仲間を連れて行く指定（balance-mates.js） */
const BEST = "mates=best";
const FULL_RUNS = 400;
const TRIAL_RUNS = 200;
const ROOT = new URL("../../../../", import.meta.url);
const REPORT = fileURLToPath(new URL("docs/BALANCE.md", ROOT));

/** 記録の置き場所（git には入れない） @param {string} name */
function fileOf(name) {
  if (!/^[\w-]+$/.test(name)) throw new Error(`名前は半角の英数字と - _ だけ: ${name}`);
  return fileURLToPath(new URL(`.balance/${name}.json`, ROOT));
}

/** count 回を回して name に残す @param {string} name @param {number} count @param {import("../src/data/dungeons.js").DungeonId} [dungeon] @param {Parameters<typeof runAll>[2]} [options] */
async function measure(name, count, dungeon, options) {
  const file = fileOf(name);
  const old = options?.first ? readRuns(file).runs : [];
  const data = await runAll(count, dungeon, options);
  data.runs.unshift(...old);
  writeJson(file, data);
  const rate = (data.runs.filter((r) => r.result === "cleared").length / count) * 100;
  console.log(`balance: クリア率 ${rate.toFixed(1)}%（${count} 回・${data.seconds} 秒）→ ${file}`);
  return data.runs;
}

/** 今日の日付（YYYY-MM-DD） */
function today() {
  const now = new Date();
  return [now.getFullYear(), now.getMonth() + 1, now.getDate()].map((n) => String(n).padStart(2, "0")).join("-");
}

try {
  const { hero, art, skill, passive, args: [mode, ...args] } = takeHero(process.argv.slice(2).filter((a) => a !== BEST));
  const best = process.argv.includes(BEST);
  if (mode === undefined) {
    const runs = await measure("latest", FULL_RUNS);
    const text = existsSync(REPORT) ? readFileSync(REPORT, "utf8") : "# バランスの分析\n";
    writeFileSync(REPORT, replaceAuto(text, buildReport(runs, { date: today() })));
    console.log("balance: docs/BALANCE.md を作り直しました");
  } else if ((mode === "trial" || mode === "extend") && args[0]) {
    const count = Number(args[1] ?? TRIAL_RUNS);
    if (!Number.isInteger(count) || count < 2) throw new Error(`回数は 2 以上の整数: ${args[1]}`);
    const dungeon = DUNGEONS.find((d) => d.id === (args[2] ?? "normal"));
    if (!dungeon) throw new Error(`ダンジョンは ${DUNGEONS.map((d) => d.id).join("・")} のどれか: ${args[2]}`);
    const condition = CONDITIONS.find((c) => c === (args[3] ?? "open"));
    if (!condition) throw new Error(`4 つ目は ${CONDITIONS.join("・")} のどれか: ${args[3]}`);
    const done = mode === "extend" ? readRuns(fileOf(args[0])).runs.length : 0;
    if (count <= done) throw new Error(`もう ${done} 回あります`);
    await measure(args[0], count, dungeon.id, { condition, hero, art, skill, passive, best, ...(done > 0 ? { first: done + 1 } : {}) });
  } else if (mode === "stock-list") {
    console.log(["| 名前 | 系統 | 出る階 | クラス | Lv / HP / 攻撃 / 防御 / 速さ | 初期技 | 各ダンジョンの回数 |", "| --- | --- | --- | --- | --- | --- | ---: |", ...stockRows(TRIAL_RUNS)].join("\n"));
  } else if (mode === "survey" && args[0] && ["normal", "special"].includes(args[1])) {
    const cases = /** @type {[import("../src/data/dungeons.js").DungeonId, boolean][]} */ (args[1] === "normal" ? [["normal", false]] : [["hard", true], ["nushiDen", true], ["hard", false], ["nushiDen", false]]);
    for (const [dungeon, stock] of cases) {
      const name = `${args[0]}-${dungeon}-${stock ? "stock" : "solo"}`;
      if (existsSync(fileOf(name))) { console.log(`balance: ${name} を再利用`); continue; }
      await measure(name, dungeon === "normal" ? FULL_RUNS : TRIAL_RUNS, dungeon, { stock, halfThreads: true });
    }
  } else if (mode === "compare" && args[1]) {
    const result = compareRuns(readRuns(fileOf(args[0])).runs, readRuns(fileOf(args[1])).runs);
    const file = fileOf(`${args[0]}-${args[1]}`);
    writeJson(file, result);
    console.log(`${compareTable(result)}\n\nbalance: → ${file}`);
  } else if (mode === "sum" && args[0]) {
    const names = args.filter((a) => !a.startsWith("uses="));
    const uses = args.find((a) => a.startsWith("uses="))?.slice("uses=".length).split(",");
    console.log(summary(names.flatMap((name) => readRuns(fileOf(name)).runs), uses));
  } else if (mode === "arts" && args[1]) {
    console.log(artTable(compareArts(readRuns(fileOf(args[0])).runs, readRuns(fileOf(args[1])).runs)));
  } else throw new Error("使い方: npm run balance ／ npm run balance trial <名前> [回数] [ダンジョン] [条件] ／ npm run balance extend <名前> <回数> [ダンジョン] [条件] ／ npm run balance compare <前> <後> ／ npm run balance arts <A> <B>");
} catch (error) {
  console.error(`balance: ${error instanceof Error ? error.message : error}`);
  process.exitCode = 1;
}
