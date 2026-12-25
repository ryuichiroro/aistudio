// 計測の記録をまとめて読む（balance.js の sum）: クリア率、階ごとの倒れた割合、とどめを刺した敵、技の使用回数。
import { speciesById } from "../src/data/monsters.js";
import { FLOORS } from "../src/data/rules.js";
import { skillById } from "../src/data/skills.js";

/** @typedef {import("./measure.js").RunRecord} RunRecord */
/** 技の使用回数（使った者ごと） @typedef {Record<string, { hero: number, ally: number, foe: number }>} SkillUses */

/** そのターンの技を数える @param {SkillUses} uses 書き換える @param {import("../src/core/reduce.js").GameState} before @param {import("../src/core/reduce.js").GameState} after */
export function recordSkills(uses, before, after) {
  for (const e of after.events) {
    if (e.kind !== "skill") continue;
    const who = e.unit === "player" ? "hero" : [...before.allies, ...after.allies].some((a) => a.id === e.unit) ? "ally" : "foe";
    (uses[e.skill] ??= { hero: 0, ally: 0, foe: 0 })[who] += 1;
  }
}

/** @param {number} n @param {number} all */
const percent = (n, all) => `${((n / Math.max(1, all)) * 100).toFixed(1)}%`;

/**
 * 記録を Markdown で返す。
 * @param {readonly RunRecord[]} runs
 * @param {readonly string[]} [skills] 使用回数を出す技の id
 * @returns {string}
 */
export function summary(runs, skills = []) {
  const dead = runs.filter((r) => r.result === "dead");
  const floors = Array.from({ length: FLOORS.last }, (_, i) => `${i + 1}F ${percent(dead.filter((r) => r.floor === i + 1).length, runs.length)}（着いた回の ${percent(dead.filter((r) => r.floor === i + 1).length, runs.filter((r) => r.floor > i).length)}）`);
  /** @type {Map<string, number>} */
  const killers = new Map();
  for (const r of dead) {
    const rank = r.last?.rank ?? r.cause?.kind ?? "other";
    const key = `${rank} ${r.killer ? speciesById(r.killer).name : "なし"}${r.last?.skill ? `・${skillById(r.last.skill).name}` : ""}`;
    killers.set(key, (killers.get(key) ?? 0) + 1);
  }
  const rows = [...killers].sort((a, b) => b[1] - a[1]).slice(0, 15).map(([key, n]) => `${key} ${n}`);
  const uses = skills.map((id) => {
    const sum = (/** @type {"hero" | "ally" | "foe"} */ who) => runs.reduce((n, r) => n + (r.skills?.[id]?.[who] ?? 0), 0);
    return `| ${skillById(id).name} | ${sum("ally")} | ${sum("foe")} |`;
  });
  return [`クリア ${percent(runs.length - dead.length - runs.filter((r) => r.result === "stuck").length, runs.length)}（${runs.length} 回・打ち切り ${runs.filter((r) => r.result === "stuck").length}）`, `倒れた階: ${floors.join(" / ")}`, `とどめ: ${rows.join(" / ")}`, ...(uses.length > 0 ? ["| 技 | 仲間 | 敵 |", "|---|---:|---:|", ...uses] : [])].join("\n");
}
