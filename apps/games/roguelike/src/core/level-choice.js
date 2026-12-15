// 主人公のレベルアップの選択（GD 47 章）: スキル 2 つとパッシブ 1 つから 1 つを選ぶ。選ぶまでほかの行動はできない（ターンは使わない）。
import { heroName } from "./hero-name.js";
import { createRng } from "@kit/rng";
import { HERO_SKILLS, skillById } from "../data/skills.js";
import { LEVEL_CHOICE, PASSIVE_FINDS, PASSIVES, passiveById } from "../data/passives.js";
import { MESSAGES } from "../data/messages.js";
import { playerPower } from "./effective.js";
import { pushLog } from "./log.js";

/** @typedef {import("./reduce.js").GameState} GameState */
/** @typedef {import("@kit/rng").Rng} Rng */
/** @typedef {{ kind: "skill" | "passive", id: string }} LevelOption */
/** @typedef {{ level: number, options: LevelOption[], pending: number[] }} LevelChoice level は上がった先、pending は続けて選ぶ残りの Lv（一度に 2 つ以上上がったとき） */

/**
 * level に上がったときの選択肢（level が PASSIVE_FINDS.level なら授けの石: パッシブだけ choices 個。GD 158 章）: まだ覚えていない level 以下のスキルから 2 つ、上限まで重ねていないパッシブから 1 つ。足りない分はもう片方で埋める。
 * @param {GameState} state
 * @param {Rng} rng 選ぶ数だけ進む
 * @param {number} level
 * @returns {LevelOption[]} 何も残っていなければ空
 */
export function rollOptions(state, rng, level) {
  const p = state.player;
  const skills = HERO_SKILLS.learn.filter((c) => c.level <= level && !p.skills.some((k) => k.id === c.id) && state.skillOffer?.skill !== c.id).map((c) => c.id);
  const passives = PASSIVES.filter((q) => countOf(p.passives, q.id) < q.max).map((q) => q.id);
  const shrine = level === PASSIVE_FINDS.level;
  if (shrine) skills.length = 0;
  const total = shrine ? PASSIVE_FINDS.choices : LEVEL_CHOICE.skills + LEVEL_CHOICE.passives;
  const passiveCount = Math.min(passives.length, Math.max(shrine ? total : LEVEL_CHOICE.passives, total - skills.length));
  const take = (/** @type {string[]} */ pool, /** @type {number} */ n, /** @type {LevelOption["kind"]} */ kind) => {
    /** @type {LevelOption[]} */
    const out = [];
    while (out.length < n && pool.length > 0) out.push({ kind, id: pool.splice(rng.int(0, pool.length - 1), 1)[0] });
    return out;
  };
  return [...take(skills, total - passiveCount, "skill"), ...take(passives, passiveCount, "passive")];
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
  if (choice.pending.length === 0) return;
  const rng = createRng(draft.rngState);
  const [next, ...rest] = choice.pending;
  startChoice(draft, rng, next);
  const started = /** @type {LevelChoice | null | undefined} */ (draft.levelChoice);
  if (started) draft.levelChoice = { ...started, pending: rest };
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
