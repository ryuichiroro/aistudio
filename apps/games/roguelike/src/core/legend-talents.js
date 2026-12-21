import { COMBAT } from "../data/rules.js";
import { LEGEND } from "../data/talents.js";
import { canReach } from "./body.js";
import { addBuff } from "./buffs.js";
import { allyPower } from "./effective.js";
import { talentAmount } from "./talents.js";

/** @typedef {import("./reduce.js").GameState} GameState */
/** @typedef {import("./monster.js").Ally} Ally */
/** @typedef {import("@kit/grid").Point} Point */

/** 特性で援護できる状態か。 @param {Ally | undefined} ally */
function ready(ally) {
  return !!ally && ally.hp > 0 && !ally.ail.sleep && !ally.ail.enchant;
}

/** @param {GameState} state @param {Ally} from @param {Ally | undefined} to @returns {to is Ally} */
function reachesAlly(state, from, to) {
  return !!to && to.hp > 0 && canReach(state.map, from, to);
}

/** 速さによる2回行動を判定する時だけ足す値。 @param {GameState} state @param {Ally} ally */
export function sunSpeedBonus(state, ally) {
  const speed = talentAmount(ally, "sunRush");
  const tail = state.allies.length - 1;
  return speed && (state.turn + 1) % LEGEND.sunInterval === 0 && state.allies[tail] === ally
    && ready(ally) && reachesAlly(state, ally, state.allies[tail - 1]) ? speed : 0;
}

/** 先頭の柱が構えるマスを、駒が動く前に覚える。 @param {GameState} state */
export function markMarbleGuard(state) {
  const front = state.allies[0];
  if (front && talentAmount(front, "marbleStand")) front.marbleAt = { x: front.x, y: front.y, turn: state.turn };
}

/** 前後両方の仲間がそろった、星座の石の援護。 @param {GameState} state @param {number} index */
function starAura(state, index) {
  const middle = state.allies[index];
  if (!middle || !ready(middle)) return 0;
  const amount = talentAmount(middle, "starLink");
  return amount && reachesAlly(state, middle, state.allies[index - 1]) && reachesAlly(state, middle, state.allies[index + 1]) ? amount : 0;
}

/** 攻撃を後押しする隊列特性の量。 @param {GameState} state @param {number} index */
export function legendCheer(state, index) {
  const front = state.allies[0];
  const laurel = index === 1 && ready(front) && reachesAlly(state, front, state.allies[index]) ? talentAmount(front, "laurelLead") : 0;
  return Math.max(laurel, starAura(state, index - 1), starAura(state, index + 1));
}

/** 墓を守っている隊列先頭の番犬。 @param {GameState} state @param {Point} grave */
function watchesGrave(state, grave) {
  const front = state.allies[0];
  return ready(front) && talentAmount(front, "graveWatch") > 0 && canReach(state.map, front, grave);
}

/** 墓の見張りと、傷を負った最後尾の誓いによるダメージ増加量。 @param {GameState} state @param {number} index */
export function legendAttack(state, index) {
  const ally = state.allies[index];
  if (index === 0 && talentAmount(ally, "graveWatch") && state.graves?.some((grave) => watchesGrave(state, grave))) return LEGEND.graveDamage;
  if (index !== LEGEND.dawnParty - 1 || state.allies.length !== LEGEND.dawnParty) return 0;
  const dawn = talentAmount(ally, "dawnOath");
  if (!dawn || ally.hp <= 0 || ally.hp > allyPower(ally).hp * LEGEND.dawnBelow) return 0;
  const [front, middle] = state.allies;
  return reachesAlly(state, ally, middle) && reachesAlly(state, middle, front) ? dawn : 0;
}

/** 新しい隊列特性による追加軽減。複数届いた場合は最も大きいものを使う。 @param {GameState} state @param {number} index */
export function legendGuard(state, index) {
  const ally = state.allies[index];
  const after = state.allies[index + 1];
  const wave = ready(after) && reachesAlly(state, after, ally) ? talentAmount(after, "waveVeil") : 0;
  const at = ally.marbleAt;
  const marble = index === 0 && ready(ally) && at?.turn === state.turn && ally.x === at.x && ally.y === at.y
    ? talentAmount(ally, "marbleStand") : 0;
  return Math.max(wave, marble, starAura(state, index - 1), starAura(state, index + 1));
}

/** 隊列の最後尾から星明かりで狙いを助ける。 @param {GameState} state @param {object} unit @param {number} [base] */
export function legendHitRate(state, unit, base = COMBAT.hitRate) {
  if (!LEGEND.nightThemes.includes(state.theme)) return base;
  const tail = state.allies.length - 1;
  const owl = state.allies[tail];
  const before = state.allies[tail - 1];
  if (!ready(owl) || (unit !== owl && unit !== before)) return base;
  const hit = talentAmount(owl, "nightGuide");
  return hit && reachesAlly(state, owl, before) ? Math.min(1, base + hit) : base;
}

/** 番犬が守る墓から呼び戻すときの HP 割合。 @param {GameState} state @param {number} id @param {number} rate */
export function graveRevivalRate(state, id, rate) {
  const grave = state.graves?.find((entry) => entry.id === id);
  return grave && watchesGrave(state, grave) ? Math.min(1, rate + LEGEND.graveHp) : rate;
}

/** ターンの通常経過のあと、直前の仲間だけを助ける。 @param {GameState} state */
export function tickLegendTalents(state) {
  const oliveTurn = state.turn % LEGEND.oliveInterval === 0;
  const lyreTurn = state.turn % LEGEND.lyreInterval === 0;
  if (!oliveTurn && !lyreTurn) return;
  for (const [index, ally] of state.allies.entries()) {
    const before = state.allies[index - 1];
    if (!ready(ally) || !reachesAlly(state, ally, before)) continue;
    const heal = oliveTurn ? talentAmount(ally, "oliveGift") : 0;
    if (heal) {
      const maxHp = allyPower(before).hp;
      if (before.hp >= maxHp) continue;
      before.hp = Math.min(maxHp, before.hp + heal);
      addBuff(before, { atk: 1, def: 1 + LEGEND.oliveDef, turns: LEGEND.oliveTurns });
    }
    const cut = lyreTurn ? talentAmount(ally, "lyreBeat") : 0;
    if (!cut) continue;
    const slot = before.skills.reduce((best, skill) => !best || skill.cd > best.cd ? skill : best,
      /** @type {import("./skills.js").SkillSlot | null} */ (null));
    if (slot && slot.cd > LEGEND.lyreMin) slot.cd = Math.max(LEGEND.lyreMin, slot.cd - cut);
  }
}
