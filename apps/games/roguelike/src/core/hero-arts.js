// 主人公の大技（GD 249.5）: 覚える Lv と選択、専用技のあとの受付（state.encore）、使えるかの判定と効果。値は data/hero-arts.js。大技の項目（arts）のない主人公と、主人公の指定がない冒険では何も起きない。
import { createRng } from "@kit/rng";
import { isDir, step } from "@kit/grid";
import { ART_RULES, ART_TEXT } from "../data/hero-arts.js";
import { heroKit } from "../data/heroes.js";
import { MESSAGES } from "../data/messages.js";
import { skillById } from "../data/skills.js";
import { startBeat, tickBeat } from "./beat.js";
import { canReach, covers, distance } from "./body.js";
import { allyMayHit } from "./combo.js";
import { allyPower, playerPower } from "./effective.js";
import { cooldownOf } from "./gear-effects.js";
import { heroName } from "./hero-name.js";
import { spendGale } from "./hero-swap.js";
import { afterSkill, beforeSkill } from "./hero-synergy.js";
import { pushEvent, pushLog } from "./log.js";
import { canStep } from "./map.js";
import { strikeWith } from "./skill-strike.js";
import { unitName } from "./unit-name.js";
import { heroSight } from "./vision.js";

/** @typedef {import("./reduce.js").GameState} GameState */
/** @typedef {import("./monster.js").Monster} Monster */
/** @typedef {import("./monster.js").Ally} Ally */
/** @typedef {import("@kit/grid").Dir} Dir */
/** @typedef {Readonly<import("../data/skills.js").Skill>} Skill */
/** 選ぶのを待っている大技。level は上がった先 @typedef {{ level: number, options: string[] }} ArtChoice */
/** 大技の受付。until はこのターンまで出せる。ally は追い風で入れ替わった仲間、foe はけしかけた敵の id @typedef {Readonly<{ until: number, ally?: number, foe?: number }>} Encore */
/** 若葉の息吹の残りの回数と、1 回の回復（最大 HP の割合） @typedef {Readonly<{ turns: number, rate: number }>} Breath */

/** 大技を選ぶ Lv。シードだけで決まり、冒険の乱数は進めない @param {number} seed @returns {number} */
export const artLevel = (seed) => createRng((seed ^ ART_RULES.salt) >>> 0).int(ART_RULES.from, ART_RULES.to);

/** level に上がった主人公に、大技の選択を出す（まだ覚えておらず、選ぶ Lv になっているときだけ） @param {GameState} draft @param {number} level */
export function offerArt(draft, level) {
  const arts = heroKit(draft.hero)?.arts;
  if (!arts || draft.player.art || draft.artChoice || level < artLevel(draft.seed)) return;
  draft.artChoice = { level, options: arts.map((a) => a.skill.id) };
}

/** index 番目の大技を覚える @param {GameState} draft @param {number} index */
export function pickArt(draft, index) {
  const id = draft.artChoice?.options[index];
  if (!id) return;
  delete draft.artChoice;
  draft.player.art = id;
  pushLog(draft, ART_TEXT.learned(heroName(draft), skillById(id).name));
}

/** 覚えている大技（なければ null） @param {Pick<GameState, "player">} state @returns {Skill | null} */
export const artOf = ({ player }) => (player.art ? skillById(player.art) : null);

/** 大技の受付の残りのターン数（受付中でなければ 0） @param {Pick<GameState, "encore" | "turn" | "player">} state @returns {number} */
export const encoreLeft = ({ encore, turn, player }) => (encore && player.art ? Math.max(0, encore.until - turn + 1) : 0);

/** 大技がまた使えるまでの残りのターン数（待ちでなければ 0） @param {Pick<GameState, "player">} state @returns {number} */
export const artWait = ({ player }) => (player.art ? player.artCd ?? 0 : 0);

/** 大技を使ったあとの待ち。ふつうの技と同じ短縮（集中・時縮めの指輪）を入れる @param {object} player @param {Skill} art @returns {number} */
export const artCooldown = (player, art) => cooldownOf(player, art.cooldown, art.steady, art.kind);

/** slot 番目の技のボタンが、今は大技になっているか（受付中で、大技の待ちも明けている） @param {GameState} state @param {number} slot @returns {boolean} */
export const isArtSlot = (state, slot) => encoreLeft(state) > 0 && artWait(state) === 0 && state.player.skills[slot]?.id === heroKit(state.hero)?.skill.id;

