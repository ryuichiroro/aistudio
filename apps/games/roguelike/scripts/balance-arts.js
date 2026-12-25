// 大技の比較（GD 249.5）: 同じ主人公・同じシードで、覚える大技（art=）だけを変えた 2 つの記録を比べる。balance.js の arts から使う。
import { compareRuns } from "./balance-compare.js";
import { table } from "./balance-report.js";

/** @typedef {import("./measure.js").RunRecord} RunRecord */
/** @typedef {import("./balance-compare.js").Change} Change */
/**
 * 大技 1 つの使い方。clear は覚えた冒険のクリア率（%）、uses は 1 冒険あたりの使用回数、useRate は出せる相手がいたターンのうち使った割合（%）、per100 は敵が見えている 100 ターンあたりの使用回数
 * @typedef {{ art: string, clear: number, uses: number, chance: number, useRate: number, per100: number }} ArtUse
 */

/** 覚えた大技 @param {RunRecord} r */
const artOf = (r) => r.hero?.art ?? null;

/** @param {readonly RunRecord[]} runs 同じ大技を覚えた記録 @returns {ArtUse} */
function useOf(runs) {
  const sum = (/** @type {"uses" | "chance" | "fight"} */ k) => runs.reduce((n, r) => n + (r.hero ? r.hero.plain[k] + r.hero.haste[k] : 0), 0);
  const uses = sum("uses");
  return {
    art: artOf(runs[0]) ?? "", clear: (runs.filter((r) => r.result === "cleared").length / runs.length) * 100,
    uses: uses / runs.length, chance: sum("chance") / runs.length, useRate: (uses / sum("chance")) * 100, per100: (uses / sum("fight")) * 100,
  };
}

/**
 * 2 つの記録を比べる。大技を選ぶまでの進み方は同じはずなので、シードの並び・覚えたシードと階・覚えなかった冒険の記録が一致しなければエラーにする。
 * @param {readonly RunRecord[]} a
 * @param {readonly RunRecord[]} b
 * @returns {{ runs: number, learned: number, uses: [ArtUse, ArtUse], change: Change, whole: Change }} change は覚えた冒険だけ、whole は全部の冒険のクリア率（b − a）
 */
export function compareArts(a, b) {
  if (a.length !== b.length) throw new Error(`回数が違います: ${a.length} と ${b.length}`);
  const wrong = a.filter((r, i) => {
    const o = b[i];
    return r.seed !== o.seed || (artOf(r) === null) !== (artOf(o) === null) || r.hero?.artFloor !== o.hero?.artFloor || (artOf(r) === null && JSON.stringify(r) !== JSON.stringify(o));
  });
  if (wrong.length > 0) throw new Error(`覚えるまでの進み方が違うシード: ${wrong.map((r) => r.seed).join(" ")}`);
  const [la, lb] = [a, b].map((runs) => runs.filter((r) => artOf(r) !== null));
  for (const runs of [la, lb]) if (new Set(runs.map(artOf)).size !== 1) throw new Error("1 つの記録に、違う大技が混ざっているか、覚えた冒険がありません（art= を付けて測る）");
  const rate = (/** @type {readonly RunRecord[]} */ x, /** @type {readonly RunRecord[]} */ y) => compareRuns(x, y).changes[0];
  return { runs: a.length, learned: la.length, uses: [useOf(la), useOf(lb)], change: rate(la, lb), whole: rate(a, b) };
}

/** @param {ReturnType<typeof compareArts>} result @returns {string} 表（Markdown） */
export function artTable({ runs, learned, uses, change, whole }) {
  const f = (/** @type {number} */ v) => v.toFixed(1);
  const line = (/** @type {Change} */ c) => `${f(c.diff)}（95% の範囲 ${f(c.low)} 〜 ${f(c.high)}、${c.verdict}）`;
  const rows = uses.map((u, i) => [u.art, `${f(u.clear)}%`, `${f(i === 0 ? whole.before : whole.after)}%`, f(u.uses), f(u.chance), `${f(u.useRate)}%`, f(u.per100)]);
  return `${runs} 回のうち、覚えた冒険 ${learned} 回（2 つの記録で一致）\n\n${table(["大技", "覚えた冒険のクリア率", "全体のクリア率", "使用回数", "出せたターン", "使った割合", "敵が見えている 100 ターンあたり"], rows)}\n\n覚えた冒険の差 ${line(change)}\n全体の差 ${line(whole)}\n2 つを合わせた全体のクリア率 ${f((whole.before + whole.after) / 2)}%`;
}
