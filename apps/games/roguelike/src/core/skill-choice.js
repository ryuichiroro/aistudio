// 敵をクリックしたときのスキル一覧（GD 27.1）: スキルごとに、その敵に対して今使えるか・使えない理由・使う向き・効果の範囲のマス。
import { DIRECTIONS, isDir, step } from "@kit/grid";
import { HERO_SYNERGY } from "../data/hero-synergy.js";
import { skillById } from "../data/skills.js";
import { covers, distance } from "./body.js";
import { pushViews } from "./hero-push.js";
import { heroOpening } from "./hero-synergy.js";
import { aimable } from "./midboss-guard.js";
import { canStep, isWalkable } from "./map.js";
import { heroSight } from "./vision.js";
import { stepInPath } from "./step-in.js";
import { inciteFoes } from "./quarry.js";
import { dashCell, heroSkillTargets, skillNeedsDir } from "./hero-skills.js";
import { directionsToward } from "./command.js";
import { artChoice, artReach, waitingArt } from "./art-choice.js";
import { isArtSlot } from "./hero-arts.js";

/** @typedef {import("./reduce.js").GameState} GameState */
/** @typedef {import("@kit/grid").Dir} Dir */
/** @typedef {import("@kit/grid").Point} Point */

/**
 * スキル 1 つの選べるかどうか。reason は使えないときの理由: range 届かない（その敵が効果に入らない）/ cooldown クールタイム中（あと cd ターン）/
 * noTarget 効果の相手がいない（呼び寄せる仲間がいないなど）。dir は使うときの向き（向きの要るスキルだけ）、target は指す敵（incite と、敵を選ぶ大技だけ）、
 * note は大技が使えない理由の文（reason の決まった文の代わりに出す）。待ちの間の大技の行は、枠がないので slot が -1
 * @typedef {{ note?: string, slot: number, id: string, ready: boolean, reason: "range" | "cooldown" | "noTarget" | null, cd: number, dir: Dir | undefined, target?: number }} SkillChoice
 */

/** 位置を替える専用技が届く仲間 @param {GameState} state @param {number} slot */
const swapFriends = (state, slot) => state.allies.filter((a) => (heroSkillTargets(state, slot, undefined, a.id) ?? []).length > 0);

/**
 * 主人公の全部のスキルを、モンスター id に対して使えるか調べる。向きの要るもの（strike・ranged・status）は、その敵へまっすぐの向きで
 * 当たるとき、area・daunt はその敵が効果に入るときに使える。敵を相手にしないもの（回復・能力アップ・呼び寄せ）は相手がいれば使える。
 * @param {GameState} state
 * @param {number} monsterId
 * @returns {SkillChoice[]}
 */
export function skillChoices(state, monsterId) {
  const m = state.monsters.find((x) => x.id === monsterId);
  return state.player.skills.flatMap((_, slot) => [choiceOf(state, slot, m), ...waitingArt(state, slot)]);
}

/** slot 番目の技 1 つ分 @param {GameState} state @param {number} slot @param {import("./monster.js").Monster | undefined} m @returns {SkillChoice} */
function choiceOf(state, slot, m) {
  const s = state.player.skills[slot];
  const art = artChoice(state, slot, m);
  if (art) return art;
  const base = { slot, id: s.id, cd: s.cd, dir: /** @type {Dir | undefined} */ (undefined) };
  if (s.cd > 0) return { ...base, ready: false, reason: "cooldown" };
  const kind = skillById(s.id).kind;
  if (skillNeedsDir(s.id, state)) {
    const dir = (m ? directionsToward(state.player, m) : []).find((d) => (heroSkillTargets(state, slot, d) ?? []).includes(/** @type {any} */ (m)));
    return dir ? { ...base, ready: true, reason: null, dir } : { ...base, ready: false, reason: "range" };
  }
  if (kind === "incite") return (heroSkillTargets(state, slot, undefined, m?.id) ?? []).length > 0 ? { ...base, ready: true, reason: null, target: m?.id } : { ...base, ready: false, reason: "range" };
  const targets = kind === "swap" ? swapFriends(state, slot) : heroSkillTargets(state, slot) ?? [];
  if (kind === "area" || kind === "daunt") {
    return m && targets.includes(m) ? { ...base, ready: true, reason: null } : { ...base, ready: false, reason: "range" };
  }
  return targets.length > 0 ? { ...base, ready: true, reason: null } : { ...base, ready: false, reason: "noTarget" };
}

