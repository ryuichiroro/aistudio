// 自動プレイの記録（measure.js）から、docs/BALANCE.md の自動で作る部分の文を組み立てる。
import { ITEMS, RARITIES, RARITY_RATES, itemById, itemWeight } from "../src/data/items.js";
import { speciesById } from "../src/data/monsters.js";
import { FLOORS } from "../src/data/rules.js";
import { TARGETS } from "./balance-targets.js";
import { enemyTables } from "./balance-enemies.js";

/** @typedef {import("./measure.js").RunRecord} RunRecord */

/** 自動で作る部分の印。この外側は手で書いた文として残す */
export const MARKS = Object.freeze({ start: "<!-- balance:auto:start -->", end: "<!-- balance:auto:end -->" });

const HEALS = ["heal", "healFull", "healParty"];
/** アイテムの種類分け（上から順に当てはまるもの） @type {readonly [string, (effect: string) => boolean][]} */
const GROUPS = [
  ["回復", (e) => HEALS.includes(e)], ["食べ物", (e) => e === "food"], ["攻撃", (e) => ["throw", "blast", "pierce", "bomb", "poisonFog"].includes(e)],
  ["装備", (e) => e === "equip"], ["補助", () => true],
];
const AIL = /** @type {Record<string, string>} */ ({ sleep: "眠り", poison: "毒", bind: "足止め" });

/**
 * text の印の間を auto に差し替える。印がなければ末尾に印ごと足す。
 * @param {string} text
 * @param {string} auto
 * @returns {string}
 */
export function replaceAuto(text, auto) {
  const block = `${MARKS.start}\n${auto.trim()}\n${MARKS.end}`;
  const i = text.indexOf(MARKS.start);
  const j = text.indexOf(MARKS.end);
  return i < 0 || j < i ? `${text.trimEnd()}\n\n${block}\n` : text.slice(0, i) + block + text.slice(j + MARKS.end.length);
}

/** @param {number[]} list */
const mean = (list) => (list.length === 0 ? 0 : list.reduce((a, b) => a + b, 0) / list.length);
/** @param {number} a @param {number} b */
const pct = (a, b) => (b === 0 ? 0 : (a / b) * 100);
/** @param {number} v @param {number} [digits] */
const fix = (v, digits = 1) => v.toFixed(digits);
/** @param {Record<string, number>} map */
const sum = (map) => Object.values(map).reduce((a, b) => a + b, 0);

/**
 * 表（Markdown）。
 * @param {readonly string[]} head
 * @param {readonly (readonly (string | number)[])[]} rows
 * @returns {string}
 */
export function table(head, rows) {
  return [head, head.map(() => "---"), ...rows].map((r) => `| ${r.join(" | ")} |`).join("\n");
}

/** id ごとの数を多い順に並べる @param {readonly string[]} ids @returns {[string, number][]} */
function tally(ids) {
  /** @type {Record<string, number>} */
  const map = {};
  for (const id of ids) map[id] = (map[id] ?? 0) + 1;
  return Object.entries(map).sort((a, b) => b[1] - a[1]);
}

/** 階ごとの集計 @param {RunRecord[]} runs */
function floorStats(runs) {
  return Array.from({ length: FLOORS.last }, (_, i) => {
    const floor = i + 1;
    const entries = runs.flatMap((r) => r.floors.filter((f) => f.floor === floor));
    const spent = runs.flatMap((r) => { const k = r.floors.findIndex((f) => f.floor === floor); return k >= 0 && r.floors[k + 1] ? [r.floors[k + 1].turn - r.floors[k].turn] : k >= 0 && r.result === "cleared" && floor === FLOORS.last ? [r.turns - r.floors[k].turn] : []; });
    return { floor, reached: entries.length, died: runs.filter((r) => r.floor === floor && r.result === "dead").length, entries, spent };
  });
}

