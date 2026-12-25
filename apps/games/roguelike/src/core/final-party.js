// 最終パーティー（GD 261 章）: 終わった冒険の主人公、生き残った仲間、飲み込まれたままの仲間、最後の戦いで倒れた仲間。純粋関数。
import { HERO_CHOICES } from "../data/hero-look.js";
import { LAST_FIGHT_TURNS } from "../data/ending.js";
import { SPECIES } from "../data/monsters.js";
import { BOSS_ALLY_SPECIES } from "../data/boss-allies.js";
import { EQUIP_SLOTS, STAT_KEYS } from "../data/rules.js";
import { lostAllies } from "./revive.js";

/** @typedef {import("./reduce.js").GameState} GameState */
/** @typedef {import("./monster.js").Ally} Ally */
/** @typedef {Partial<Record<import("./equipment.js").EquipSlot, string>>} FinalGear 枠 → アイテム id（空の枠は書かない） */
/** hero は使った主人公の id（決まる前の冒険にはない）、name は決めた名前。skills には大技も入る @typedef {{ hero?: string, name?: string, level: number, skills: string[], passives: string[], equipment: FinalGear }} FinalHero */
/** name と title と nushi と elite は表示名の材料（monsterName に渡せる）。fuse は合成値、fallen は最後の戦いで倒れたか、swallowed は中ボスに飲み込まれたまま終わったか（どちらも当てはまるときだけ） @typedef {{ species: string, name?: string, nushi?: boolean, title?: number, elite?: boolean, shiny: boolean, level: number, ivs: import("./stats.js").Stats, fuse?: number, role?: import("../data/classes.js").ClassId, skills: string[], equipment: FinalGear, fallen?: boolean, swallowed?: boolean }} FinalAlly */
/** @typedef {{ hero: FinalHero, allies: FinalAlly[] }} FinalParty */

/** @param {import("./equipment.js").Equipment} gear @returns {FinalGear} */
const worn = (gear) => Object.fromEntries(EQUIP_SLOTS.flatMap((slot) => (gear[slot] ? [[slot, gear[slot]]] : [])));

/** @param {Ally} a @param {"fallen" | "swallowed"} [fate] 生き残っていなければ、その印 @returns {FinalAlly} */
const member = (a, fate) => ({
  species: a.species, ...(a.name === undefined ? {} : { name: a.name }), ...(a.nushi ? { nushi: true } : {}), ...(a.elite ? { elite: true } : {}), ...(a.title === undefined ? {} : { title: a.title }),
  shiny: a.shiny, level: a.level, ivs: { ...a.ivs }, ...(a.fuse ? { fuse: a.fuse } : {}), ...(a.role ? { role: a.role } : {}),
  skills: a.skills.map((s) => s.id), equipment: worn(a.equipment), ...(fate ? { [fate]: true } : {}),
});

/** 最後の戦いで倒れたか。大ボス戦で終わったなら大ボス戦の間、それ以外は同じ階で少し前まで。印のない仲間は入れない @param {GameState} state @param {Ally} ally */
function fellLast(state, { down }) {
  if (!down || down.floor !== state.floor) return false;
  return state.bossMet ? down.boss : state.turn - down.turn <= LAST_FIGHT_TURNS;
}

/**
 * 終わった冒険の最終パーティー（主人公、生き残った仲間、飲み込まれたままの仲間、最後の戦いで倒れた仲間の順）。
 * @param {GameState} state
 * @returns {FinalParty}
 */
export function finalParty(state) {
  const p = state.player;
  return {
    hero: { ...(state.hero ? { hero: state.hero } : {}), ...(p.name === undefined ? {} : { name: p.name }), level: p.level,
      skills: [...p.skills.map((s) => s.id), ...(p.art ? [p.art] : [])], passives: [...(p.passives ?? [])], equipment: worn(p.equipment) },
    allies: [...state.allies.map((a) => member(a)), ...state.monsters.flatMap((m) => (m.swallowed ? [member(m.swallowed.ally, "swallowed")] : [])),
      ...lostAllies(state).filter((a) => fellLast(state, a)).map((a) => member(a, "fallen"))],
  };
}

/** @param {unknown} v @returns {v is Record<string, unknown>} */
const obj = (v) => v !== null && typeof v === "object" && !Array.isArray(v);
/** @param {unknown} v */
const ids = (v) => Array.isArray(v) && v.every((id) => typeof id === "string");
/** @param {unknown} v @param {string} type */
const maybe = (v, type) => v === undefined || typeof v === type;
/** @param {unknown} v */
const level = (v) => Number.isSafeInteger(v) && /** @type {number} */ (v) >= 1;
/** @param {unknown} v */
const gear = (v) => obj(v) && Object.values(v).every((id) => typeof id === "string");

/**
 * 保存から読んだ値が、そのまま表示できる最終パーティーか。
 * @param {unknown} v @returns {v is FinalParty}
 */
export function isFinalParty(v) {
  if (!obj(v) || !obj(v.hero) || !Array.isArray(v.allies)) return false;
  const h = v.hero;
  return (h.hero === undefined || HERO_CHOICES.some((c) => c.id === h.hero)) && maybe(h.name, "string") && level(h.level) && ids(h.skills) && ids(h.passives) && gear(h.equipment)
    && v.allies.every((a) => obj(a) && [...SPECIES, ...BOSS_ALLY_SPECIES].some((s) => s.id === a.species) && maybe(a.name, "string") && maybe(a.nushi, "boolean") && maybe(a.elite, "boolean") && maybe(a.title, "number")
      && typeof a.shiny === "boolean" && level(a.level) && obj(a.ivs) && STAT_KEYS.every((k) => Number.isFinite(/** @type {any} */ (a.ivs)[k])) && maybe(a.fuse, "number") && maybe(a.role, "string")
      && ids(a.skills) && gear(a.equipment) && maybe(a.fallen, "boolean") && maybe(a.swallowed, "boolean"));
}

/** 最終パーティーの項目だけが壊れていたら、その項目だけを捨てる @template {{ final?: unknown }} T @param {T} entry @returns {T} */
export function withSoundFinal(entry) {
  if (entry.final === undefined || isFinalParty(entry.final)) return entry;
  const { final: _, ...rest } = entry;
  return /** @type {T} */ (rest);
}