/**
 * 主人公の slot 番目のスキルが、今すぐ使えて、どれかの向きで届く敵の中にねらい目の相手がいるか（GD 154 章）。クールタイム中や届かないときは null。
 * @param {GameState} state
 * @param {number} slot
 * @returns {"prey" | "pinned" | "synergy" | null}
 */
export function skillOpening(state, slot) {
  const s = state.player.skills[slot];
  const skill = s && skillById(s.id);
  if (!s || s.cd > 0) return null;
  for (const dir of skillNeedsDir(s.id, state) ? DIRECTIONS : [undefined]) {
    for (const t of heroSkillTargets(state, slot, dir) ?? []) {
      const m = state.monsters.find((x) => x === t);
      const opening = m && heroOpening(state, m, skill);
      if (opening) return opening;
    }
  }
  return null;
}

/**
 * 範囲を盤面に出すスキルか（直線・周り・能力アップの届く範囲。自分だけのものは出さない）。
 * @param {string} id
 * @returns {boolean}
 */
export function hasArea(id) {
  const skill = skillById(id);
  if (skill.kind === "buff") return (skill.range ?? 0) > 0;
  return skill.stepIn !== undefined || HERO_SYNERGY[id]?.push !== undefined || ["ranged", "status", "area", "daunt", "dash"].includes(skill.kind);
}

/** 敵に当てるスキルの種類（当たる敵と当たらない敵を盤面に出す） @type {readonly import("../data/skills.js").SkillKind[]} */
const FOE_KINDS = ["strike", "ranged", "status", "area", "daunt"];

/**
 * 向きは要らないが、使う前に範囲を見せて確かめるスキルか（周りの敵に当たるもの。GD 223 章）。
 * @param {string} id
 * @returns {boolean}
 */
export function skillConfirms(id) {
  return ["area", "daunt"].includes(skillById(id).kind);
}

/**
 * 使う前に盤面に出すもの: 届くマスと、当たる敵・見えているのに当たらない敵、踏み込む技で詰める先のマス（landings）、押す技で当たる敵の行き先（pushes。GD 263 章）。
 * @typedef {{ landings?: Point[], pushes?: import("./hero-push.js").PushView[], cells: Point[], hits: import("./monster.js").Monster[], misses: import("./monster.js").Monster[] }} SkillReach
 */

/**
 * スキルを使うと、どのマスのどの敵に当たるか。クールタイム中でも、使えるものとして調べる。敵を相手にしないスキルは届くマスだけ。
 * @param {GameState} state
 * @param {number} slot
 * @param {Dir} [dir] 向きの要るスキルで省くと、8 方向のどれかで届くもの
 * @returns {SkillReach}
 */
export function skillReach(state, slot, dir) {
  const s = state.player.skills[slot];
  if (!s) return { cells: [], hits: [], misses: [] };
  if (isArtSlot(state, slot)) return artReach(state, dir);
  const ready = { ...state, player: { ...state.player, skills: state.player.skills.map((k) => ({ ...k, cd: 0 })) } };
  const dirs = !skillNeedsDir(s.id, state) ? [undefined] : dir ? [dir] : DIRECTIONS;
  /** @type {Map<string, Point>} */
  const cells = new Map();
  for (const d of dirs) for (const c of skillArea(ready, slot, d)) cells.set(`${c.x},${c.y}`, c);
  if (!FOE_KINDS.includes(skillById(s.id).kind)) return { cells: [...cells.values()], hits: [], misses: [] };
  const reached = new Set(dirs.flatMap((d) => heroSkillTargets(ready, slot, d) ?? []));
  const foes = state.monsters.filter((m) => aimable(m) && heroSight(state)(m)); // 化けた敵や土の中の敵は、いることを知らせない
  const { stepIn } = skillById(s.id);
  const landings = stepIn ? dirs.flatMap((d) => { const { foe, to } = stepInPath(state, stepIn, /** @type {Dir} */ (d)); return to && foe && aimable(foe) ? [to] : []; }) : [];
  const hits = foes.filter((m) => reached.has(m));
  const pushes = pushViews(state, s.id, hits);
  return { ...(landings.length > 0 ? { landings } : {}), ...(pushes.length > 0 ? { pushes } : {}), cells: [...cells.values()], hits, misses: foes.filter((m) => !reached.has(m)) };
}