/** 目標の幅と比べた印 @param {number} v @param {readonly number[]} range */
const judge = (v, range) => (v < range[0] ? "低い" : v > range[1] ? "高い" : "OK");

/** @param {RunRecord[]} runs */
function targetTable(runs) {
  /** @type {(string | number)[][]} */
  const rows = [];
  const add = (/** @type {string} */ name, /** @type {number} */ v, /** @type {readonly number[]} */ range, unit = "", digits = 0) => rows.push([name, `${range[0]}〜${range[1]}${unit}`, `${fix(v, digits)}${unit}`, judge(v, range)]);
  const won = runs.filter((r) => r.result === "cleared");
  const floors = floorStats(runs);
  const death = floors.map((f) => pct(f.died, f.reached));
  const use = (/** @type {string[]} */ effects) => pct(mean(runs.map((r) => countOf(r.used, effects))), mean(runs.map((r) => countOf(r.picked, effects))));
  add("クリア率", pct(won.length, runs.length), TARGETS.clear, "%");
  death.forEach((v, i) => add(`${i + 1}F で倒れる割合`, v, TARGETS.floorDeath, "%"));
  add("となりの階との差のいちばん大きいもの", Math.max(...death.slice(1).map((v, i) => Math.abs(v - death[i]))), TARGETS.floorStep, "pt");
  add("クリアまでのターン", mean(won.map((r) => r.turns)), TARGETS.turns);
  floors.slice(1).forEach((f) => add(`${f.floor}F に着いたときの Lv`, mean(f.entries.map((e) => e.level)), TARGETS.level[f.floor - 1], "", 1));
  add("申し出の回数（5F まで着いた回）", mean(runs.filter((r) => r.floor === FLOORS.last).map((r) => sum({ ...r.offers }))), TARGETS.offers, "回", 1);
  add("色違いに会った冒険", pct(runs.filter((r) => r.shiny > 0).length, runs.length), TARGETS.shiny, "%");
  add("回復を使った割合", use(HEALS), TARGETS.healUse, "%");
  add("食べ物を使った割合", use(["food"]), TARGETS.foodUse, "%");
  add("クリアまでに空腹の警告が出た冒険", pct(won.filter((r) => r.lowSatiety > 0).length, won.length), TARGETS.hungry, "%");
  return table(["項目", "目標", "現状", "判定"], rows);
}

/** effects の種類のアイテムの数 @param {Record<string, number>} map @param {readonly string[]} effects */
function countOf(map, effects) {
  return Object.entries(map).reduce((n, [id, c]) => n + (effects.includes(itemById(id).effect) ? c : 0), 0);
}

/** @param {RunRecord[]} runs */
function floorTable(runs) {
  return table(["階", "到達率", "ここで倒れた（着いた回のうち）", "かけたターン", "着いたときの Lv", "仲間", "最大 HP / 攻 / 防", "満腹度"], floorStats(runs).map((f) => {
    const avg = (/** @type {(e: import("./measure.js").FloorEntry) => number} */ get) => mean(f.entries.map(get));
    return [`${f.floor}F`, `${fix(pct(f.reached, runs.length))}%`, `${fix(pct(f.died, f.reached))}%（${f.died}/${f.reached}）`, fix(mean(f.spent), 0), fix(avg((e) => e.level)), fix(avg((e) => e.allies)), `${fix(avg((e) => e.hp), 0)} / ${fix(avg((e) => e.atk), 0)} / ${fix(avg((e) => e.def), 0)}`, fix(avg((e) => e.satiety), 0)];
  }));
}

