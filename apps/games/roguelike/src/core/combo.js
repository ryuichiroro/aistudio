// 状態異常の決め技（GD 133 章）: 眠った敵への最初の一撃と、相手の状態異常で強くなるスキル。味方の攻撃だけに効く。
import { COMBO } from "../data/rules.js";
import { TRICK_TEXT } from "../data/skills3.js";
import { hasAnyAil } from "./skills.js";
import { unitName } from "./unit-name.js";
import { pushLog } from "./log.js";
import { aimable } from "./midboss-guard.js";

/**
 * 仲間が攻撃してよい敵か: 狙えて、反撃の構えをとっておらず（GD 164 章）、攻撃で覚める眠り（ail.sleep）に入っていない。眠りの隙は主人公に残す（GD 134 章）。
 * @param {import("./monster.js").Monster} m
 * @returns {boolean}
 */
export function allyMayHit(m) {
  return aimable(m) && !(m.ail.sleep > 0) && !m.stance;
}

/**
 * 主人公か仲間が敵 m に当てたときの、ダメージの倍率（ログも出す。重なれば掛け算）。ダメージを与える前に呼ぶ（与えると眠りが覚めるので、眠りは最初の一撃だけ）。
 * 数えるのは攻撃で覚める眠り（ail.sleep）だけ。最初から眠っている敵や、ひるみの「動けない」（m.sleep）は含まない。
 * @param {import("./reduce.js").GameState} draft
 * @param {import("./monster.js").Monster} m
 * @param {Readonly<import("../data/skills.js").Skill>} [skill] 通常の攻撃なら省く
 * @returns {number}
 */
export function comboRate(draft, m, skill) {
  let rate = 1;
  if (m.ail.sleep > 0) {
    rate *= COMBO.rate;
    pushLog(draft, TRICK_TEXT.sleepStrike(unitName(draft, m)));
  }
  if (skill && hasAnyAil(m, skill.prey)) {
    rate *= COMBO.rate;
    pushLog(draft, TRICK_TEXT.preyStrike(unitName(draft, m), skill.name));
  }
  return rate;
}

/**
 * 主人公か仲間のスキルが敵 m に当たる確率。pinned のスキルは、足止め中か眠っている敵に必ず当たる（ひるみや、最初からの眠りも数える。GD 137 章）。
 * @param {import("./monster.js").Monster} m
 * @param {Readonly<import("../data/skills.js").Skill>} skill
 * @returns {number | undefined} undefined なら基本の命中率
 */
export function skillHitRate(m, skill) {
  return skill.pinned && isPinned(m) ? 1 : skill.hitRate;
}

/** 足止め中か、眠っている・動けない敵か @param {import("./monster.js").Monster} m @returns {boolean} */
const isPinned = (m) => m.ail.bind > 0 || m.ail.sleep > 0 || m.sleep > 0 || m.dormant === true;

/**
 * そのスキルが、今の敵 m にねらい目か（スキルの欄を光らせる。GD 154 章）: prey の状態異常にかかっていれば "prey"（ダメージが COMBO.rate 倍）、
 * pinned のスキルで動けない敵なら "pinned"（必ず当たる）、どちらでもなければ null。どのスキルでも強くなる「眠った敵への一撃」は数えない。
 * @param {import("./monster.js").Monster} m
 * @param {Readonly<import("../data/skills.js").Skill>} skill
 * @returns {"prey" | "pinned" | null}
 */
export function openingFor(m, skill) {
  if (m.disguised || m.under || m.still || m.aloft) return null; // 影（shade）は除かない: 光らないことで本体が分かってしまうため
  if (hasAnyAil(m, skill.prey)) return "prey";
  return skill.pinned && isPinned(m) ? "pinned" : null;
}
