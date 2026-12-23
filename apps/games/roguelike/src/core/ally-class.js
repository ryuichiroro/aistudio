// 仲間のクラスとスキルの選択（GD 157 章）: 仲間になったときのクラス選び、3 つ目からのスキルの 2 択、タンクの狙われやすさ。draft を書き換える。
import { advanceClass, availableSkills, queueClass } from "./choices.js";
import { createRng } from "@kit/rng";
import { CLASSES, CLASS_RULES, CLASS_TEXT, RECOMMENDED_CLASS, classById } from "../data/classes.js";
import { LEARNSETS, SKILL_RULES, skillById } from "../data/skills.js";
import { ALLY_SKILLS, ALLY_SKILL_LEVEL } from "../data/ally-skills.js";
import { speciesById } from "../data/monsters.js";
import { isSupportOnly } from "../data/waves.js";
import { MESSAGES } from "../data/messages.js";
import { distance } from "./body.js";
import { canSee } from "./vision.js";
import { pushLog } from "./log.js";
import { unitName } from "./unit-name.js";
import { allyPower } from "./effective.js";
import { formationTaunt } from "./formation-talents.js";

/** @typedef {import("./reduce.js").GameState} GameState */
/** @typedef {import("./monster.js").Ally} Ally */
/** @typedef {import("@kit/rng").Rng} Rng */
/** @typedef {import("@kit/grid").Point} Point */
/**
 * 仲間の選択待ち（state.allyPick。任意）: class はクラスを選ぶ、skill は options のスキルから 1 つ選ぶ（選ばないこともできる）。unlock はクラスの解放で選ぶもの（GD 220 章）。
 * @typedef {{ who: number, kind: "class", rate?: number, initialHp?: number, unlock?: boolean } | { who: number, kind: "skill", options: string[] }} AllyPick
 */

/**
 * 迎える仲間の 3 つ目からのスキル（種族の習得候補のもの）を外して、あとで選ぶ数（picks）にする。ally を書き換える。
 * ぬし・ボスの特技など、習得候補にないスキルは外さない。
 * @param {Ally} ally
 */
export function trimSkills(ally) {
  const learnable = new Set((LEARNSETS[ally.species]?.learn ?? []).map((c) => c.id));
  let picks = 0;
  for (let i = ally.skills.length - 1; i >= 0 && ally.skills.length > CLASS_RULES.freeSkills; i--) {
    if (!learnable.has(ally.skills[i].id)) continue;
    ally.skills.splice(i, 1);
    picks += 1;
  }
  if (picks > 0) ally.picks = picks;
}

/**
 * 仲間になった直後: スキルを整理し（trimSkills）、クラスを選ぶ待ちにする。
 * @param {GameState} draft
 * @param {Ally} ally 加わったばかりの仲間
 */
export function startAllyPicks(draft, ally) {
  trimSkills(ally);
  queueClass(draft, { who: ally.id, kind: "class" });
}

/**
 * 3枠目以降は種族の技が無くても習得判定し、2択が成立した回だけ待ちを足す。
 * @param {GameState} draft
 * @param {Rng} rng
 * @param {Ally} ally
 * @param {number} [level] 今回の判定の Lv（複数 Lv 上がる場合を含む）
 * @returns {boolean} 自動習得を止めるか（候補不足で見送る場合も true）
 */
export function deferLearn(draft, rng, ally, level = ally.level) {
  if (ally.skills.length < CLASS_RULES.freeSkills) return false;
  if (!rng.chance(SKILL_RULES.learnChance)) return true;
  const { native, extra } = pools(ally, level, draft.classLocked);
  if (native.length + extra.length < CLASS_RULES.choices) { owePicks(draft, ally, level, 1); return true; }
  ally.picks = (ally.picks ?? 0) + 1;
  nextAllyPick(draft, rng);
  return true;
}

/** 種族の候補を優先。補助専門の種族はクラスにかかわらず補助技、射撃型の攻撃役は射撃技を補う。
 * クラスのロック中（locked）は種族の候補だけ。
 * @param {Ally} ally @param {number} level @param {boolean} [locked] */
function pools(ally, level, locked = false) {
  const native = availableSkills(LEARNSETS[ally.species]?.learn ?? [], level, ally.skills);
  const role = ally.role ?? "attacker";
  const group = isSupportOnly(ally.species) ? "support"
    : role === "attacker" && speciesById(ally.species).trait === "shooter" ? "shooter" : role;
  const extra = !locked && level >= ALLY_SKILL_LEVEL && ally.skills.length >= CLASS_RULES.freeSkills
    && ally.skills.length < SKILL_RULES.max && native.length < CLASS_RULES.choices
    ? ALLY_SKILLS[group].map(s => s.id).filter(id => !ally.skills.some(k => k.id === id)) : [];
  return { native, extra };
}

/** クラスのロック中に候補が足りず見送った選択のうち、クラスがあればその技で選べた分を数えておく（解放で返す。GD 220 章）。
 * @param {GameState} draft @param {Ally} ally @param {number} level @param {number} count */
function owePicks(draft, ally, level, count) {
  if (draft.classLocked && level >= ALLY_SKILL_LEVEL && ally.skills.length < SKILL_RULES.max) ally.owedPicks = (ally.owedPicks ?? 0) + count;
}

/**
 * ally が今 Lv で覚えられて、まだ持っていない習得候補から、ランダムに choices 個（足りなければあるだけ）。
 * @param {Rng} rng
 * @param {Ally} ally
 * @param {boolean} [locked] クラスのロック中か（種族の候補だけにする）
 * @returns {string[]}
 */
export function skillCandidates(rng, ally, locked) {
  const { native, extra } = pools(ally, ally.level, locked);
  return [...rng.shuffle(native), ...rng.shuffle(extra)].slice(0, CLASS_RULES.choices);
}

