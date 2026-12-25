// 自動プレイの引数の hero=<主人公の id> と art=<大技の id>（GD 249 章）。simulate.js と balance.js で共通。
import { HERO_ARTS } from "../src/data/hero-look.js";
import { HERO_KITS } from "../src/data/heroes.js";

/**
 * @param {readonly string[]} argv
 * @returns {{ hero: import("../src/data/hero-look.js").HeroId | undefined, art: string | undefined, args: string[] }} art は必ず覚える大技（省けばシードで半々）。args は hero= と art= を除いた残り
 */
export function takeHero(argv) {
  const take = (/** @type {string} */ key) => argv.find((a) => a.startsWith(key))?.slice(key.length);
  const id = take("hero=");
  const art = take("art=");
  const hero = HERO_ARTS.find((h) => h.id === id)?.id;
  if (id !== undefined && !hero) throw new Error(`hero は ${HERO_ARTS.map((h) => h.id).join("・")} のどれか: ${id}`);
  if (art !== undefined) {
    if (!hero) throw new Error(`art= は hero= と一緒に書く: ${art}`);
    const arts = HERO_KITS[hero].arts.map((a) => a.skill.id);
    if (!arts.includes(art)) throw new Error(`hero=${hero} の art は ${arts.join("・")} のどれか: ${art}`);
  }
  return { hero, art, args: argv.filter((a) => !a.startsWith("hero=") && !a.startsWith("art=")) };
}