/**
 * 専用技を使ったので、次のターンから大技を受け付ける（大技を覚えているときだけ）。
 * @param {GameState} draft
 * @param {Skill} skill 使った技
 * @param {readonly object[]} targets
 */
export function openEncore(draft, skill, targets) {
  const art = artOf(draft);
  if (!art || skill.id !== heroKit(draft.hero)?.skill.id) return;
  const ally = draft.allies.find((a) => a === targets[0]);
  const foe = skill.kind === "incite" ? /** @type {Monster} */ (targets[0]) : undefined;
  draft.encore = { until: draft.turn + ART_RULES.window, ...(ally ? { ally: ally.id } : {}), ...(foe ? { foe: foe.id } : {}) };
  const wait = artWait(draft); // このターンの終わりにも 1 減る
  if (wait <= 1) pushLog(draft, ART_TEXT.opened(skill.name, art.name));
  else if (wait <= ART_RULES.window) pushLog(draft, ART_TEXT.openedLater(skill.name, art.name, wait - 1));
}

/** 大技を使うときに向きを選ぶか @param {Skill} art @returns {boolean} */
export const artNeedsDir = (art) => art.art?.kind === "strike";

/** 風の連撃で選べる敵: 入れ替わった仲間の隣にいて、仲間が攻撃してよいもの @param {GameState} state @returns {Monster[]} */
export function chainFoes(state) {
  const ally = state.allies.find((a) => a.id === state.encore?.ally);
  return ally ? state.monsters.filter((m) => m.hp > 0 && allyMayHit(m) && distance(ally, m) === 1 && canReach(state.map, ally, m)) : [];
}

/** 狩りの号令に加わる仲間（隊列の順） @param {GameState} state @returns {Ally[]} */
const hunters = (state) => state.allies.filter((a) => a.hp > 0 && a.ail.sleep <= 0);

/** 大技の相手。why は使えない理由（使えるなら null） @typedef {{ foes: Monster[], why: string | null }} ArtAim */

/**
 * 今、大技を使ったときの相手と、使えない理由。受付中でないか、大技の待ちの間か、向きや敵をまだ選んでいなければ null。
 * @param {GameState} state
 * @param {Dir} [dir] 向きを選ぶ大技の向き
 * @param {number} [target] 敵を選ぶ大技で選んだ敵の id（候補が 1 体なら省ける）
 * @returns {ArtAim | null}
 */
export function artAim(state, dir, target) {
  const art = artOf(state);
  if (!art || encoreLeft(state) === 0 || artWait(state) > 0) return null;
  const p = state.player;
  /** @param {Monster[]} foes @param {string} why @returns {ArtAim} */
  const aim = (foes, why) => ({ foes, why: foes.length > 0 ? null : why });
  switch (art.art?.kind) {
    case "strike": {
      if (!isDir(dir)) return null;
      const to = step(p, dir);
      return aim(canStep(state.map, p, to) ? state.monsters.filter(heroSight(state)).filter((m) => covers(m, to)) : [], MESSAGES.skillNoTarget(art.name));
    }
    case "around":
      return aim(state.monsters.filter(heroSight(state)).filter((m) => distance(p, m) <= 1 && canReach(state.map, p, m)), ART_TEXT.aroundNone(art.name));
    case "gale": {
      const ally = state.allies.find((a) => a.id === state.encore?.ally);
      if (!ally) return aim([], ART_TEXT.galeAlone(art.name));
      const foes = chainFoes(state);
      if (foes.length > 1 && target === undefined) return null;
      return aim(target === undefined ? foes : foes.filter((m) => m.id === target), ART_TEXT.galeNone(unitName(state, ally)));
    }
    case "hunt": {
      const foe = state.monsters.find((m) => m.id === state.encore?.foe);
      if (!foe) return aim([], ART_TEXT.huntGone(art.name));
      if (!allyMayHit(foe)) return aim([], ART_TEXT.huntHeld(unitName(state, foe)));
      return aim(hunters(state).length > 0 ? [foe] : [], ART_TEXT.huntAlone(art.name));
    }
    default:
      return { foes: [], why: null };
  }
}

/**
 * 大技を使う（artAim が使えると答えたときだけ呼ぶ）。受付は終わり、大技の待ちが始まる。技つなぎ・癒やしの高ぶり・会心の呼吸は、ふつうの技と同じ関数で効かせる。
 * @param {GameState} draft
 * @param {import("@kit/rng").Rng} rng
 * @param {Dir} [dir]
 * @param {number} [target]
 */
