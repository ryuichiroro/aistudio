// 満腹度と自然回復（GD 8・10 章）。1 ターンの終わりに 1 回呼ぶ。仲間は満腹度を持たず常に回復する。
import { cocoonHeal } from "./boss-talents.js";
import { tickBoost } from "./buffs.js";
import { REGEN, SATIETY } from "../data/rules.js";
import { MESSAGES } from "../data/messages.js";
import { itemById } from "../data/items.js";
import { ROOT_REST_INTERVAL } from "../data/talents.js";
import { canReach } from "./body.js";
import { pushEvent, pushLog } from "./log.js";
import { unitName } from "./unit-name.js";
import { reviveHero } from "./revive.js";
import { formationHeal } from "./formation-talents.js";
import { talentAmount } from "./talents.js";
import { allyPower, partySpecial, passiveAmount, playerPower, specialAmount, unitPower } from "./effective.js";

/** @typedef {import("./reduce.js").GameState} GameState */

/**
 * 1 ターン分の満腹度と HP の変化（プレイヤーと仲間）と、奮い立ちの残りターン。draft.turn は進めたあとの値を使う。
 * - turn が decayInterval の倍数なら満腹度 −1（SATIETY.warnAt で警告）。誰かが腹持ちの帯を着けていれば decayInterval × 量 の倍数
 * - 癒やしの腕輪を着けた者は regenerate を量の回数だけ行う
 * - 満腹度 0: HP −1（0 なら力尽きる）。回復せず、端数も貯めない
 * - それ以外: regenerate で回復
 * - 仲間は満腹度に関係なく regenerate で回復。仲間の特性「繭の加護」もここで働く（GD 183 章）
 * @param {GameState} draft
 * @param {readonly import("./monster.js").Ally[]} [before] ターン開始時の仲間（根ざしの休息の判定用）
 */
export function tickSurvival(draft, before = []) {
  for (const a of draft.allies) regenerateTimes(a, allyPower(a).hp, specialAmount(a.equipment, "regen"));
  cocoonHeal(draft);
  formationHeal(draft);
  rootRestHeal(draft, before);
  if (draft.boost && draft.boost.turns > 0) {
    draft.boost = tickBoost(draft.boost);
    if (!draft.boost) pushLog(draft, MESSAGES.boostEnd);
  }
  const p = draft.player;
  const interval = SATIETY.decayInterval * Math.max(1, partySpecial(draft, "slowHunger"));
  if (draft.turn % interval === 0 && p.satiety > 0) {
    p.satiety -= 1;
    warnHunger(draft);
  }
  if (p.satiety === 0) {
    p.hp = Math.max(0, p.hp - SATIETY.starveDamage);
    if (p.hp === 0 && !reviveHero(draft)) {
      draft.status = "dead";
      pushLog(draft, MESSAGES.starveDown);
    }
    return;
  }
  regenerateTimes(p, playerPower(draft).hp, specialAmount(p.equipment, "regen"), 1 + passiveAmount(p, "regen"));
}

/** 根ざしの休息。自分の近くにいる生存中の味方だけを回復する。 @param {GameState} draft @param {readonly import("./monster.js").Ally[]} before */
function rootRestHeal(draft, before) {
  if (draft.turn % ROOT_REST_INTERVAL !== 0) return;
  for (const ally of draft.allies) {
    const amount = talentAmount(ally, "rootRest");
    if (!amount || ally.hp <= 0 || !before.some((a) => a.id === ally.id && a.x === ally.x && a.y === ally.y)) continue;
    const targets = draft.player.satiety > 0 ? [draft.player, ...draft.allies] : draft.allies;
    for (const near of targets) {
      if (near === ally || near.hp <= 0 || !canReach(draft.map, ally, near)) continue;
      const max = unitPower(draft, near).hp;
      if (near.hp < max) near.hp = Math.min(max, near.hp + amount);
    }
  }
}

/**
 * 満腹度がちょうど警告の値になったら、ログと大きな表示で知らせる（GD 67 章）。10% を切ったときは、食べ物を持っていればそれを、仲間がいればその仲間を食べる話も出す。
 * @param {GameState} draft
 */
function warnHunger(draft) {
  const [low, famished, empty] = SATIETY.warnAt;
  const { satiety } = draft.player;
  if (satiety === low) { pushLog(draft, MESSAGES.hungry); pushEvent(draft, { kind: "hunger", level: "hungry" }); }
  if (satiety === empty) { pushLog(draft, MESSAGES.starving); pushEvent(draft, { kind: "hunger", level: "starving" }); }
  if (satiety !== famished) return;
  const food = draft.inventory.map(itemById).find((item) => item.effect === "food");
  const ally = draft.allies[0] ? unitName(draft, draft.allies[0]) : null;
  pushLog(draft, MESSAGES.famished(food?.name ?? null, ally));
  if (ally) pushLog(draft, MESSAGES.famishedAlly(ally));
  pushEvent(draft, { kind: "hunger", level: "famished" });
}

/**
 * regenerate を times 回（0 なら 1 回）。
 * @param {{ hp: number, regen: number }} unit
 * @param {number} maxHp
 * @param {number} times
 * @param {number} [rate] 1 回の速さの倍率（パッシブの早い治り）
 */
function regenerateTimes(unit, maxHp, times, rate = 1) {
  for (let i = 0; i < Math.max(1, times); i++) regenerate(unit, maxHp, rate);
}

/**
 * 自然回復 1 ターン分: 端数 regen に最大 HP を足し、fullTurns たまるごとに HP +1（最大 HP で止め、満タンなら端数を捨てる）。
 * 最大 HP によらず約 fullTurns ターンで 0 から全回復する。unit を書き換える。
 * @param {{ hp: number, regen: number }} unit
 * @param {number} maxHp
 * @param {number} [rate] 速さの倍率
 */
export function regenerate(unit, maxHp, rate = 1) {
  if (unit.hp >= maxHp) { unit.regen = 0; return; }
  unit.regen += Math.floor(maxHp * rate);
  const gain = Math.floor(unit.regen / REGEN.fullTurns);
  unit.regen -= gain * REGEN.fullTurns;
  unit.hp = Math.min(maxHp, unit.hp + gain);
  if (unit.hp === maxHp) unit.regen = 0;
}
