// 毒と炎上のダメージ（GD 118・121・122・262 章）: ターンの終わりに減らし、HP が尽きたら倒す。draft を書き換える。毒にするのは skill-strike.js・hero-skills.js・item-effects.js・gear-effects.js。
import { speciesById } from "../data/monsters.js";
import { BURN, BURN_TEXT } from "../data/burn.js";
import { POISON_TEXT } from "../data/effects.js";
import { SKILL_RULES } from "../data/skills.js";
import { damageEnemy, hurtParty } from "./actions.js";
import { centerOf } from "./body.js";
import { unitPower } from "./effective.js";
import { heroName } from "./hero-name.js";
import { pushEvent, pushLog } from "./log.js";
import { aimable } from "./midboss-guard.js";
import { isStrongFoe } from "./monster.js";
import { unitName } from "./unit-name.js";
import { burnStage, venomsOf } from "./skills.js";
import { canSee, sightLimit } from "./vision.js";

/** @typedef {import("./reduce.js").GameState} GameState */
/** @typedef {import("./reduce.js").Player} Player */
/** @typedef {import("./monster.js").Monster} Monster */
/** @typedef {import("./monster.js").Ally} Ally */

/** 減る割合の分け方（毒と炎上で共通）: party 主人公と仲間・boss 大ボス・strong 中ボスとぬし専用モンスター・foe ふつうの敵とぬし @param {GameState} state @param {Player | Ally | Monster} unit @returns {"party" | "boss" | "strong" | "foe"} */
function lossClass(state, unit) {
  const enemy = state.monsters.find((m) => m === unit);
  if (!enemy) return "party";
  return speciesById(enemy.species).boss ? "boss" : isStrongFoe(enemy) ? "strong" : "foe";
}

/**
 * 毒の 1 ターンのダメージ（残りの HP を考える前の量。最大 HP の割合。重なった 2 つ目からは extra 倍ずつ足す。GD 163 章）。毒でなければ 0。
 * @param {GameState} state
 * @param {Player | Ally | Monster} unit
 * @returns {number}
 */
export function poisonLoss(state, unit) {
  const rule = SKILL_RULES.poison;
  const one = Math.max(rule.min, Math.round(unitPower(state, unit).hp * rule[lossClass(state, unit)]));
  const count = venomsOf(unit.ail).length;
  return count === 0 ? 0 : Math.round(one * (1 + (count - 1) * rule.extra));
}

/**
 * 炎上の 1 ターンのダメージ（残りの HP を考える前の量。段階ごとの、最大 HP の割合）。燃えていなければ 0。
 * @param {GameState} state
 * @param {Player | Ally | Monster} unit
 * @returns {number}
 */
export function burnLoss(state, unit) {
  const stage = burnStage(unit);
  return stage === 0 ? 0 : Math.max(BURN.min, Math.round(unitPower(state, unit).hp * BURN.loss[lossClass(state, unit)][stage - 1]));
}

/**
 * 毒の者全員の HP を 1 ターン分減らし、残りターンを 1 減らす（決まりは tickLoss）。
 * @param {GameState} draft
 * @param {import("@kit/rng").Rng} rng
 */
export function tickPoison(draft, rng) {
  tickLoss(draft, rng, "poison", poisonLoss, POISON_TEXT.log, (unit) => {
    const venoms = venomsOf(unit.ail);
    unit.ail.poison -= 1;
    const left = venoms.map((v) => ({ ...v, turns: v.turns - 1 })).filter((v) => v.turns > 0);
    if (left.length > 0) unit.ail.venoms = left;
    else delete unit.ail.venoms;
    const turns = unit.ail.poison;
    return { part: (name, loss, dies) => POISON_TEXT.part(name, loss, dies ? null : turns, venoms.length) };
  });
}

/**
 * 炎上の者全員の HP を 1 ターン分減らし、残りターンを 1 減らす（決まりは tickLoss。切れたら段階ごと消える。GD 262 章）。毒のあとに呼ぶ。
 * @param {GameState} draft
 * @param {import("@kit/rng").Rng} rng
 */