/** @param {RunRecord[]} runs */
function causeTables(runs) {
  const dead = runs.filter((r) => r.cause);
  const kinds = /** @type {const} */ ([["foe", "普通の敵"], ["mid", "中ボス"], ["boss", "大ボス"], ["hunger", "空腹"], ["other", "その他"]]);
  const line = kinds.map(([k, name]) => `${name} ${fix(pct(dead.filter((r) => r.cause?.kind === k).length, dead.length), 0)}%`).join("、");
  const ailed = Object.keys(AIL).map((k) => `${AIL[k]} ${dead.filter((r) => r.cause?.ailed.includes(k)).length}`).join("、");
  const rows = floorStats(runs).map((f) => {
    const here = dead.filter((r) => r.floor === f.floor);
    return [`${f.floor}F`, here.length, tally(here.map((r) => r.cause?.species || r.cause?.kind || "")).slice(0, 5).map(([id, n]) => `${id === "hunger" ? "空腹" : id === "other" ? "その他" : speciesById(id).name} ${n}`).join("、")];
  });
  return `${line}。倒れたときにかかっていた状態異常: ${ailed}（${dead.length} 回中。毒だけでは倒れない決まり）\n\n${table(["階", "倒れた数", "倒した相手（多い順）"], rows)}`;
}

/** @param {RunRecord[]} runs */
function bossTable(runs) {
  const fights = runs.flatMap((r) => Object.entries(r.mids).map(([floor, m]) => ({ floor: Number(floor), ...m }))).sort((a, b) => a.floor - b.floor);
  const row = (/** @type {string} */ name, /** @type {{ won: boolean, turns: number }[]} */ list, /** @type {readonly number[]} */ range) => {
    const won = list.filter((m) => m.won);
    return [name, list.length, `${fix(pct(won.length, list.length), 0)}%`, judge(pct(won.length, list.length), range), fix(mean(won.map((m) => m.turns)), 0)];
  };
  const mids = [...new Set(fights.map((m) => m.species))].map((id) => { const list = fights.filter((m) => m.species === id); return row(`${list[0].floor}F ${speciesById(id).name}`, list, TARGETS.mid); });
  const bosses = [...new Set(runs.map((r) => r.boss).filter(Boolean))].sort().map((b) => row(`${FLOORS.last}F ${speciesById(b).name}`, runs.filter((r) => r.boss === b).map((r) => ({ won: r.result === "cleared", turns: r.turns - (r.floors.at(-1)?.turn ?? 0) })), TARGETS.boss));
  return `${table(["相手", "戦った回数", "勝率", "目標との比べ", "勝つまでのターン"], [...mids, ...bosses])}\n\n中ボスの目標は ${TARGETS.mid.join("〜")}%、大ボスは ${TARGETS.boss.join("〜")}%。大ボスは 5F に着いてからクリアした割合とターン数（途中で普通の敵に倒された回も負けに数える）。`;
}

/** @param {RunRecord[]} runs */
function itemTables(runs) {
  const group = (/** @type {string} */ id) => GROUPS.find(([, has]) => has(itemById(id).effect))?.[0] ?? "";
  const list = (/** @type {Record<string, number>} */ map) => Object.entries(map).flatMap(([id, n]) => Array.from({ length: n }, () => id));
  const per = (/** @type {(r: RunRecord) => string[]} */ get, /** @type {string} */ name) => fix(mean(runs.map((r) => get(r).filter((id) => group(id) === name).length)));
  const rows = GROUPS.map(([name]) => [name, per((r) => list(r.picked), name), name === "装備" ? "—" : per((r) => list(r.used), name), per((r) => r.left, name)]);
  const floors = Array.from({ length: FLOORS.last }, (_, i) => {
    const pool = ITEMS.filter((it) => it.weight > 0);
    const tier = (/** @type {typeof ITEMS[number]} */ it) => it.rarity ?? "common";
    const odds = (/** @type {typeof ITEMS[number]} */ it) => (RARITY_RATES[i][RARITIES.indexOf(tier(it))] * itemWeight(it, i + 1)) / pool.filter((o) => tier(o) === tier(it)).reduce((n, o) => n + itemWeight(o, i + 1), 0);
    const share = (/** @type {(it: typeof ITEMS[number]) => boolean} */ has) => `${fix(pool.filter(has).reduce((n, it) => n + odds(it), 0), 0)}%`;
    return [`${i + 1}F`, pool.length, ...GROUPS.map(([name]) => share((it) => group(it.id) === name)), ...RARITY_RATES[i].map((n) => `${n}%`)];
  });
  const each = ITEMS.map((it) => ({ it, p: mean(runs.map((x) => x.picked[it.id] ?? 0)), u: mean(runs.map((x) => x.used[it.id] ?? 0)), l: mean(runs.map((x) => x.left.filter((k) => k === it.id).length)) })).sort((a, b) => b.p - a.p);
  return `1 回の冒険で拾う数: ${fix(mean(runs.map((r) => sum(r.picked))))} 個・${fix(mean(runs.map((r) => Object.keys(r.picked).length)))} 種類\n\n${table(["種類", "拾った", "使った", "余り"], rows)}\n\n今の出現率（床のアイテム。data/items.js のレア度の確率と重みから計算）\n\n${table(["階", "種類の数", ...GROUPS.map(([n]) => n), "コモン", "レア", "レジェンダリー", "エピック"], floors)}\n\n<details><summary>アイテムごとの 1 回あたりの数</summary>\n\n${table(["アイテム", "拾った", "使った", "余り"], each.map((e) => [e.it.name, fix(e.p, 2), e.it.effect === "equip" ? "—" : fix(e.u, 2), fix(e.l, 2)]))}\n\n</details>`;
}

