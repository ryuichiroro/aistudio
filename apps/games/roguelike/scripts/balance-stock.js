// ストック同行の計測条件。通常の出現表と実際の出発処理を使う。
import { departSlots, stockLevel, withPerks } from "../src/core/achievements.js";
import { classAdvice } from "../src/core/class-advice.js";
import { allyPower } from "../src/core/effective.js";
import { startWithStock } from "../src/core/expeditions.js";
import { speciesForFloor } from "../src/core/monster.js";
import { createGame } from "../src/core/new-game.js";
import { STAT_KEYS } from "../src/data/rules.js";
import { ACHIEVEMENTS } from "../src/data/achievements.js";
import { classById } from "../src/data/classes.js";
import { lineageById } from "../src/data/lineages.js";
import { speciesById } from "../src/data/monsters.js";
import { skillById } from "../src/data/skills.js";

/** 実績による追加弾の解放なしで、通常の出現が 4F・5F から始まる種族。 */
export const LATE_SPECIES = Object.freeze([...new Set([...speciesForFloor(4), ...speciesForFloor(5)])]
  .filter((id) => speciesById(id).floors.min >= 4));

/** @param {number} seed @returns {string} 出現表の順にシード 1 から巡回する。 */
export function stockSpeciesFor(seed) {
  return LATE_SPECIES[(seed - 1) % LATE_SPECIES.length];
}

/**
 * 解放に必要な実績だけを適用し、指定があれば同行枠に 1 体を加える。
 * @param {number} seed
 * @param {import("../src/data/dungeons.js").DungeonId} dungeon
 * @param {string} [species] 同行させる種族の id
 * @param {import("../src/data/hero-look.js").HeroId} [hero] 主人公（省くと、特性・専用技・弱点のない性能）
 * @returns {import("../src/core/reduce.js").GameState}
 */
export function measurementStart(seed, dungeon, species, hero) {
  const state = createGame(seed, { dungeon, hero });
  const done = ACHIEVEMENTS.filter((a) => a.unlocks === dungeon).map((a) => a.id);
  const unlocked = withPerks(state, done);
  if (!species) return unlocked;
  if (!LATE_SPECIES.includes(species)) throw new Error(`同行の対象外: ${species}`);
  const ivs = /** @type {import("../src/core/stats.js").Stats} */ (Object.fromEntries(STAT_KEYS.map((stat) => [stat, 8])));
  const role = classAdvice({ species, ivs, skills: [] }).best;
  const id = LATE_SPECIES.indexOf(species) + 1;
  const departure = startWithStock(unlocked, { id, species, ivs, shiny: false, name: "" }, role, departSlots(done), stockLevel(done));
  if (departure === unlocked) throw new Error(`同行枠に入れなかった: ${dungeon} / ${seed} / ${species}`);
  return departure;
}

/** @param {number} count @returns {string[]} 両ダンジョンで共通の同行一覧を Markdown の行で返す。 */
export function stockRows(count) {
  return LATE_SPECIES.map((id, index) => {
    const species = speciesById(id);
    const ally = measurementStart(index + 1, "hard", id).allies[0];
    const { hp, atk, def, spd } = allyPower(ally);
    const floors = species.floors.min === species.floors.max ? `${species.floors.min}F` : `${species.floors.min}〜${species.floors.max}F`;
    const uses = Math.floor((count + LATE_SPECIES.length - index - 1) / LATE_SPECIES.length);
    return `| ${species.name} | ${lineageById(species.lineage).name} | ${floors} | ${classById(ally.role)?.name} | ${ally.level} / ${hp} / ${atk} / ${def} / ${spd} | ${ally.skills.map((s) => skillById(s.id).name).join("・") || "—"} | ${uses} |`;
  });
}