export function tickBurn(draft, rng) {
  tickLoss(draft, rng, "burn", burnLoss, BURN_TEXT.log, (unit) => {
    const stage = burnStage(unit);
    const turns = (unit.ail.burn ?? 0) - 1;
    if (turns > 0) unit.ail.burn = turns;
    else {
      delete unit.ail.burn;
      delete unit.ail.burnStage;
    }
    return { stage, part: (name, loss, dies) => BURN_TEXT.part(name, loss, stage, dies ? null : turns) };
  });
}

/**
 * 毒か炎上の 1 ターン分。見えている者の分は出来事とログ（1 ターンに 1 行）に残す。眠りは覚まさない。
 * HP が尽きる者は、敵 → 主人公 → 仲間の順に、ふつうの攻撃と同じ処理で倒す（経験値・仲間判定・復活・大ボスの関門も同じ。敵は主人公が倒したことになる）。
 * 攻撃の効かない間（関門で止まっている・舞い上がっている・土の中）の敵は HP 1 で止まる。
 * @param {GameState} draft
 * @param {import("@kit/rng").Rng} rng
 * @param {"poison" | "burn"} how
 * @param {(state: GameState, unit: Player | Ally | Monster) => number} lossOf
 * @param {(parts: readonly string[]) => string} log
 * @param {(unit: Player | Ally | Monster) => { stage?: number, part: (name: string, loss: number, dies: boolean) => string }} pass 残りターンを 1 減らし、炎上の段階と、ログの 1 人分の文を返す
 */
function tickLoss(draft, rng, how, lossOf, log, pass) {
  /** @type {string[]} */
  const lines = [];
  /** @type {{ unit: Player | Ally | Monster, loss: number, ended: boolean }[]} ended は、このターンで炎上が切れたか。 HP が尽きる者 */
  const dying = [];
  for (const unit of [...draft.monsters, draft.player, ...draft.allies]) {
    if (!((unit.ail[how] ?? 0) > 0)) continue;
    const foe = draft.monsters.find((m) => m === unit);
    const held = foe !== undefined && Boolean(foe.locked || foe.aloft || foe.under);
    const loss = Math.min(held ? unit.hp - 1 : unit.hp, lossOf(draft, unit));
    const { stage, part } = pass(unit);
    if (loss <= 0) continue;
    const dies = loss >= unit.hp;
    if (dies) {
      dying.push({ unit, loss, ended: how === "burn" && !unit.ail.burn });
      if (foe && how === "burn") Object.assign(foe.ail, { burn: Math.max(1, foe.ail.burn ?? 0), burnStage: stage }); // 炎上も同じく、燃え広がりに伝える（GD 262 章）
      if (foe && how === "poison") foe.ail.poison = Math.max(1, foe.ail.poison); // 毒で倒れたことを毒の連鎖に伝える（GD 165 章）
    } else unit.hp -= loss;
    if (foe && !(aimable(foe) && canSee(draft.map, draft.player, foe, sightLimit(draft)))) continue;
    pushEvent(draft, { kind: "venom", at: centerOf(unit), unit: "species" in unit ? unit.id : "player", amount: loss, ...(stage ? { burn: stage } : {}) });
    lines.push(part("species" in unit ? unitName(draft, unit) : heroName(draft), loss, dies));
  }
  if (lines.length > 0) pushLog(draft, log(lines));
  for (const { unit, loss, ended } of dying) {
    if (draft.status !== "playing") return;
    const foe = draft.monsters.find((m) => m === unit);
    if (foe) {
      damageEnemy(draft, rng, foe, loss, draft.player);
      if (ended && draft.monsters.includes(foe)) { delete foe.ail.burn; delete foe.ail.burnStage; } // 関門などで倒れなければ、切れた炎上は残さない
    }
    else if (unit === draft.player || draft.allies.includes(/** @type {Ally} */ (unit))) hurtParty(draft, /** @type {Player | Ally} */ (unit), loss, { how });
  }
}
