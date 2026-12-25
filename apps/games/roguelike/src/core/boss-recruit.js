// 大ボスを倒したときの勧誘（GD 184 章）: 申し出の判定、形態の抽選、返事、持ち帰り候補。隊（allies）には入れず、state.bossMate に 1 体だけ持つ。
import { bossAllyId } from "../data/boss-allies.js";
import { BOSS_RECRUIT, BOSS_RECRUIT_TEXT } from "../data/boss-recruit.js";
import { BOSS_CHOICES, formsOf } from "../data/bosses.js";
import { EXPEDITIONS } from "../data/expeditions.js";
import { allyFromOffer } from "./allies.js";
import { copyState } from "./copy.js";
import { rankIndex } from "./dex.js";
import { pushEvent, pushLog } from "./log.js";
import { monsterName } from "./monster.js";
import { initialSkills } from "./skills.js";
import { rankOf, rollIvs } from "./stats.js";

/** @typedef {import("./reduce.js").GameState} GameState */
/** @typedef {import("./monster.js").Ally} Ally */
/** @typedef {import("@kit/rng").Rng} Rng */
/** @typedef {import("../data/boss-recruit.js").BossRecruitRules} BossRecruitRules */

/**
 * 仲間になる形態を重みで 1 つ選ぶ（rng は 1 回進む）。
 * @param {Rng} rng
 * @param {string} species 大ボスの種族 id（どの形態でもよい）
 * @param {BossRecruitRules} [rules]
 * @returns {string} 形態の種族 id（仲間用の id は bossAllyId で引く）
 * @throws {RangeError} 形態の数に合う重みがないとき
 */
export function drawBossForm(rng, species, rules = BOSS_RECRUIT) {
  const forms = formsOf(species);
  const weights = rules.bossRecruitOwnWeights[forms[0]] ?? rules.bossRecruitFormWeights[forms.length];
  const total = weights?.reduce((sum, w) => sum + w, 0) ?? 0;
  if (weights?.length !== forms.length || !(total > 0)) throw new RangeError(`大ボス ${forms[0]} の ${forms.length} 形態に合う重みがありません`);
  let r = rng.float() * total;
  return forms.find((_, i) => (r -= weights[i]) < 0) ?? forms[forms.length - 1];
}

/**
 * このターンに大ボスを倒していれば、固定の確率で申し出（draft.bossOffer）を出す。形態と個体値はここで決まり、断っても引き直さない。
 * @param {GameState} draft
 * @param {Rng} rng
 * @param {BossRecruitRules} [rules]
 */
export function rollBossRecruit(draft, rng, rules = BOSS_RECRUIT) {
  const defeat = draft.events.find((e) => e.kind === "defeat" && e.boss);
  if (draft.status !== "cleared" || defeat?.kind !== "defeat" || !defeat.species) return;
  if ((draft.bossOffers ?? 0) >= rules.bossRecruitMaxPerRun || !rng.chance(rules.bossRecruitChance)) return;
  const species = bossAllyId(drawBossForm(rng, defeat.species, rules));
  const level = EXPEDITIONS.startLevel;
  draft.bossOffers = (draft.bossOffers ?? 0) + 1;
  draft.bossOffer = { species, level, ivs: rollIvs(rng, false), shiny: false, x: draft.player.x, y: draft.player.y, skills: initialSkills(rng, species, level) };
}

/**
 * 大ボスの申し出に答えた次の状態。受ければ持ち帰り候補になる（クリアしたあとなので、ターンも隊も変わらない）。
 * @param {GameState} state bossOffer のある状態
 * @param {boolean} accept
 * @returns {GameState}
 */
export function answerBossOffer(state, accept) {
  if (!state.bossOffer) return state;
  const draft = copyState(state);
  const mate = allyFromOffer(draft, state.bossOffer);
  draft.bossOffer = null;
  if (accept) {
    draft.bossMate = { ...mate, joinedIvs: { ...mate.ivs } };
    draft.nextId += 1;
  } else pushEvent(draft, { kind: "decline" });
  pushLog(draft, (accept ? BOSS_RECRUIT_TEXT.accept : BOSS_RECRUIT_TEXT.decline)(monsterName(mate)));
  return draft;
}

/**
 * ストックに残す仲間を選ぶときの状態: 同行していた仲間のうしろに、大ボスの候補を並べる（候補がなければそのまま）。
 * @param {GameState} state
 * @returns {GameState}
 */
export function withBossMate(state) {
  return state.bossMate ? { ...state, allies: [...state.allies, state.bossMate] } : state;
}

/** 仲間用の種族 id → [もとの形態の id, 何番目の形態か（1 から）] @type {ReadonlyMap<string, readonly [string, number]>} */
const FORM_OF = new Map(BOSS_CHOICES.flatMap((id) => formsOf(id).map((form, i) => /** @type {const} */ ([bossAllyId(form), [form, i + 1]]))));

/** 大ボスの仲間の形態の番号（1 から。大ボスの仲間でなければ 0） @param {string} species @returns {number} */
export function bossFormNumber(species) {
  return FORM_OF.get(species)?.[1] ?? 0;
}

/**
 * 大ボスの仲間がストックに入ったとき、図鑑のその形態に「仲間にした」と最高ランクを付ける（倒した記録がなければ変えない）。
 * @param {import("./dex.js").Dex} dex
 * @param {Ally} mate
 * @returns {import("./dex.js").Dex}
 */
export function recordBossMate(dex, mate) {
  const form = FORM_OF.get(mate.species)?.[0];
  const entry = form === undefined ? undefined : dex.species[form];
  if (form === undefined || !entry) return dex;
  const rank = rankOf(mate.ivs);
  const bestRank = entry.bestRank === null || rankIndex(rank) < rankIndex(entry.bestRank) ? rank : entry.bestRank;
  return { ...dex, species: { ...dex.species, [form]: { ...entry, bestRank, recruited: { ...entry.recruited, normal: entry.recruited.normal + 1 } } } };
}
