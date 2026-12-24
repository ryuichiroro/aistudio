// 自動プレイの引数の hero=<主人公の id>（GD 249 章）。simulate.js と balance.js で共通。
import { HERO_ARTS } from "../src/data/hero-look.js";

/**
 * @param {readonly string[]} argv
 * @returns {{ hero: import("../src/data/hero-look.js").HeroId | undefined, args: string[] }} args は hero= を除いた残り
 */
export function takeHero(argv) {
  const id = argv.find((a) => a.startsWith("hero="))?.slice("hero=".length);
  const hero = HERO_ARTS.find((h) => h.id === id)?.id;
  if (id !== undefined && !hero) throw new Error(`hero は ${HERO_ARTS.map((h) => h.id).join("・")} のどれか: ${id}`);
  return { hero, args: argv.filter((a) => !a.startsWith("hero=")) };
}
