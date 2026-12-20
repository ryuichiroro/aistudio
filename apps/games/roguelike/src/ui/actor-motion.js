import { delta } from "@kit/grid";
import { actorClips, actorFrame, CLIP_TIMING, WALK_MS } from "../data/actor-animation.js";
import { NUSHI_PAD } from "../data/nushi-look.js";
import { MONSTER_SPRITES } from "../data/sprites/index.js";
import { VINNAGI_FORMS, VINNAGI_PALETTE } from "../data/sprites/vinnagi-trial.js";
import { heroImage, nextMotion } from "./hero.js";
import { monsterLook } from "./nushi-look.js";

/** @typedef {import("@kit/grid").Dir} Dir */
/** @typedef {import("../data/actor-animation.js").Clips} Clips */
/** @typedef {import("../data/actor-animation.js").ClipName} ClipName */
/** @typedef {{ elapsed: number, kind: "attack" | "hurt" | "fallen", direction?: import("@kit/grid").Point }} ActionPose */
/** @typedef {{ clips: Clips, palette: import("@kit/pixel").Palette, padded: boolean }} Animation */
/** @typedef {{ x: number, y: number, movedAt: number, facing: Dir }} Motion */
/** @type {Map<string, Animation>} */
const monsters = new Map();
/** @type {Map<string, Animation>} */
const heroes = new Map();

/** 斜めは縦を優先し、横は右向きの絵を反転して共用する。 @param {import("@kit/grid").Point} step */
function cardinal(step) {
  if (Math.abs(step.y) >= Math.abs(step.x)) return step.y < 0 ? "n" : "s";
  return step.x < 0 ? "w" : "e";
}

/** 元の正面絵と配色を使い、方向別の絵や専用コマがあれば読み替える。
 * @param {{ species: string, shiny?: boolean, nushi?: boolean, vinnagiForm?: number }} unit @param {Dir} [facing]
 * @returns {Animation} */
export function monsterAnimation(unit, facing = "s") {
  const trial = unit.vinnagiForm === undefined ? undefined : VINNAGI_FORMS[unit.vinnagiForm];
  if (trial) {
    const key = `vinnagi-trial/${unit.vinnagiForm}`;
    let animation = monsters.get(key);
    if (!animation) {
      animation = { clips: actorClips({ idle: [{ rows: trial }] }), palette: VINNAGI_PALETTE, padded: false };
      monsters.set(key, animation);
    }
    return animation;
  }
  const dir = cardinal(delta(facing));
  const wanted = dir === "w" ? "e" : dir;
  const view = MONSTER_SPRITES[unit.species].views?.[wanted] ? wanted : "s";
  const flip = dir === "w" && view === "e";
  const key = `${unit.species}/${view}/${flip}/${!!unit.shiny}/${!!unit.nushi}`;
  let animation = monsters.get(key);
  if (!animation) {
    const look = monsterLook(unit, view);
    const art = { idle: look.frames.map(rows => ({ rows })), ...look.clips };
    if (!art.attack && look.attack) art.attack = [{ rows: look.attack }];
    if (!art.fallen && look.down) art.fallen = [{ rows: look.down }];
    animation = { clips: actorClips(art, { flip, pad: look.padded ? NUSHI_PAD : undefined }), palette: look.palette, padded: look.padded };
    monsters.set(key, animation);
  }
  return animation;
}

/** 選んだ主人公と装備の全コマ。8 方向の組み立てと武器は heroImage を使う。
 * @param {import("./hero.js").Worn} equipment @param {Dir} facing @param {import("../data/hero-look.js").HeroLook} look
 * @returns {Animation} */
export function heroAnimation(equipment, facing, look) {
  const key = `${look}/${facing}/${equipment.weapon ?? ""}`;
  let animation = heroes.get(key);
  if (!animation) {
    const idle = [heroImage(equipment, facing, "idle", 0, look), heroImage(equipment, facing, "idle", 1, look)];
    const walk = [heroImage(equipment, facing, "walk", 0, look), heroImage(equipment, facing, "walk", 1, look)];
    const attack = [heroImage(equipment, facing, "attack", 0, look)];
    animation = { clips: actorClips({ idle, walk, attack }), palette: idle[0].palette, padded: false };
    heroes.set(key, animation);
  }
  return animation;
}

/** 描画上の向きと歩き始めを更新する。 @param {Motion | null} prev @param {import("@kit/grid").Point} at @param {number} now */
export function trackMotion(prev, at, now) {
  const motion = nextMotion(prev, at, now);
  const facing = prev && (at.x !== prev.x || at.y !== prev.y) ? cardinal({ x: at.x - prev.x, y: at.y - prev.y }) : prev?.facing ?? "s";
  return { ...motion, facing };
}

/** 盤面と試写で同じ優先順と時刻からコマを選ぶ。
 * @param {Animation} animation @param {number} now @param {number} movedAt @param {boolean} asleep @param {ActionPose} [action] */
export function chooseActorFrame(animation, now, movedAt, asleep, action) {
  if (action?.kind === "attack") return attackFrame(animation.clips.attack, action.elapsed);
  if (action) return actorFrame(animation.clips[action.kind], action.elapsed);
  if (asleep) return actorFrame(animation.clips.sleep, now);
  const elapsed = now - movedAt;
  if (elapsed < WALK_MS) return actorFrame(animation.clips.walk, elapsed);
  return actorFrame(animation.clips.idle, now);
}

/** 原画ごとの長さが違っても、決めは発射または命中の瞬間に出す。
 * @param {import("../data/actor-animation.js").Clip} clip @param {number} elapsed */
function attackFrame(clip, elapsed) {
  const [prep, contact, recover] = CLIP_TIMING.attack;
  const windup = clip.frames.slice(0, -2).reduce((ms, frame) => ms + frame.durationMs, 0);
  const [hit, end] = clip.frames.slice(-2);
  const time = elapsed < prep ? elapsed * windup / prep :
    elapsed < prep + contact ? windup + (elapsed - prep) * hit.durationMs / contact :
    windup + hit.durationMs + (elapsed - prep - contact) * end.durationMs / recover;
  return actorFrame(clip, time);
}

/** 攻撃ベクトルがあれば、モンスターの描画方向を決める。 @param {Dir} facing @param {ActionPose} [action] */
export function attackFacing(facing, action) {
  return action?.direction ? cardinal(action.direction) : facing;
}