/** @param {RunRecord[]} runs */
function allyTable(runs) {
  const deep = runs.filter((r) => r.floor === FLOORS.last);
  const met = (/** @type {"shiny" | "nushi"} */ k) => `${fix(pct(runs.filter((r) => r[k] > 0).length, runs.length))}%`;
  const perFloor = Array.from({ length: FLOORS.last }, (_, i) => fix(mean(deep.map((r) => r.offers[i])))).join(" / ");
  return `${table(["1 回の冒険あたり", "値"], [
    ["申し出", fix(mean(runs.map((r) => sum({ ...r.offers }))))], ["申し出（5F まで着いた回）", fix(mean(deep.map((r) => sum({ ...r.offers }))))], ["階ごとの申し出（同、1F / 2F / …）", perFloor],
    ["仲間にした", fix(mean(runs.map((r) => r.recruits)))], ["倒れた仲間", fix(mean(runs.map((r) => r.alliesLost)))], ["色違いに会った冒険", met("shiny")], ["ぬしに会った冒険", met("nushi")],
    ["満腹度が 20 以下になった回数", fix(mean(runs.map((r) => r.lowSatiety)), 2)], ["満腹度が 0 になった回数", fix(mean(runs.map((r) => r.starved)), 2)],
  ])}`;
}

/**
 * 自動で作る部分の全文。
 * @param {RunRecord[]} runs
 * @param {{ date: string }} info
 * @returns {string}
 */
export function buildReport(runs, info) {
  const count = (/** @type {RunRecord["result"]} */ k) => runs.filter((r) => r.result === k).length;
  return `## 計測の結果
（ここは npm run balance が作る。手で直しても消える。${info.date}、慎重に進む自動プレイを ${runs.length} 回、シード 1〜${runs.length}）

クリア率 ${fix(pct(count("cleared"), runs.length))}%（平均到達階 ${fix(mean(runs.map((x) => x.floor)), 2)}F、平均 ${fix(mean(runs.map((x) => x.turns)), 0)} ターン、途中で進まなくなった回 ${count("stuck")}）

### 目標と現状
目標は案。apps/games/roguelike/scripts/balance-targets.js を直すと変わる。

${targetTable(runs)}

### 階ごとの進み方
${floorTable(runs)}

### 倒れた原因
${causeTables(runs)}

### 中ボスと大ボス
${bossTable(runs)}

### アイテム
${itemTables(runs)}

### 仲間と空腹
${allyTable(runs)}

${enemyTables(floorStats(runs).map((f) => mean(f.entries.map((e) => e.level))))}`;
}
