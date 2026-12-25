// 今の目的（GD 214 章）。state から毎回決めるので、途中セーブには何も足さない。見ていないものの場所は漏らさない。
import { TILE } from "../data/dungeon.js";
import { speciesById } from "../data/monsters.js";
import { stairsSealed } from "./units.js";

/** @typedef {import("./reduce.js").GameState} GameState */
/** @typedef {"findMidboss" | "midboss" | "findStairs" | "stairs" | "findBoss" | "boss"} Objective */

/**
 * 主人公が実際に見た中ボス（metTurn がある。化けている間は見たことにならない）。倒せば state から消える。
 * @param {GameState} state
 * @returns {import("./monster.js").Monster[]}
 */
export function metMidBosses(state) {
  return state.monsters.filter((m) => m.home !== null && m.metTurn !== undefined && !m.disguised);
}

/** 封印されていてもいなくても、階段を見つけたか @param {GameState} state @returns {boolean} */
export function stairsFound(state) {
  const at = state.map.tiles.indexOf(TILE.stairs);
  return at >= 0 && state.seen[at] === 1;
}

/**
 * 地図で赤く塗る、大ボスの部屋（GD 254 章）。地図のアイテムを使ってから、大ボスを倒すまで。部屋は階を作ったときに置いた所で、大ボスが動いても変わらない。
 * @param {GameState} state
 * @returns {import("./dungeon.js").Room | null} なければ null
 */
export function chartedBossRoom(state) {
  return state.charted && state.monsters.some((m) => speciesById(m.species).boss) ? state.bossRoom : null;
}

/**
 * 今の目的。冒険が終わっていれば null。
 * @param {GameState} state
 * @returns {Objective | null}
 */
export function objectiveOf(state) {
  if (state.status !== "playing") return null;
  if (state.bossRoom) return state.bossMet ? "boss" : "findBoss";
  if (stairsSealed(state)) return metMidBosses(state).length > 0 ? "midboss" : "findMidboss";
  return stairsFound(state) ? "stairs" : "findStairs";
}
