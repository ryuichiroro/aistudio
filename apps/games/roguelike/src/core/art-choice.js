// 大技の見せ方（GD 249.5）: 受付中の専用技のボタンを大技として扱うための、行動・敵のメニュー・盤面に出す範囲。使えるかの判定は hero-arts.js の artAim。
import { DIRECTIONS, step } from "@kit/grid";
import { ART_TEXT } from "../data/hero-arts.js";
import { heroKit } from "../data/heroes.js";
import { artAim, artNeedsDir, artOf, artWait, isArtSlot } from "./hero-arts.js";
import { canReach, distance } from "./body.js";
import { allyMayHit } from "./combo.js";
import { unitName } from "./unit-name.js";
import { directionsToward } from "./command.js";
import { aimable } from "./midboss-guard.js";
import { canStep } from "./map.js";
import { heroSight } from "./vision.js";

/** @typedef {import("./reduce.js").GameState} GameState */
/** @typedef {import("@kit/grid").Dir} Dir */

/** slot 番目の技を使う行動。受付中なら大技を出す @param {GameState} state @param {number} slot @param {{ dir?: Dir, target?: "player" | number }} [aim] @returns {import("./reduce.js").Action} */
export function skillAction(state, slot, { dir, target } = {}) {
  if (isArtSlot(state, slot)) return { type: "art", dir, ...(typeof target === "number" ? { target } : {}) };
  return { type: "skill", slot, dir, target };
}

/**
 * 受付中の大技を、敵 m に使えるか（敵のメニューの 1 行）。受付中でなければ null。
 * @param {GameState} state
 * @param {number} slot
 * @param {import("./monster.js").Monster | undefined} m
 * @returns {import("./skill-choice.js").SkillChoice | null}
 */
export function artChoice(state, slot, m) {
  const art = isArtSlot(state, slot) ? artOf(state) : null;
  if (!art) return null;
  const base = { slot, id: art.id, cd: 0, dir: /** @type {Dir | undefined} */ (undefined) };
  const no = { ...base, ready: false, reason: /** @type {const} */ ("range"), note: whyNot(state, m) };
  const hits = (/** @type {Dir | undefined} */ dir) => { const aim = artAim(state, dir, m?.id); return aim?.why === null && (aim.foes.length === 0 || aim.foes.some((f) => f === m)); };
  if (!artNeedsDir(art)) return hits(undefined) ? { ...base, ready: true, reason: null, target: art.art?.kind === "gale" ? m?.id : undefined } : no;
  const dir = (m ? directionsToward(state.player, m) : []).find(hits);
  return dir ? { ...base, ready: true, reason: null, dir } : no;
}

/** 大技の待ちの間、専用技の下に出す大技の行（残りのターン数だけ。待ちでなければ空） @param {GameState} state @param {number} slot @returns {import("./skill-choice.js").SkillChoice[]} */
export function waitingArt(state, slot) {
  const art = artOf(state), cd = artWait(state);
  if (!art || cd === 0 || state.player.skills[slot].id !== heroKit(state.hero)?.skill.id) return [];
  return [{ slot: -1, id: art.id, cd, dir: undefined, ready: false, reason: "cooldown" }];
}

/** 受付中の大技を、敵 m に使えない理由（メニューに出す短い文） @param {GameState} state @param {import("./monster.js").Monster | undefined} m @returns {string | undefined} */
function whyNot(state, m) {
  const T = ART_TEXT.menu;
  if (!m) return undefined;
  switch (artOf(state)?.art?.kind) {
    case "strike": case "around":
      return distance(state.player, m) > 1 ? T.apart : undefined;
    case "gale": {
      const ally = state.allies.find((a) => a.id === state.encore?.ally);
      if (!ally) return T.noSwap;
      if (distance(ally, m) > 1 || !canReach(state.map, ally, m)) return T.notBeside(unitName(state, ally));
      return allyMayHit(m) ? undefined : T.held;
    }
    case "hunt":
      if (m.id !== state.encore?.foe) return T.notQuarry;
      return allyMayHit(m) ? T.noAlly : T.held;
    default:
      return undefined;
  }
}

/**
 * 受付中の大技の、届くマスと当たる敵（向きを選んでいる間と、敵のメニューで出す）。
 * @param {GameState} state
 * @param {Dir} [dir] 省くと 8 方向のどれか
 * @returns {import("./skill-choice.js").SkillReach}
 */
export function artReach(state, dir) {
  const p = state.player;
  const art = artOf(state);
  const dirs = dir ? [dir] : DIRECTIONS;
  const reached = new Set(art && artNeedsDir(art) ? dirs.flatMap((d) => artAim(state, d)?.foes ?? []) : artAim(state)?.foes ?? []);
  const foes = state.monsters.filter((m) => aimable(m) && heroSight(state)(m));
  return { cells: dirs.map((d) => step(p, d)).filter((c) => canStep(state.map, p, c)), hits: foes.filter((m) => reached.has(m)), misses: foes.filter((m) => !reached.has(m)) };
}
