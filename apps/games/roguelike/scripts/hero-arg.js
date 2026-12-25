// 自動プレイの引数の hero=<主人公の id>・art=<大技の id>（GD 249 章）・skill=<技の id>。simulate.js と balance.js で共通。
import { HERO_ARTS } from "../src/data/hero-look.js";
import { HERO_KITS } from "../src/data/heroes.js";
import { HERO_SKILLS } from "../src/data/skills.js";

/**
 * @param {readonly string[]} argv
 * @returns {{ hero: import("../src/data/hero-look.js").HeroId | undefined, art: string | undefined, skill: string | undefined, args: string[] }} art は必ず覚える大技（省けばシードで半々）。skill はレベルアップの候補に出たら必ず覚える技（hero= がなくてもよい）。args はどれも除いた残り
 */
export function takeHero(argv) {
  const take = (/** @type {string} */ key) => argv.find((a) => a.startsWith(key))?.slice(key.length);
  const id = take("hero=");
  const art = take("art=");
  const skill = take("skill=");
  const hero = HERO_ARTS.find((h) => h.id === id)?.id;
  if (id !== undefined && !hero) throw new Error(`hero は ${HERO_ARTS.map((h) => h.id).join("・")} のどれか: ${id}`);
  if (art !== undefined) {
    if (!hero) throw new Error(`art= は hero= と一緒に書く: ${art}`);
    const arts = HERO_KITS[hero].arts.map((a) => a.skill.id);
    if (!arts.includes(art)) throw new Error(`hero=${hero} の art は ${arts.join("・")} のどれか: ${art}`);
  }
  if (skill !== undefined && !HERO_SKILLS.learn.some((c) => c.id === skill)) throw new Error(`skill は ${HERO_SKILLS.learn.map((c) => c.id).join("・")} のどれか: ${skill}`);
  return { hero, art, skill, args: argv.filter((a) => !["hero=", "art=", "skill="].some((key) => a.startsWith(key))) };
}
