// 仲間になった大ボスの固有特性の効き目（GD 183 章）。数値は data/talents.js。回避（風読み）だけは gear-effects.js の evadeChance で足す。
import { TALENT_TEXT } from "../data/talents.js";
import { distance } from "./body.js";
import { unitPower } from "./effective.js";
import { formationGuardRate } from "./formation-talents.js";
import { pushEvent, pushLog } from "./log.js";
import { unitName } from "./unit-name.js";
import { talentRate } from "./talents.js";
import { canSee } from "./vision.js";

/** @typedef {import("./reduce.js").GameState} GameState */
/** @typedef {import("./reduce.js").Player} Player */
/** @typedef {import("./monster.js").Ally} Ally */
/** @typedef {import("./monster.js").Monster} Monster */

/**
 * 主人公か仲間が、敵の攻撃とスキルで受けるダメージの倍率。王の甲殻、深海の重圧、隊列特性が重なる。
 * @param {GameState} state
 * @param {object} attacker 敵
 * @param {object} target
 * @returns {number}
 */
export function bossGuardRate(state, attacker, target) {
  const press = Math.max(0, ...state.allies.filter((a) => distance(a, /** @type {Monster} */ (attacker)) <= 1).map((a) => talentRate(a, "pressure")));
  return (1 - talentRate(target, "carapace")) * (1 - press) * formationGuardRate(state, target);
}

/**
 * 灯喰らい: 敵を倒した仲間の HP を最大の割合だけ回復し、全スキルのクールタイムを cut 縮める。draft を書き換える。
 * @param {GameState} draft
 * @param {Player | Ally} killer
 */
export function feastOnKill(draft, killer) {
  const rate = talentRate(killer, "feast");
  if (rate === 0 || killer.hp <= 0) return;
  const ally = /** @type {Ally} */ (killer);
  for (const s of ally.skills) s.cd = Math.max(0, s.cd - talentRate(ally, "feast", "cut"));
  const max = unitPower(draft, ally).hp;
  const amount = Math.min(max - ally.hp, Math.floor(max * rate));
  if (amount <= 0) return;
  ally.hp += amount;
  pushLog(draft, TALENT_TEXT.feast(unitName(draft, ally), amount));
  pushEvent(draft, { kind: "heal", unit: ally.id, amount });
}

/**
 * 繭の加護: 起きている敵が見えている間、自分と隣の味方の HP を 1 ターンに最大の割合だけ回復する（最低 1。自然回復と同じくログは出さない）。
 * 空腹で力尽きかけている主人公（満腹度 0）は回復しない。draft を書き換える。
 * @param {GameState} draft
 */
export function cocoonHeal(draft) {
  for (const a of draft.allies) {
    const rate = talentRate(a, "cocoon");
    if (rate === 0 || !draft.monsters.some((m) => !m.dormant && !m.disguised && !m.still && m.sleep <= 0 && canSee(draft.map, a, m))) continue;
    for (const u of [draft.player, ...draft.allies]) {
      if (u.hp <= 0 || distance(a, u) > 1 || (u === draft.player && draft.player.satiety === 0)) continue;
      const max = unitPower(draft, u).hp;
      u.hp = Math.max(u.hp, Math.min(max, u.hp + Math.max(1, Math.floor(max * rate))));
    }
  }
}
