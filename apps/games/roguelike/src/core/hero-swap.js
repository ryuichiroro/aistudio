// 主人公と仲間の入れ替わり（GD 249.3）: 歩いての入れ替わりと、位置を替える専用技（kind が swap）。風の交代はここだけで働かせる。値は data/heroes.js の trait.swap。
import { heroKit, HERO_KIT_TEXT } from "../data/heroes.js";
import { allyPower } from "./effective.js";
import { pushEvent, pushLog } from "./log.js";
import { enterCell } from "./step-in.js";
import { foesInSight } from "./tactics.js";
import { unitName } from "./unit-name.js";

/** @typedef {import("./reduce.js").GameState} GameState */
/** @typedef {import("./monster.js").Ally} Ally */
/** @typedef {import("@kit/grid").Point} Point */

/**
 * 主人公が仲間のマスへ入り、仲間は主人公のいたマスへ移る。特性「風の交代」があり、敵が見えていて待ちが明けていれば、その仲間に働く。
 * @param {GameState} draft
 * @param {Ally} ally
 * @param {{ pickup?: boolean, wind?: boolean }} [options] pickup は足元のアイテムを拾うか（move と同じ）、wind は特性が働かなくても風の演出を出すか（専用技）
 */
export function swapPlaces(draft, ally, { pickup, wind = false } = {}) {
  const trait = heroKit(draft.hero)?.trait;
  const swap = trait?.swap;
  const from = { x: draft.player.x, y: draft.player.y };
  const to = { x: ally.x, y: ally.y };
  const works = swap !== undefined && foesInSight(draft).length > 0 && (ally.galeTurn === undefined || draft.turn - ally.galeTurn >= swap.every);
  ally.x = from.x;
  ally.y = from.y;
  enterCell(draft, to, pickup);
  if (!trait || !swap) return;
  pushEvent(draft, { kind: "swap", from, to, unit: ally.id, wind: works || wind });
  if (!works) return;
  const max = allyPower(ally).hp;
  const amount = Math.max(0, Math.min(max - ally.hp, Math.max(1, Math.floor(max * swap.heal))));
  ally.hp += amount;
  ally.galeUp = swap.power;
  ally.galeTurn = draft.turn;
  if (amount > 0) pushEvent(draft, { kind: "heal", unit: ally.id, amount });
  pushLog(draft, HERO_KIT_TEXT.swapped(trait.name, unitName(draft, ally), amount, swap.power));
}

/**
 * 位置を替える専用技の効果: 仲間がいればその仲間と入れ替わり、いなければ自分が to へ移る。
 * @param {GameState} draft
 * @param {Ally | undefined} ally
 * @param {Point | null} to 仲間がいないときに着くマス
 * @param {boolean} [pickup]
 */
export function swapSkill(draft, ally, to, pickup) {
  if (ally) {
    ally.goal = null; // 遠くへ移るので、前の行き先は忘れる
    swapPlaces(draft, ally, { pickup, wind: true });
  } else if (to) {
    pushEvent(draft, { kind: "swap", from: { x: draft.player.x, y: draft.player.y }, to, wind: true });
    enterCell(draft, to, pickup);
  }
}

/** 風の交代と、癒やしの高ぶり（主人公の回復の技を受けた仲間。GD 265 章）で付いた、次の攻撃のダメージの倍率（なければ 1。両方なら掛け算） @param {object} unit @returns {number} */
export const galeRate = (unit) => (1 + (/** @type {Ally} */ (unit).galeUp ?? 0)) * (1 + (/** @type {Ally} */ (unit).spurUp ?? 0));

/** 攻撃を 1 回終えた（外れても）ので、風の交代と高ぶりの上乗せを使い切る @param {object} unit */
export function spendGale(unit) {
  delete /** @type {Ally} */ (unit).galeUp;
  delete /** @type {Ally} */ (unit).spurUp;
}
