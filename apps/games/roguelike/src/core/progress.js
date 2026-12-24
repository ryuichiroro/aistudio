// 経験値とレベル（GD 5 章）、スコア（GD 11 章）。プレイヤーと仲間は同じ式でレベルが上がる。
import { EXP_SHARE, LEVEL, SCORE } from "../data/rules.js";
import { dungeonById } from "../data/dungeons.js";
import { speciesById } from "../data/monsters.js";
import { MESSAGES } from "../data/messages.js";
import { playerStats, rollLuckUp } from "./stats.js";
import { monsterStats } from "./monster.js";
import { unitName } from "./unit-name.js";
import { masteredStats, withBonus, withPassives } from "./effective.js";
import { pushEvent, pushLog } from "./log.js";
import { allyLearn } from "./skills.js";
import { startChoice } from "./level-choice.js";
import { expRate } from "./gear-effects.js";
import { beatHp } from "./beat.js";
import { offerArt } from "./hero-arts.js";
/** @typedef {import("@kit/rng").Rng} Rng */

/** @typedef {import("./reduce.js").GameState} GameState */
/** @typedef {import("./monster.js").Ally} Ally */

/**
 * Lv level から次の Lv に上がるのに必要な累計経験値: floor(LEVEL.expFactor × L²)。
 * @param {number} level
 * @returns {number}
 */
export function expForNext(level) {
  return Math.floor(LEVEL.expFactor * level * level);
}

/**
 * 敵 1 体の経験値（分ける前）: floor(種族の経験値 × 敵の Lv × ダンジョンの倍率)。
 * @param {{ species: string, level: number }} foe
 * @param {string} [dungeon] ダンジョンの id（なければ通常）
 * @returns {number}
 */
export function foeExp(foe, dungeon) {
  return Math.floor(speciesById(foe.species).exp * foe.level * dungeonById(dungeon).expRate);
}

/**
 * 1 人が得る経験値 = floor(基本経験値 × 割合)、最低 EXP_SHARE.min。割合は倒した者なら killer、ほかは others（GD 5 章）。
 * @param {number} base 種族の経験値 × 敵 Lv
 * @param {boolean} isKiller
 * @returns {number}
 */
export function expShare(base, isKiller) {
  return Math.max(EXP_SHARE.min, Math.floor(base * (isKiller ? EXP_SHARE.killer : EXP_SHARE.others)));
}

/**
 * 経験値を足し、必要なだけレベルを上げる。増えた最大 HP の分だけ回復する（最大 Lv で止まる）。unit を書き換える。
 * @param {{ level: number, hp: number, exp: number }} unit
 * @param {number} amount
 * @param {(level: number) => number} maxHpAt その Lv での最大 HP
 * @returns {number[]} 上がった先の Lv（上がらなければ空）
 */
export function applyExp(unit, amount, maxHpAt) {
  unit.exp += amount;
  /** @type {number[]} */
  const reached = [];
  while (unit.level < LEVEL.maxLevel && unit.exp >= expForNext(unit.level)) {
    const before = maxHpAt(unit.level);
    unit.level += 1;
    unit.hp += maxHpAt(unit.level) - before;
    reached.push(unit.level);
  }
  return reached;
}

/**
 * プレイヤーが経験値を得る（レベルアップはログに出し、上がるたびに、覚えるスキルかパッシブを選ぶ。GD 47 章）。
 * @param {GameState} draft
 * @param {Rng} rng
 * @param {number} amount
 */
export function gainExp(draft, rng, amount) {
  const gained = Math.floor(amount * expRate(draft.player.equipment));
  const p = draft.player;
  const at = (/** @type {number} */ l) => withPassives(withBonus(playerStats(l, p.luckUp, p.allot), draft.player.equipment), draft.player.passives);
  for (const level of applyExp(draft.player, gained, (l) => beatHp(at(l), p).hp)) {
    const before = at(level - 1);
    p.luckUp = (p.luckUp ?? 0) + rollLuckUp(rng);
    pushLog(draft, MESSAGES.levelUp(level));
    offerArt(draft, level);
    startChoice(draft, rng, level);
    pushEvent(draft, { kind: "levelUp", unit: "player", level, before, after: at(level), learned: null });
  }
}

/**
 * 仲間が経験値を得る（レベルアップはログに出し、上がるたびにスキルの習得判定。GD 16 章）。
 * @param {GameState} draft
 * @param {Rng} rng
 * @param {Ally} ally
 * @param {number} amount
 */
export function allyGainExp(draft, rng, ally, amount) {
  const gained = Math.floor(amount * expRate(ally.equipment));
  for (const level of applyExp(ally, gained, (l) => beatHp(monsterStats({ ...ally, level: l }), ally).hp)) {
    const name = unitName(draft, ally);
    const at = (/** @type {number} */ l) => masteredStats(withBonus(monsterStats({ ...ally, level: l }), ally.equipment), ally);
    const before = at(level - 1);
    ally.luckUp = (ally.luckUp ?? 0) + rollLuckUp(rng);
    const after = at(level);
    pushLog(draft, MESSAGES.allyLevelUp(name, level, MESSAGES.statGains(before, after)));
    const learned = allyLearn(draft, rng, ally, level, name);
    pushEvent(draft, { kind: "levelUp", unit: ally.id, level, before, after, learned });
  }
}

/**
 * スコア = 到達階 × 100 + 倒した数 × 5 + 仲間にした数 × 20 + クリアなら 500。
 * @param {Pick<GameState, "floor" | "kills" | "recruits" | "status">} state
 * @returns {number}
 */
export function scoreOf(state) {
  return state.floor * SCORE.perFloor + state.kills * SCORE.perKill + state.recruits * SCORE.perRecruit
    + (state.status === "cleared" ? SCORE.clearBonus : 0);
}
