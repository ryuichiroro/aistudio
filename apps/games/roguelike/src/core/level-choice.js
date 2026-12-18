// 主人公のレベルアップの選択（GD 47・170 章）: スキル 2 つとパッシブ 2 つから 1 つを選ぶ。選ぶまでほかの行動はできない（ターンは使わない）。
import { availableSkills } from "./choices.js";
import { heroName } from "./hero-name.js";
import { createRng } from "@kit/rng";
import { HERO_SKILLS, skillById } from "../data/skills.js";
import { LEVEL_CHOICE, PASSIVE_FINDS, PASSIVES, passiveById } from "../data/passives.js";
import { MESSAGES } from "../data/messages.js";
import { playerPower } from "./effective.js";
import { offerWeight } from "./hero-synergy.js";
import { pushLog } from "./log.js";

/** @typedef {import("./reduce.js").GameState} GameState */
/** @typedef {import("@kit/rng").Rng} Rng */
/** @typedef {{ kind: "skill" | "passive", id: string }} LevelOption */
/** @typedef {{ level: number, options: LevelOption[], pending: number[] }} LevelChoice level は上がった先、pending は続けて選ぶ残りの Lv（一度に 2 つ以上上がったとき） */

/**
 * level に上がったときの選択肢（level が PASSIVE_FINDS.level なら授けの石: パッシブだけ choices 個。GD 158 章）: まだ覚えていない level 以下のスキルから 2 つ、上限まで重ねていないパッシブから 2 つ。今の技と好相性のものは出やすい（GD 165 章）。スキル不足なら選択を見送る。
 * @param {GameState} state
 * @param {Rng} rng 選ぶ数だけ進む
 * @param {number} level
 * @returns {LevelOption[]} 何も残っていなければ空
 */
export function rollOptions(state, rng, level) {
  const p = state.player;
  const shrine = level === PASSIVE_FINDS.level;
  const skills = shrine ? [] : availableSkills(HERO_SKILLS.learn, level, p.skills, state.skillOffer?.skill);
  if (!shrine && skills.length < LEVEL_CHOICE.skills) return [];
  const passives = PASSIVES.filter((q) => countOf(p.passives, q.id) < q.max && offerWeight(p, q.id) > 0).map((q) => q.id);
  const passiveCount = shrine ? PASSIVE_FINDS.choices : LEVEL_CHOICE.passives;
  const take = (/** @type {string[]} */ pool, /** @type {number} */ n, /** @type {LevelOption["kind"]} */ kind) => {
    /** @type {LevelOption[]} */
    const out = [];
    while (out.length < n && pool.length > 0) {
      const weights = pool.map((id) => offerWeight(p, id));
      let roll = rng.int(1, weights.reduce((a, b) => a + b, 0));
      out.push({ kind, id: pool.splice(weights.findIndex((w) => (roll -= w) <= 0), 1)[0] });
    }
    return out;
  };
  return [...take(skills, LEVEL_CHOICE.skills, "skill"), ...take(passives, passiveCount, "passive")];
}

/**
 * level に上がった主人公の選択を始める。前の選択が残っていれば、その後に続ける。draft を書き換える。
 * @param {GameState} draft
 * @param {Rng} rng
 * @param {number} level
 */
export function startChoice(draft, rng, level) {
  if (draft.levelChoice) { draft.levelChoice = { ...draft.levelChoice, pending: [...draft.levelChoice.pending, level] }; return; }
  const options = rollOptions(draft, rng, level);
  draft.levelChoice = options.length > 0 ? { level, options, pending: [] } : null;
}

/**
 * index 番目を選ぶ: スキルなら覚える（6 つ埋まっていれば忘れるものを選ぶ返事待ち skillOffer）、パッシブなら身につく（増えた最大 HP の分だけ回復）。
 * 残りの Lv があれば次の選択肢を出す（乱数は state のものを進める）。
 * @param {GameState} draft
 * @param {number} index
 */
export function chooseLevel(draft, index) {
  const choice = draft.levelChoice;
  const option = choice?.options[index];
  if (!choice || !option) return;
  draft.levelChoice = null;
  const p = draft.player;
  if (option.kind === "passive") {
    const before = playerPower(draft).hp;
    p.passives = [...(p.passives ?? []), option.id];
    p.hp += playerPower(draft).hp - before;
    pushLog(draft, MESSAGES.passiveGained(passiveById(option.id).name));
  } else if (p.skills.length < HERO_SKILLS.max) {
    p.skills.push({ id: option.id, cd: 0 });
    pushLog(draft, MESSAGES.learned(heroName(draft), skillById(option.id).name));
  } else {
    draft.skillOffer = { who: "player", skill: option.id };
    pushLog(draft, MESSAGES.learnFull(heroName(draft), skillById(option.id).name));
  }
  advanceLevel(draft, choice.pending);
}

/** 残りの Lv を順に処理する。候補不足の回は飛ばす。
 * @param {GameState} draft @param {number[]} pending */
export function advanceLevel(draft, pending) {
  if (pending.length === 0) return;
  const rng = createRng(draft.rngState);
  for (const level of pending) startChoice(draft, rng, level);
  draft.rngState = rng.getState();
}

/**
 * 重ねた数。
 * @param {readonly string[] | undefined} passives
 * @param {string} id
 * @returns {number}
 */
export function countOf(passives, id) {
  return (passives ?? []).filter((k) => k === id).length;
}