export function useArt(draft, rng, dir, target) {
  const art = /** @type {Skill} */ (artOf(draft));
  const { foes } = /** @type {ArtAim} */ (artAim(draft, dir, target));
  const ally = draft.allies.find((a) => a.id === draft.encore?.ally);
  const p = draft.player;
  delete draft.encore;
  p.artCd = artCooldown(p, art);
  const own = art.art?.kind === "hunt" ? { ...art, kind: /** @type {const} */ ("incite") } : art; // 仲間だけが打つので、主人公の攻撃の技には数えない
  const plan = beforeSkill(draft, own, foes);
  perform(draft, rng, art, foes, ally);
  afterSkill(draft, own, foes, plan);
}

/** 大技の効果を出す @param {GameState} draft @param {import("@kit/rng").Rng} rng @param {Skill} art @param {Monster[]} foes @param {Ally} [ally] 追い風の仲間 */
function perform(draft, rng, art, foes, ally) {
  const p = draft.player;
  pushLog(draft, MESSAGES.skillUsed(heroName(draft), art.name));
  pushEvent(draft, { kind: "skill", at: { x: p.x, y: p.y }, unit: "player", skill: art.id });
  switch (art.art?.kind) {
    case "strike": case "around": {
      const targets = new Set(foes);
      for (const m of foes) if (draft.status === "playing" && draft.monsters.includes(m)) strikeWith(draft, rng, p, m, art, false, targets);
      return;
    }
    case "gale":
      strikeWith(draft, rng, p, foes[0], art, false);
      if (ally && ally.ail.sleep <= 0) follow(draft, rng, ally, foes[0], { ...art, power: art.art.ally });
      return;
    case "hunt":
      for (const a of hunters(draft)) follow(draft, rng, a, foes[0], art);
      return;
    case "breath":
      draft.breath = { turns: art.turns ?? 1, rate: art.power ?? 0 };
      pushLog(draft, ART_TEXT.breath(art.name, art.turns ?? 1));
      return;
    case "beat": {
      const { rate = 1 } = art.art;
      for (const unit of [p, ...draft.allies]) {
        startBeat(unit, rate, art.turns ?? 1);
        pushEvent(draft, { kind: "effect", at: { x: unit.x, y: unit.y }, effect: "boost" });
      }
      pushLog(draft, ART_TEXT.beat(rate, art.turns ?? 1));
    }
  }
}

/** 仲間 1 体が、その場から foe を打つ。ふだんの行動とは別で、位置は変えない。相手が倒れたか、攻撃してはいけなくなっていれば出さない @param {GameState} draft @param {import("@kit/rng").Rng} rng @param {Ally} ally @param {Monster} foe @param {Skill} skill */
function follow(draft, rng, ally, foe, skill) {
  if (draft.status !== "playing" || !draft.allies.includes(ally) || !draft.monsters.includes(foe) || foe.hp <= 0 || !allyMayHit(foe)) return;
  strikeWith(draft, rng, ally, foe, skill, false);
  spendGale(ally);
}

/** ターンの終わり: 息吹の回復、鼓動の残り、受付の期限（毒のあとに呼ぶ） @param {GameState} draft */
export function tickArts(draft) {
  if (draft.status === "playing") breathe(draft);
  if (tickBeat(draft)) pushLog(draft, ART_TEXT.beatEnd);
  if (draft.encore && draft.turn > draft.encore.until) delete draft.encore;
}

/** 息吹の 1 回分: 自分と生きている仲間全員を回復する @param {GameState} draft */
function breathe(draft) {
  const { breath } = draft;
  if (!breath) return;
  let healed = false;
  for (const unit of [draft.player, ...draft.allies]) {
    const max = unit === draft.player ? playerPower(draft).hp : allyPower(/** @type {Ally} */ (unit)).hp;
    const amount = unit.hp > 0 ? Math.min(max - unit.hp, Math.max(1, Math.floor(max * breath.rate))) : 0;
    if (amount <= 0) continue;
    unit.hp += amount;
    healed = true;
    pushEvent(draft, { kind: "heal", unit: unit === draft.player ? "player" : /** @type {Ally} */ (unit).id, amount });
  }
  const art = heroKit(draft.hero)?.arts.find((a) => a.skill.art?.kind === "breath");
  if (healed && art) pushLog(draft, ART_TEXT.breathed(art.skill.name));
  if (breath.turns > 1) draft.breath = { ...breath, turns: breath.turns - 1 };
  else delete draft.breath;
}
