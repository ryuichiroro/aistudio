import { createRng } from "@kit/rng";
import { allyFromOffer } from "../core/allies.js";
import { dexSections } from "../core/dex.js";
import { bossAllyId } from "../data/boss-allies.js";
import { EXPEDITIONS } from "../data/expeditions.js";
import { speciesById } from "../data/monsters.js";
import { IV_RANGE } from "../data/rules.js";
import { TITLE_STAGE, TITLE_WALK } from "../data/title.js";

/** @typedef {import("./ss-aura.js").Quality} Quality */
const catalog = dexSections().flatMap((section) => section.species.map(({ id }) => id));
const T = TITLE_WALK;
const normalIvs = ivsOf(IV_RANGE.min);
const perfectIvs = ivsOf(IV_RANGE.max);

/** @param {number} value */
function ivsOf(value) {
  return Object.freeze({ hp: value, atk: value, def: value, spd: value, luk: value });
}

/**
 * 図鑑の掲載種全体から、前にも出ていない6体を重複なく選ぶ。
 * @param {number} seed 演出専用の乱数状態
 * @param {{ groups: readonly (readonly { species: string }[])[] } | null} [previous] 前に歩いた2組
 */
export function nextTitleParties(seed, previous = null) {
  const rng = createRng(seed);
  const appeared = new Set(previous?.groups.flat().map(m => m.species));
  const members = rng.shuffle(catalog.filter(id => !appeared.has(id)))
    .slice(0, T.followers * 2).map((species) => ({
      species, shiny: rng.chance(T.shinyRate), ivs: rng.chance(T.ssRate) ? perfectIvs : normalIvs,
    }));
  return { groups: [members.slice(0, T.followers), members.slice(T.followers)], seed: rng.getState() };
}

/**
 * 図鑑の種族を本編と同じ仲間の姿・サイズにする。大ボスには仲間専用の種族がある。
 * @param {ReturnType<typeof nextTitleParties>["groups"][number][number]} member @param {number} id
 */
export function titleCompanion(member, id) {
  const species = speciesById(member.species).boss ? bossAllyId(member.species) : member.species;
  return allyFromOffer({ nextId: id }, { ...member, species, x: 0, y: 0, level: EXPEDITIONS.startLevel, skills: [] });
}

/**
 * 演出の設定から隊列の位置、足踏みの時刻とたいまつの揺れを決める。
 * @param {number} elapsed @param {number} duration @param {Quality} quality
 */
export function titleFrame(elapsed, duration, quality) {
  const moving = quality !== "off";
  const wave = quality === "normal" ? Math.sin(elapsed / T.cycleMs * Math.PI * 2) : 0;
  return {
    progress: moving ? Math.min(1, Math.max(0, elapsed / duration)) : 0.5,
    moving, time: moving ? elapsed : 0,
    torch: 1 + wave * TITLE_STAGE.variation,
  };
}
