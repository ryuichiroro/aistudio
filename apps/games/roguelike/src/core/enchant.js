// 魅了（GD 83 章）: かかった者は、数ターンのあいだ敵と味方を間違えて攻撃する。draft を書き換える。
import { SKILL_RULES } from "../data/skills.js";
import { MESSAGES } from "../data/messages.js";
import { damageEnemy, hurtParty, playerAttack } from "./actions.js";
import { canReach, contact } from "./body.js";
import { rollAttack } from "./combat.js";
import { unitPower } from "./effective.js";
import { hitChance } from "./gear-effects.js";
import { heroName } from "./hero-name.js";
import { pushEvent, pushLog } from "./log.js";
import { aimable } from "./midboss-guard.js";
import { unitName } from "./unit-name.js";

/** @typedef {import("./reduce.js").GameState} GameState */
/** @typedef {import("./reduce.js").Player} Player */
/** @typedef {import("./monster.js").Monster} Monster */
/** @typedef {import("./monster.js").Ally} Ally */
/** @typedef {import("@kit/rng").Rng} Rng */
/** @typedef {{ nearest: (draft: GameState, from: import("@kit/grid").Point, list: any[]) => any, stepToward: (draft: GameState, unit: any, goal: import("@kit/grid").Point) => boolean }} Moves 近い相手の選び方と歩き方（ai.js のもの） */

/**
 * 魅了された主人公の攻撃: 隣に仲間がいればそちらを打ち、いなければ手が出せない。魅了されていなければ、ふつうに monsters[index] を攻撃する。
 * @param {GameState} draft
 * @param {Rng} rng
 * @param {number} index
 */
export function heroStrike(draft, rng, index) {
  if (!draft.player.ail.enchant) { playerAttack(draft, rng, index); return; }
  const friend = draft.allies.find((a) => canReach(draft.map, draft.player, a));
  if (friend) strikeFriend(draft, rng, draft.player, friend);
  else pushLog(draft, MESSAGES.enchanted(heroName(draft)));
}

/**
 * 魅了された敵の手番: いちばん近い、ほかの敵へ向かって攻撃する。倒せば主人公の手柄になる。見える相手がいなければ立ちつくす。
 * @param {GameState} draft
 * @param {Rng} rng
 * @param {Monster} m
 * @param {Moves} moves
 * @returns {boolean} 魅了されていたか
 */
export function enchantedFoeTurn(draft, rng, m, moves) {
  if (!m.ail.enchant) return false;
  /** @type {Monster | null} */
  const target = moves.nearest(draft, m, draft.monsters.filter((o) => o !== m && aimable(o) && !o.aloft));
  if (!target) return true;
  if (!canReach(draft.map, m, target)) { moves.stepToward(draft, m, target); return true; }
  const { hit, damage } = rollAttack(rng, unitPower(draft, m).atk, unitPower(draft, target).def, hitChance(draft, m));
  pushEvent(draft, { kind: "attack", ...contact(m, target), attacker: m.id, target: target.id, hit, damage });
  pushLog(draft, hit ? MESSAGES.enchantHit(unitName(draft, m), unitName(draft, target), damage) : MESSAGES.allyMiss(unitName(draft, m), unitName(draft, target)));
  if (hit) damageEnemy(draft, rng, target, damage, draft.player);
  return true;
}

/**
 * 魅了された仲間の手番: いちばん近い、主人公かほかの仲間へ向かって攻撃する。
 * @param {GameState} draft
 * @param {Rng} rng
 * @param {Ally} a
 * @param {Moves} moves
 * @returns {boolean} 魅了されていたか
 */
export function enchantedAllyTurn(draft, rng, a, moves) {
  if (!a.ail.enchant) return false;
  /** @type {Player | Ally | null} */
  const target = moves.nearest(draft, a, [draft.player, ...draft.allies.filter((o) => o !== a)]);
  if (!target) return true;
  if (canReach(draft.map, a, target)) strikeFriend(draft, rng, a, target);
  else moves.stepToward(draft, a, target);
  return true;
}

/**
 * 味方どうしの攻撃。威力は SKILL_RULES.enchantRate 倍で、HP 1 で止まる。
 * @param {GameState} draft
 * @param {Rng} rng
 * @param {Player | Ally} from
 * @param {Player | Ally} to
 */
function strikeFriend(draft, rng, from, to) {
  const name = (/** @type {Player | Ally} */ u) => (u === draft.player ? heroName(draft) : unitName(draft, /** @type {Ally} */ (u)));
  const ref = (/** @type {Player | Ally} */ u) => (u === draft.player ? "player" : /** @type {Ally} */ (u).id);
  const roll = rollAttack(rng, unitPower(draft, from).atk, unitPower(draft, to).def, hitChance(draft, from));
  const damage = roll.hit ? Math.min(to.hp - 1, Math.max(1, Math.floor(roll.damage * SKILL_RULES.enchantRate))) : 0;
  pushEvent(draft, { kind: "attack", ...contact(from, to), attacker: ref(from), target: ref(to), hit: roll.hit, damage });
  pushLog(draft, roll.hit ? MESSAGES.enchantHit(name(from), name(to), damage) : MESSAGES.allyMiss(name(from), name(to)));
  if (damage > 0) hurtParty(draft, to, damage);
}
