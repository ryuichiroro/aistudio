// 調整の前と後の記録（balance-run.js）を同じシードどうしで比べ、差とそのばらつきから「差がはっきりあるか」を判定する。
import { FLOORS } from "../src/data/rules.js";
import { itemById } from "../src/data/items.js";
import { table } from "./balance-report.js";

/** @typedef {import("./measure.js").RunRecord} RunRecord */
/** 1 つの項目: 値 = 全部の回の num の合計 ÷ den の合計 × scale @typedef {{ name: string, unit: string, scale: number, num: (r: RunRecord) => number, den: (r: RunRecord) => number }} Metric */
/** error は差のばらつき（標準誤差）、low〜high は差の 95% の範囲、z は差 ÷ ばらつき @typedef {{ name: string, unit: string, before: number, after: number, diff: number, error: number, low: number, high: number, z: number, verdict: string }} Change */

/** 判定の境目（差がばらつきの何倍か）: clear 以上は偶然ではまず出ない（1% 未満）、maybe 以上は 5% 未満。項目が多いので、maybe だけでは決めない */
const LEVELS = Object.freeze({ clear: 2.58, maybe: 1.96 });

const one = () => 1;
const yes = (/** @type {boolean} */ v) => (v ? 1 : 0);
const cleared = (/** @type {RunRecord} */ r) => yes(r.result === "cleared");
const won = (/** @type {RunRecord} */ r) => yes(r.bossFight?.won === true);
const food = (/** @type {Record<string, number>} */ map) => Object.entries(map).reduce((n, [id, c]) => n + (itemById(id).effect === "food" ? c : 0), 0);
const rate = (/** @type {string} */ name, /** @type {Metric["num"]} */ num, /** @type {Metric["den"]} */ den = one) => ({ name, unit: "%", scale: 100, num, den });

/** @type {readonly Metric[]} */
export const METRICS = [
  rate("クリア率", cleared),
  ...Array.from({ length: FLOORS.last }, (_, i) => rate(`${i + 1}F で倒れる割合`, (r) => yes(r.result === "dead" && r.floor === i + 1), (r) => yes(r.floor >= i + 1))),
  { name: "平均到達階", unit: "F", scale: 1, num: (r) => r.floor, den: one },
  { name: "クリアまでのターン", unit: "", scale: 1, num: (r) => cleared(r) * r.turns, den: cleared },
  { name: "5F に着いたときの Lv", unit: "", scale: 1, num: (r) => r.floors[FLOORS.last - 1]?.level ?? 0, den: (r) => yes(r.floors.length >= FLOORS.last) },
  rate("大ボス戦の勝率", won, (r) => yes(Boolean(r.bossFight))),
  { name: "大ボス戦のターン（勝った回）", unit: "", scale: 1, num: (r) => won(r) * (r.bossFight?.turns ?? 0), den: won },
  rate("大ボス戦のあとの残り HP（勝った回）", (r) => won(r) * (r.bossFight?.hpLeft ?? 0), won),
  { name: "申し出の回数（5F まで着いた回）", unit: "回", scale: 1, num: (r) => (r.floor === FLOORS.last ? r.offers.reduce((a, b) => a + b, 0) : 0), den: (r) => yes(r.floor === FLOORS.last) },
  rate("食べ物を使った割合", (r) => food(r.used), (r) => food(r.picked)),
  rate("空腹の警告が出たクリア", (r) => cleared(r) * yes(r.lowSatiety > 0), cleared),
  rate("倒れた原因のうち空腹", (r) => yes(r.cause?.kind === "hunger"), (r) => yes(r.cause !== null)),
];

/**
 * 割合の値と、1 回ごとの値への効き方（その回がなければ値がどれだけ変わるか。合計は 0）。
 * @param {readonly RunRecord[]} runs
 * @param {Metric} m
 */
function ratio(runs, { num, den, scale }) {
  const sum = (/** @type {(r: RunRecord) => number} */ f) => runs.reduce((n, r) => n + f(r), 0);
  const total = sum(den);
  const value = total === 0 ? NaN : sum(num) / total;
  return { value: value * scale, pull: runs.map((r) => ((num(r) - value * den(r)) * runs.length * scale) / total) };
}

/**
 * 前と後を比べる。両方にあるシードだけを組にし、組ごとの差の散らばりからばらつきを出す。
 * @param {readonly RunRecord[]} before
 * @param {readonly RunRecord[]} after
 * @returns {{ pairs: number, same: number, changes: Change[] }} same は記録が完全に同じだった組の数
 */
export function compareRuns(before, after) {
  const bySeed = new Map(after.map((r) => [r.seed, r]));
  const pairs = before.flatMap((r) => { const other = bySeed.get(r.seed); return other ? [/** @type {const} */ ([r, other])] : []; });
  if (pairs.length < 2) throw new Error("同じシードの記録が足りません");
  const olds = pairs.map(([a]) => a);
  const news = pairs.map(([, b]) => b);
  const changes = METRICS.map((m) => {
    const a = ratio(olds, m);
    const b = ratio(news, m);
    const diff = b.value - a.value;
    const spread = a.pull.reduce((n, v, i) => n + (b.pull[i] - v) ** 2, 0) / (pairs.length - 1);
    const error = Math.sqrt(spread / pairs.length);
    const z = diff === 0 ? 0 : diff / error;
    const size = Math.abs(z);
    const verdict = Number.isNaN(diff) ? "回数が足りない" : size >= LEVELS.clear ? "差がある" : size >= LEVELS.maybe ? "あるかもしれない" : "差があるとは言えない";
    return { name: m.name, unit: m.unit, before: a.value, after: b.value, diff, error, low: diff - LEVELS.maybe * error, high: diff + LEVELS.maybe * error, z, verdict };
  });
  return { pairs: pairs.length, same: pairs.filter(([a, b]) => JSON.stringify(a) === JSON.stringify(b)).length, changes };
}

/** @param {ReturnType<typeof compareRuns>} result @returns {string} 表（Markdown） */
export function compareTable({ pairs, same, changes }) {
  const f = (/** @type {number} */ v) => (Number.isNaN(v) ? "—" : v.toFixed(1));
  const signed = (/** @type {number} */ v) => (v > 0 ? `+${f(v)}` : f(v));
  const rows = changes.map((c) => [c.name, `${f(c.before)}${c.unit}`, `${f(c.after)}${c.unit}`, signed(c.diff), `±${f(c.error)}`, `${signed(c.low)} 〜 ${signed(c.high)}`, c.verdict]);
  return `同じシード ${pairs} 組（まったく同じ記録 ${same} 組）\n\n${table(["項目", "前", "後", "差", "ばらつき", "差の 95% の範囲", "判定"], rows)}`;
}
