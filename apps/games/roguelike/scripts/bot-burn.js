// 自動プレイの爆炎（GD 262 章）: 隣の敵が炎上 +3 のときか、この一撃で倒せそうなときに使う。
import { attackDir } from "../src/core/command.js";
import { monsterPower, playerPower } from "../src/core/effective.js";
import { heroSkillTargets } from "../src/core/hero-skills.js";
import { burnStage } from "../src/core/skills.js";
import { BURN } from "../src/data/burn.js";
import { COMBAT } from "../src/data/rules.js";
import { skillById } from "../src/data/skills.js";

/** @typedef {import("../src/core/reduce.js").GameState} GameState */

/** いちばん低い乱数でも出る、爆炎のおよそのダメージ（パッシブと装備の倍率は数えない） @param {GameState} s @param {GameState["monsters"][number]} m @param {Readonly<import("../src/data/skills.js").Skill>} skill */
function leastDamage(s, m, skill) {
  const stage = burnStage(m);
  const atk = playerPower(s).atk * (skill.power ?? 1) * (1 + (skill.detonate?.rate ?? 0) * stage);
  return Math.floor((atk * COMBAT.atkScale - monsterPower(m).def) * COMBAT.varianceMin * (1 + (BURN.hurt[stage - 1] ?? 0)));
}

/** @param {GameState} s @returns {import("../src/core/reduce.js").Action | null} 使わないなら null */
export function blastSkill(s) {
  const slot = s.player.skills.findIndex((k) => k.cd === 0 && skillById(k.id).detonate);
  if (slot < 0) return null;
  const skill = skillById(s.player.skills[slot].id);
  for (const m of s.monsters) {
    if (m.shade || m.disguised || m.under || m.locked || m.aloft) continue;
    const dir = burnStage(m) === BURN.max || leastDamage(s, m, skill) >= m.hp ? attackDir(s, m.id) : null;
    if (dir && heroSkillTargets(s, slot, dir)?.length) return { type: "skill", slot, dir };
  }
  return null;
}
