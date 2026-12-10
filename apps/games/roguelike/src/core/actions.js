// 盤面上の共通操作: 占有の判定、攻撃、ログ。draft（reduce 内で複製した state）を直接書き換える。
import { speciesById } from "../data/monsters.js";
import { LOG_LIMIT } from "../data/rules.js";
import { MESSAGES, SHINY_MARK } from "../data/messages.js";
import { rollAttack } from "./combat.js";
import { monsterStats } from "./monster.js";
import { playerStats } from "./stats.js";

/** @typedef {import("./reduce.js").GameState} GameState */
/** @typedef {import("./monster.js").Monster} Monster */
/** @typedef {import("@kit/rng").Rng} Rng */
/** @typedef {import("@kit/grid").Point} Point */

/**
 * ログに 1 行足す（古い行は LOG_LIMIT を超えた分だけ捨てる）。
 * @param {GameState} draft
 * @param {string} text
 */
export function pushLog(draft, text) {
  draft.log.push(text);
  if (draft.log.length > LOG_LIMIT) draft.log.splice(0, draft.log.length - LOG_LIMIT);
}

/**
 * 表示名（色違いは印つき）。
 * @param {Monster} m
 * @returns {string}
 */
export function monsterName(m) {
  return speciesById(m.species).name + (m.shiny ? SHINY_MARK : "");
}

/**
 * p にいるモンスターの添字。いなければ −1。
 * @param {GameState} state
 * @param {Point} p
 * @returns {number}
 */
export function monsterIndexAt(state, p) {
  return state.monsters.findIndex((m) => m.x === p.x && m.y === p.y);
}

/**
 * p にプレイヤーかモンスターがいるか。
 * @param {GameState} state
 * @param {Point} p
 * @returns {boolean}
 */
export function isOccupied(state, p) {
  return (state.player.x === p.x && state.player.y === p.y) || monsterIndexAt(state, p) >= 0;
}

/**
 * プレイヤーが monsters[index] を攻撃する。倒したら取り除き、倒した数を増やす。
 * @param {GameState} draft
 * @param {Rng} rng
 * @param {number} index
 */
export function playerAttack(draft, rng, index) {
  const target = draft.monsters[index];
  const name = monsterName(target);
  const { hit, damage } = rollAttack(rng, playerStats(draft.player.level).atk, monsterStats(target).def);
  if (!hit) { pushLog(draft, MESSAGES.playerMiss(name)); return; }
  pushLog(draft, MESSAGES.playerHit(name, damage));
  target.hp = Math.max(0, target.hp - damage);
  if (target.hp > 0) return;
  draft.monsters.splice(index, 1);
  draft.kills += 1;
  pushLog(draft, MESSAGES.defeat(name));
}

/**
 * モンスターがプレイヤーを攻撃する。HP が 0 になったらゲームオーバー。
 * @param {GameState} draft
 * @param {Rng} rng
 * @param {Monster} m
 */
export function monsterAttack(draft, rng, m) {
  const name = monsterName(m);
  const { hit, damage } = rollAttack(rng, monsterStats(m).atk, playerStats(draft.player.level).def);
  if (!hit) { pushLog(draft, MESSAGES.enemyMiss(name)); return; }
  pushLog(draft, MESSAGES.enemyHit(name, damage));
  draft.player.hp = Math.max(0, draft.player.hp - damage);
  if (draft.player.hp > 0) return;
  draft.status = "dead";
  pushLog(draft, MESSAGES.playerDown);
}
