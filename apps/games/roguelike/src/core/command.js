// クリックのコマンド（GD 3 章）: 見えているモンスターを選び、攻撃・調べる。
import { DIRECTIONS, chebyshev, delta, toIndex, inBounds } from "@kit/grid";
import { canStep } from "./map.js";
import { visibleIndices } from "./vision.js";
import { rankOf } from "./stats.js";
import { monsterName } from "./monster.js";
import { skillById } from "../data/skills.js";

/** @typedef {import("./reduce.js").GameState} GameState */
/** @typedef {import("./monster.js").Monster} Monster */
/** @typedef {import("@kit/grid").Point} Point */
/** @typedef {import("@kit/grid").Dir} Dir */

/**
 * p にいる、プレイヤーから見えているモンスター。いなければ null。
 * @param {GameState} state
 * @param {Point} p
 * @returns {Monster | null}
 */
export function visibleMonsterAt(state, p) {
  if (!inBounds(p, state.map.width, state.map.height)) return null;
  if (!visibleIndices(state.map, state.player).includes(toIndex(p, state.map.width))) return null;
  return state.monsters.find((m) => m.x === p.x && m.y === p.y) ?? null;
}

/**
 * id のモンスターを攻撃するときの向き。見えていない・隣でない・角で攻撃できないときは null。
 * この向きの move はぶつかる攻撃と同じ結果になる。
 * @param {GameState} state
 * @param {number} id
 * @returns {Dir | null}
 */
export function attackDir(state, id) {
  const m = state.monsters.find((x) => x.id === id);
  if (!m || !visibleMonsterAt(state, m)) return null;
  const p = state.player;
  if (chebyshev(p, m) !== 1 || !canStep(state.map, p, m)) return null;
  return DIRECTIONS.find((d) => { const v = delta(d); return v.x === m.x - p.x && v.y === m.y - p.y; }) ?? null;
}

/**
 * 調べた結果（GD 6.2・6.3・16 章）。ランクは個体値の合計から。name は色違いなら印つき。スキルは名前・説明・残りのクールタイム。
 * @param {Monster} m
 * @returns {{ name: string, level: number, rank: string, shiny: boolean, skills: { name: string, desc: string, cd: number }[] }}
 */
export function examine(m) {
  const skills = m.skills.map((s) => { const k = skillById(s.id); return { name: k.name, desc: k.desc, cd: s.cd }; });
  return { name: monsterName(m), level: m.level, rank: rankOf(m.ivs), shiny: m.shiny, skills };
}