/**
 * ほかの返事待ちがなければ、選ぶスキルの残っている仲間（並び順）の 2 択を出す。候補が足りなければその仲間の残りは捨てる。
 * rng がなければ state の乱数を使って進める（ターンを使わない返事のあと）。
 * @param {GameState} draft
 * @param {Rng} [rng]
 */
export function nextAllyPick(draft, rng) {
  advanceClass(draft);
  if (draft.allyPick || draft.skillOffer) return;
  const own = rng ?? createRng(draft.rngState);
  for (const ally of draft.allies) {
    if (!ally.picks) continue;
    const options = skillCandidates(own, ally, draft.classLocked);
    if (options.length < CLASS_RULES.choices) { owePicks(draft, ally, ally.level, ally.picks); delete ally.picks; continue; }
    draft.allyPick = { who: ally.id, kind: "skill", options };
    pushLog(draft, CLASS_TEXT.skillAsk(unitName(draft, ally)));
    break;
  }
  if (!rng) draft.rngState = own.getState();
}

/**
 * 選択待ちに答える（ターンを使わない）。class は index 番目のクラスにして HP を再計算。skill は index 番目を覚える（枠が埋まっていれば忘れるものを選ぶ待ちへ）。
 * index が null ならスキルを選ばない（クラスは選ぶまで閉じない）。答えたら次の待ちを出す。
 * @param {GameState} draft
 * @param {number | null} index
 */
export function answerAllyPick(draft, index) {
  const pick = draft.allyPick;
  const ally = pick && draft.allies.find((a) => a.id === pick.who);
  if (!pick || !ally) { draft.allyPick = null; return; }
  if (pick.kind === "class") {
    const role = index === null ? null : CLASSES[index];
    if (!role) return;
    const full = ally.hp === allyPower(ally).hp;
    ally.role = role.id;
    const max = allyPower(ally).hp;
    // 復活から選択までの被弾・回復量はそのまま残す。
    const delta = ally.hp - (pick.initialHp ?? ally.hp);
    ally.hp = full ? max : Math.min(max, Math.max(1, Math.floor(max * (pick.rate ?? 1)) + delta));
    if (ally.owedPicks) { ally.picks = (ally.picks ?? 0) + ally.owedPicks; delete ally.owedPicks; }
    pushLog(draft, CLASS_TEXT.classChosen(unitName(draft, ally), role.name));
  } else {
    const id = index === null ? undefined : pick.options[index];
    if (index !== null && !id) return;
    ally.picks = Math.max(0, (ally.picks ?? 1) - 1);
    if (ally.picks === 0) delete ally.picks;
    if (!id) pushLog(draft, CLASS_TEXT.skillSkipped(unitName(draft, ally)));
    else if (ally.skills.length < SKILL_RULES.max) { ally.skills.push({ id, cd: 0 }); pushLog(draft, MESSAGES.learned(unitName(draft, ally), skillById(id).name)); }
    else { draft.skillOffer = { who: ally.id, skill: id }; pushLog(draft, MESSAGES.learnFull(unitName(draft, ally), skillById(id).name)); }
  }
  draft.allyPick = null;
  nextAllyPick(draft);
}

/**
 * その種におすすめのクラス（GD 181 章）。色違い・ぬしも種の id は同じなので、元の種と同じになる。
 * @param {string} speciesId
 * @param {readonly string[]} choices 選べるクラスの id
 * @returns {import("../data/classes.js").ClassId | null} 選べる中になければ（知らない種も）null
 */
export function recommendedClass(speciesId, choices) {
  const id = Object.hasOwn(RECOMMENDED_CLASS, speciesId) ? RECOMMENDED_CLASS[speciesId] : null;
  return id !== null && choices.includes(id) ? id : null;
}

/**
 * 選択待ちに答えられるか（クラスは選ばないことはできない）。
 * @param {GameState} state
 * @param {number | null} index
 * @returns {boolean}
 */
export function canAnswerPick(state, index) {
  const pick = state.allyPick;
  if (!pick) return false;
  if (index === null) return pick.kind === "skill";
  return Number.isInteger(index) && index >= 0 && index < (pick.kind === "class" ? CLASSES.length : pick.options.length);
}

/**
 * 敵が相手を選ぶときの、見えている中でいちばん狙いたい者（近いほど。タンクは taunt マスだけ近いとみなす。同じなら並びの先）。いなければ null。
 * @template {Point} T
 * @param {GameState} draft
 * @param {Point} from
 * @param {T[]} candidates
 * @returns {T | null}
 */
export function tauntedTarget(draft, from, candidates) {
  /** @type {T | null} */
  let best = null;
  let bestScore = Infinity;
  for (const c of candidates) {
    const score = distance(from, c) - tauntOf(c) - formationTaunt(draft, c);
    if (score >= bestScore || !canSee(draft.map, from, c)) continue;
    best = c;
    bestScore = score;
  }
  return best;
}

/**
 * 並びを、狙われやすい順（taunt の大きい順。同じなら元の並び）にした新しい配列。敵のスキルの相手選びに使う。
 * @template {object} T
 * @param {T[]} units
 * @param {GameState} [state] 隊列特性の引きつけを含めるときの state
 * @returns {T[]}
 */
export function byTaunt(units, state) {
  return units.map((u, i) => ({ u, i, t: tauntOf(u) + formationTaunt(state, u) })).sort((a, b) => b.t - a.t || a.i - b.i).map((x) => x.u);
}

/** @param {object} unit @returns {number} クラスの狙われやすさ（クラスが無ければ 0） */
function tauntOf(unit) {
  return classById(/** @type {{ role?: string }} */ (unit).role)?.taunt ?? 0;
}
