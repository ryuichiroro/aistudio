// 自動プレイの大技（GD 249.5）: 選び方はシードで半々にし、受付中に使えるなら使う。回復は減ってから、鼓動と攻撃は敵がいるときだけ。
import { DIRECTIONS } from "@kit/grid";
import { artAim, artNeedsDir, artOf, artWait, chainFoes, encoreLeft } from "../src/core/hero-arts.js";
import { distance } from "../src/core/body.js";
import { allyPower, playerPower } from "../src/core/effective.js";
import { heroSkillTargets } from "../src/core/hero-skills.js";
import { isFrontal } from "../src/core/midboss-guard.js";
import { skillById } from "../src/data/skills.js";

/** @typedef {import("../src/core/reduce.js").GameState} GameState */
/** @typedef {import("../src/core/reduce.js").Action} Action */

/** 選ぶ大技。art を指定すれば必ずそれを、省けばシードの偶数・奇数で選ぶ @param {GameState} s @param {string} [art] @returns {Action} */
export function artPick(s, art) {
  const index = art === undefined ? s.seed % 2 : (s.artChoice?.options.indexOf(art) ?? -1);
  if (index < 0) throw new Error(`選べない大技: ${art}`);
  return { type: "artPick", index };
}

/** 回復の大技を使う目安（誰かの HP がこの割合を下回ったら）と、敵が近いとみなす距離 */
const HURT = 0.75, NEAR = 3;
/** 打ってよい敵か（人が見分けるものは打たない） @param {GameState} s @param {GameState["monsters"][number]} m */
const good = (s, m) => !m.shade && !m.disguised && !m.under && !m.locked && !m.aloft && m.mask !== "smile" && !isFrontal(m, s.player);
/** 誰かの HP が減っているか @param {GameState} s */
const hurt = (s) => s.player.hp < playerPower(s).hp * HURT || s.allies.some((a) => a.hp < allyPower(a).hp * HURT);

/**
 * 入れ替わる専用技を、大技の受付を開くために使う（大技を覚えたあと、次のターンに大技の待ちが明けているときだけ）。連撃は隣に敵がいるとき、息吹は誰かが減っていて敵が近いとき。
 * @param {GameState} s
 * @returns {Action | null}
 */
export function openArt(s) {
  const kind = artOf(s)?.art?.kind;
  const slot = s.player.skills.findIndex((k) => k.cd === 0 && skillById(k.id).kind === "swap");
  if (slot < 0 || encoreLeft(s) > 0 || artWait(s) > 1 || (kind !== "gale" && kind !== "breath")) return null;
  if (!s.monsters.some((m) => good(s, m) && distance(m, s.player) <= (kind === "gale" ? 1 : NEAR)) || (kind === "breath" && !hurt(s))) return null;
  const ally = s.allies.find((a) => a.ail.sleep <= 0 && (heroSkillTargets(s, slot, undefined, a.id) ?? []).length > 0);
  return ally ? { type: "skill", slot, target: ally.id } : null;
}

/** 使う大技（なければ null） @param {GameState} s @returns {Action | null} */
export function artSkill(s) {
  const art = artOf(s);
  if (!art || encoreLeft(s) === 0 || artWait(s) > 0) return null;
  if (artNeedsDir(art)) {
    const dir = DIRECTIONS.find((d) => artAim(s, d)?.foes.some((m) => good(s, m)));
    return dir ? { type: "art", dir } : null;
  }
  switch (art.art?.kind) {
    case "breath":
      return hurt(s) ? { type: "art" } : null;
    case "beat":
      return s.monsters.some((m) => good(s, m) && distance(m, s.player) <= NEAR) ? { type: "art" } : null;
    case "gale": {
      const foe = chainFoes(s).find((m) => good(s, m));
      return foe ? { type: "art", target: foe.id } : null;
    }
    default:
      return artAim(s)?.foes.some((m) => good(s, m)) ? { type: "art" } : null;
  }
}
