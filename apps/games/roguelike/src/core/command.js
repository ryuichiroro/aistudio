// クリックのコマンド（GD 3 章）: 見えているモンスターを選び、攻撃・調べる。
import { DIRECTIONS, delta, step, toIndex, inBounds } from "@kit/grid";
import { skillDesc } from "../data/skill-desc.js";
import { canReach, cellsOf, contact, covers, inCells } from "./body.js";
import { canStep } from "./map.js";
import { aimable } from "./midboss-guard.js";
import { braced } from "./foe-guard.js";
import { partyView } from "./vision.js";
import { rankOf } from "./stats.js";
import { monsterName } from "./monster.js";
import { slotSkill } from "./skills.js";

/** @typedef {import("./reduce.js").GameState} GameState */
/** @typedef {import("./monster.js").Monster} Monster */
/** @typedef {import("@kit/grid").Point} Point */
/** @typedef {import("@kit/grid").Dir} Dir */

/**
 * p にいる、プレイヤーから見えているモンスター。いなければ null（アイテムに化けている中ボスも、いないものとして扱う。GD 35.3）。
 * @param {GameState} state
 * @param {Point} p
 * @returns {Monster | null}
 */
export function visibleMonsterAt(state, p) {
  if (!inBounds(p, state.map.width, state.map.height)) return null;
  if (!partyView(state).includes(toIndex(p, state.map.width))) return null;
  return state.monsters.find((m) => covers(m, p) && !m.disguised) ?? null;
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
  const p = state.player;
  if (!m || m.disguised || !canReach(state.map, p, m)) return null; // 視界の計算は重いので、手が届くときだけ
  if (!inCells(new Set(partyView(state)), m, state.map.width)) return null;
  const near = [contact(p, m).to, ...cellsOf(m)].find((c) => canStep(state.map, p, c)); // 大物は正面のマスを先に
  return near ? directionToward(p, near) : null;
}

/**
 * dir の斜め隣に見えている敵がいるのに、壁の角をはさんでいて手が届かないか。
 * @param {GameState} state
 * @param {Dir} dir
 * @returns {boolean}
 */
export function cornerFoe(state, dir) {
  const to = step(state.player, dir);
  const m = canStep(state.map, state.player, to) ? null : visibleMonsterAt(state, to);
  return m !== null && aimable(m) && !canReach(state.map, state.player, m);
}

/**
 * dir へ動くと、見えている敵にぶつかるか（化けた敵や土の中の敵がいることは知らせない）。
 * @param {GameState} state
 * @param {Dir} dir
 * @returns {boolean}
 */
export function bumpsFoe(state, dir) {
  return bumpTarget(state, dir) !== null;
}

/** dir へ動くとぶつかる、見えている敵 @param {GameState} state @param {Dir} dir @returns {Monster | null} */
function bumpTarget(state, dir) {
  const to = step(state.player, dir);
  const m = canStep(state.map, state.player, to) ? visibleMonsterAt(state, to) : null;
  return m !== null && aimable(m) ? m : null;
}

/**
 * dir へ動くと、反撃の構えをとっている見えている敵にぶつかって、はね返されるか（GD 228 章）。主人公が眠っていて動けないときは false。
 * @param {GameState} state
 * @param {Dir} dir
 * @returns {boolean}
 */
export function bumpsBraced(state, dir) {
  const m = state.player.ail.sleep > 0 ? null : bumpTarget(state, dir);
  return m !== null && braced(state, m);
}

/**
 * 調べた結果（GD 6.2・6.3・16 章）。ランクは個体値の合計から。name は色違いなら印つき。スキルは名前・説明・残りのクールタイム。
 * @param {Monster} m
 * @returns {{ name: string, level: number, rank: string, shiny: boolean, skills: { name: string, desc: string, cd: number }[] }}
 */
export function examine(m) {
  const skills = m.skills.map((s) => { const k = slotSkill(s); return { name: k.name, desc: skillDesc(k), cd: s.cd }; });
  return { name: monsterName(m), level: m.level, rank: rankOf(m.ivs), shiny: m.shiny, skills };
}

/**
 * from から見て to が縦・横・斜めにまっすぐ並んでいれば、その方向。並んでいなければ null。
 * @param {Point} from
 * @param {import("./body.js").Body} to
 * @returns {Dir | null}
 */
export function directionToward(from, to) {
  return directionsToward(from, to)[0] ?? null;
}

/**
 * from から見て、to の体のどこかのマスがまっすぐ並ぶ方向の全部（近いマスが先。大物は複数ありうる）。
 * @param {Point} from
 * @param {import("./body.js").Body} to
 * @returns {Dir[]}
 */
export function directionsToward(from, to) {
  /** @type {Dir[]} */
  const out = [];
  for (const c of [contact(from, to).to, ...cellsOf(to)]) {
    const dx = c.x - from.x;
    const dy = c.y - from.y;
    if ((dx === 0 && dy === 0) || (dx !== 0 && dy !== 0 && Math.abs(dx) !== Math.abs(dy))) continue;
    const dir = DIRECTIONS.find((d) => { const v = delta(d); return v.x === Math.sign(dx) && v.y === Math.sign(dy); });
    if (dir && !out.includes(dir)) out.push(dir);
  }
  return out;
}