/**
 * スキルのボタンに付ける印。ねらい目（skillOpening）が先で、そうでなければ、今すぐ使えて見えている敵に当たるとき "hit"。付けないなら null。
 * @param {GameState} state
 * @param {number} slot
 * @returns {"prey" | "pinned" | "synergy" | "hit" | null}
 */
export function skillSign(state, slot) {
  if (isArtSlot(state, slot)) return null; // 受付中の大技は、ボタンの側で光らせる（GD 249.5）
  const opening = skillOpening(state, slot);
  if (opening) return opening;
  return state.player.skills[slot]?.cd === 0 && skillReach(state, slot).hits.length > 0 ? "hit" : null;
}

/**
 * スキルの効果が届くマス（盤面にうっすら出す範囲）。ranged・status は dir へまっすぐ range マスまで（壁と最初の敵で止まる）、
 * strike は dir の隣（踏み込む技は、詰めて届くマス）、area・daunt・buff は range 以内で見えている床（範囲 1 は角を越えられるマスだけ）、heal は自分、partyHeal は自分と仲間、summon は呼ぶ仲間、swap は届く仲間（仲間がいなければ移る先）、incite は指せる敵。
 * 向きが要るのに dir がなければ空。
 * @param {GameState} state
 * @param {number} slot
 * @param {Dir} [dir]
 * @returns {Point[]}
 */
export function skillArea(state, slot, dir) {
  const s = state.player.skills[slot];
  if (!s) return [];
  const skill = skillById(s.id);
  const p = state.player;
  const range = skill.range ?? 1;
  if (skillNeedsDir(s.id, state) && !isDir(dir)) return [];
  const sees = heroSight(state);
  const at = (/** @type {Point} */ c) => ({ x: c.x, y: c.y });
  switch (skill.kind) {
    case "strike": {
      if (skill.stepIn) return stepInPath(state, skill.stepIn, /** @type {Dir} */ (dir)).cells;
      const to = step(p, /** @type {Dir} */ (dir));
      return canStep(state.map, p, to) ? [to] : [];
    }
    case "ranged":
    case "status": {
      /** @type {Point[]} */
      const cells = [];
      let cur = at(p);
      for (let i = 0; i < range; i++) {
        const next = step(cur, /** @type {Dir} */ (dir));
        if (!canStep(state.map, cur, next)) break;
        cur = next;
        cells.push(cur);
        if (!skill.pierce && state.monsters.some((m) => covers(m, cur) && sees(m))) break;
      }
      return cells;
    }
    case "area":
    case "daunt":
    case "buff": {
      /** @type {Point[]} */
      const cells = [];
      for (let y = p.y - range; y <= p.y + range; y++) for (let x = p.x - range; x <= p.x + range; x++) {
        const c = { x, y };
        if (distance(p, c) === 0) { if (skill.kind === "buff") cells.push(c); continue; }
        if (!isWalkable(state.map, c)) continue;
        if (range > 1 ? sees(c) : canStep(state.map, p, c)) cells.push(c);
      }
      return cells;
    }
    case "dash": {
      const to = dashCell(state, range, /** @type {Dir} */ (dir));
      return to ? [to] : [];
    }
    case "swap": {
      const to = state.allies.length > 0 ? null : dashCell(state, skill.alone ?? 1, /** @type {Dir} */ (dir));
      return to ? [to] : swapFriends(state, slot).map(at);
    }
    case "incite":
      return inciteFoes(state, range).map(at);
    case "heal":
      return [at(p)];
    case "partyHeal":
      return [at(p), ...state.allies.map(at)];
    case "summon":
      return state.allies.filter((a) => distance(p, a) > range).map(at);
  }
  return [];
}
