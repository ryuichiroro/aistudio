// 計測専用。HP 満タンの仲間が 1 ターンで倒れた例と、主人公のとどめを、イベントから分ける。
import { speciesById } from "../src/data/monsters.js";

/** @typedef {import("../src/core/reduce.js").GameState} GameState */
/** @typedef {import("../src/core/log.js").UnitRef} UnitRef */
/** とどめの敵の区分 @typedef {"foe" | "nushi" | "lord" | "mid" | "boss"} FoeRank */
/** way: one 1 回の行動（技か攻撃）、double 同じ敵の 2 回の行動、many 複数の敵、other 毒など。species・skill はとどめのもの（skill がなければふつうの攻撃） @typedef {{ floor: number, way: "one" | "double" | "many" | "other", species: string, skill: string, rank: FoeRank }} QuickDown */
/** 主人公のとどめ。hits はそのターンに受けた攻撃の数、hp はターンの初めの HP の割合 @typedef {{ species: string, skill: string, rank: FoeRank, hits: number, hp: number }} HeroDown */

/** @param {GameState} before @param {GameState} after @param {UnitRef} id */
const foeOf = (before, after, id) => before.monsters.find((m) => m.id === id) ?? after.monsters.find((m) => m.id === id);

/** @param {import("../src/core/monster.js").Monster} m @returns {FoeRank} */
const rankOf = (m) => (speciesById(m.species).boss ? "boss" : m.home || m.shade ? "mid" : m.lair ? "lord" : m.nushi ? "nushi" : "foe");

/**
 * target が倒れるまで（until の番目より前）に、敵から受けた攻撃を行動ごとに並べる。1 回の技の連続攻撃は同じ act になる。
 * @param {GameState} before
 * @param {GameState} after
 * @param {UnitRef} target
 * @param {number} [until]
 */
export function hitsOn(before, after, target, until = after.events.length) {
  /** @type {{ foe: import("../src/core/monster.js").Monster, act: number, skill: string, damage: number }[]} */
  const hits = [];
  /** @type {Map<UnitRef, number>} */
  const cast = new Map();
  let blast = -1;
  after.events.slice(0, until).forEach((e, i) => {
    if (e.kind === "skill") { cast.set(e.unit, i); blast = -1; }
    if (e.kind === "blast") blast = i;
    if (e.kind !== "attack") return;
    const foe = foeOf(before, after, e.attacker);
    if (!foe || e.target !== target || !e.hit || e.damage <= 0) return;
    hits.push({ foe, act: e.skill ? cast.get(e.attacker) ?? i : blast >= 0 ? blast : i, skill: e.skill ?? "", damage: e.damage });
  });
  return hits;
}

/**
 * ターンの初めに HP 満タンだった仲間が、そのターンに倒れた例。
 * @param {GameState} before @param {GameState} after
 * @param {(ally: GameState["allies"][number]) => number} maxHp
 * @returns {QuickDown[]}
 */
export function quickDowns(before, after, maxHp) {
  return after.events.flatMap((e, i) => {
    if (e.kind !== "allyDown") return [];
    const ally = before.allies.find((a) => a.id === e.id);
    if (!ally || ally.hp < maxHp(ally)) return [];
    const hits = hitsOn(before, after, e.id, i);
    const last = hits.at(-1);
    if (!last || e.cause?.how === "poison" || e.cause?.how === "burn") return [{ floor: before.floor, way: /** @type {const} */ ("other"), species: "", skill: "", rank: /** @type {const} */ ("foe") }];
    const way = new Set(hits.map((h) => h.foe.id)).size > 1 ? "many" : new Set(hits.map((h) => h.act)).size > 1 ? "double" : "one";
    return [{ floor: before.floor, way, species: last.foe.species, skill: last.skill, rank: rankOf(last.foe) }];
  });
}

/** 主人公が倒れたターンのとどめ。敵の攻撃を受けていなければ null @param {GameState} before @param {GameState} after @param {number} max 最大 HP @returns {HeroDown | null} */
export function heroDown(before, after, max) {
  const hits = hitsOn(before, after, "player");
  const last = hits.at(-1);
  return last ? { species: last.foe.species, skill: last.skill, rank: rankOf(last.foe), hits: hits.length, hp: before.player.hp / max } : null;
}
