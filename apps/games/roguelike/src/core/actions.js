// 攻撃と、敵を倒したときの処理（経験値・仲間判定・クリア）。draft（reduce 内で複製した state）を直接書き換える。
import { speciesById } from "../data/monsters.js";
import { MESSAGES } from "../data/messages.js";
import { rollAttack } from "./combat.js";
import { monsterName, monsterStats } from "./monster.js";
import { playerStats } from "./stats.js";
import { pushLog } from "./log.js";
import { allyGainExp, gainExp } from "./progress.js";
import { rollRecruit } from "./allies.js";

/** @typedef {import("./reduce.js").GameState} GameState */
/** @typedef {import("./reduce.js").Player} Player */
/** @typedef {import("./monster.js").Monster} Monster */
/** @typedef {import("./monster.js").Ally} Ally */
/** @typedef {import("@kit/rng").Rng} Rng */

/**
 * プレイヤーが monsters[index] を攻撃する。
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
  hurtEnemy(draft, rng, target, damage);
}

/**
 * 仲間 ally が monsters[index] を攻撃する。
 * @param {GameState} draft
 * @param {Rng} rng
 * @param {Ally} ally
 * @param {number} index
 */
export function allyAttack(draft, rng, ally, index) {
  const target = draft.monsters[index];
  const { hit, damage } = rollAttack(rng, monsterStats(ally).atk, monsterStats(target).def);
  if (!hit) { pushLog(draft, MESSAGES.allyMiss(monsterName(ally), monsterName(target))); return; }
  pushLog(draft, MESSAGES.allyHit(monsterName(ally), monsterName(target), damage));
  hurtEnemy(draft, rng, target, damage);
}

/**
 * 敵 m が target（プレイヤーか仲間）を攻撃する。プレイヤーの HP が 0 ならゲームオーバー、仲間なら離脱。
 * @param {GameState} draft
 * @param {Rng} rng
 * @param {Monster} m
 * @param {Player | Ally} target
 */
export function enemyAttack(draft, rng, m, target) {
  const name = monsterName(m);
  const isPlayer = target === draft.player;
  const def = isPlayer ? playerStats(draft.player.level).def : monsterStats(/** @type {Ally} */ (target)).def;
  const { hit, damage } = rollAttack(rng, monsterStats(m).atk, def);
  if (isPlayer) {
    if (!hit) { pushLog(draft, MESSAGES.enemyMiss(name)); return; }
    pushLog(draft, MESSAGES.enemyHit(name, damage));
    draft.player.hp = Math.max(0, draft.player.hp - damage);
    if (draft.player.hp > 0) return;
    draft.status = "dead";
    pushLog(draft, MESSAGES.playerDown);
    return;
  }
  const ally = /** @type {Ally} */ (target);
  const allyName = monsterName(ally);
  if (!hit) { pushLog(draft, MESSAGES.enemyMissAlly(name, allyName)); return; }
  pushLog(draft, MESSAGES.enemyHitAlly(name, allyName, damage));
  ally.hp = Math.max(0, ally.hp - damage);
  if (ally.hp > 0) return;
  draft.allies.splice(draft.allies.indexOf(ally), 1);
  pushLog(draft, MESSAGES.allyDown(allyName));
}

/**
 * 敵に damage を与え、0 になったら倒す: 取り除き、倒した数を増やす。ボスならクリア。
 * それ以外はプレイヤーと仲間全員が 種族の経験値 × Lv を得て、仲間判定をする。
 * @param {GameState} draft
 * @param {Rng} rng
 * @param {Monster} target
 * @param {number} damage
 */
function hurtEnemy(draft, rng, target, damage) {
  target.hp = Math.max(0, target.hp - damage);
  if (target.hp > 0) return;
  const name = monsterName(target);
  draft.monsters.splice(draft.monsters.indexOf(target), 1);
  draft.kills += 1;
  pushLog(draft, MESSAGES.defeat(name));
  const species = speciesById(target.species);
  if (species.boss) {
    draft.status = "cleared";
    pushLog(draft, MESSAGES.cleared(name));
    return;
  }
  const exp = species.exp * target.level;
  gainExp(draft, exp);
  for (const ally of draft.allies) allyGainExp(draft, ally, exp);
  rollRecruit(draft, rng, target);
}
