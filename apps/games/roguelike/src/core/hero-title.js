// 主人公が名乗る称号（GD 221 章）。純粋関数だけ。選んだものの保存は input/achievements.js。能力や確率には使わない。
import { ACHIEVEMENTS } from "../data/achievements.js";

/** @typedef {{ id: string, title: string }} HeroTitle id は称号をもらった実績の id */
/** 選んだ称号: 実績の id、null は「称号なし」、undefined は一度も選んでいない @typedef {string | null | undefined} ChosenTitle */

/** 称号のある実績（定義の順） @type {readonly HeroTitle[]} */
const TITLES = Object.freeze(ACHIEVEMENTS.flatMap((a) => (a.heroTitle ? [{ id: a.id, title: a.heroTitle }] : [])));

/** その実績でもらえる称号（なければ null） @param {string} id @returns {HeroTitle | null} */
export const titleOf = (id) => TITLES.find((t) => t.id === id) ?? null;

/** 手に入れた称号（定義の順） @param {readonly string[]} done 達成済みの実績の id @returns {HeroTitle[]} */
export const ownedTitles = (done) => TITLES.filter((t) => done.includes(t.id));

/** まだ持っていない称号の数 @param {readonly string[]} done @returns {number} */
export const missingTitles = (done) => TITLES.length - ownedTitles(done).length;

/**
 * 名乗っている称号。一度も選んでいない・選んだものを持っていないときは、定義順で最後のもの。
 * @param {readonly string[]} done @param {ChosenTitle} chosen @returns {HeroTitle | null}
 */
export function wornTitle(done, chosen) {
  if (chosen === null) return null;
  const owned = ownedTitles(done);
  return owned.find((t) => t.id === chosen) ?? owned.at(-1) ?? null;
}

/**
 * 名乗る称号だけを替えた state（変わらなければ同じ state）。ターンは進めず、直前のターンの演出を繰り返さないよう events は空にする。
 * @param {import("./reduce.js").GameState} state @param {readonly string[]} done @param {ChosenTitle} chosen @returns {import("./reduce.js").GameState}
 */
export function withHeroTitle(state, done, chosen) {
  const title = wornTitle(done, chosen)?.title;
  if (state.heroTitle === title) return state;
  const { heroTitle: _, ...rest } = state;
  return { ...rest, ...(title ? { heroTitle: title } : {}), events: [] };
}
