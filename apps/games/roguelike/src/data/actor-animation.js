import { flipX, swapPalette } from "@kit/pixel";
import { COLOR } from "@kit/styles";

/** @typedef {import("@kit/pixel").Pixmap} Pixmap */
/** @typedef {import("@kit/pixel").Palette} Palette */
/** @typedef {import("@kit/grid").Point} Point */
/** @typedef {Readonly<Record<"head" | "hand" | "foot", Point>>} Anchors */
/** @typedef {{ rows: Pixmap, anchors: Anchors, durationMs: number }} ActorFrame */
/** @typedef {{ frames: readonly ActorFrame[], loop: boolean }} Clip */
/** @typedef {Readonly<Record<ClipName, Clip>>} Clips */
/** @typedef {{ rows: Pixmap, anchors?: Partial<Anchors>, durationMs?: number }} FrameArt */
/** @typedef {{ base: Palette, shiny?: Record<string, string>, nushi?: Record<string, string> }} PaletteVariants */

export const CLIP_TIMING = {
  idle: [500, 500], walk: [140, 140], attack: [70, 35, 35],
  hurt: [80, 75], sleep: [750, 750], fallen: [100, 280],
};
/** @typedef {keyof typeof CLIP_TIMING} ClipName */
export const FOUR_POSE_ATTACK = [45, 25, 35, 35];
export const WALK_MS = CLIP_TIMING.walk.reduce((sum, ms) => sum + ms, 0);

export const ACTOR_SHADOW = Object.freeze({
  color: COLOR.void, alpha: 0.32, ground: 7 / 8, mediumArtSize: 32,
  small: { width: 10, height: 4 }, medium: { width: 13, height: 5 }, large: { width: 26, height: 8 },
});

/** GD 179.4 の仮の付け位置。ぬしの余白は元絵の座標に足す。
 * @param {Pixmap} rows @param {{side: number, top: number}} [pad] @returns {Anchors} */
export function defaultAnchors(rows, pad = { side: 0, top: 0 }) {
  const h = rows.length - pad.top;
  const x = Math.floor([...rows[0]].length / 2);
  return {
    head: { x, y: pad.top + Math.floor(h / 4) },
    hand: { x, y: pad.top + Math.floor(h / 2) },
    foot: { x, y: pad.top + Math.floor(h * ACTOR_SHADOW.ground) },
  };
}

/** 左右反転した画像に付け位置を移す。 @param {Anchors} anchors @param {number} width @returns {Anchors} */
export function flipAnchors(anchors, width) {
  const mirror = (/** @type {Point} */ p) => ({ x: width - 1 - p.x, y: p.y });
  return { head: mirror(anchors.head), hand: mirror(anchors.hand), foot: mirror(anchors.foot) };
}

/** 専用コマがない区間は待機絵を使う。専用コマが 1 枚の攻撃は決めに使う。
 * @param {Record<"idle", readonly FrameArt[]> & Partial<Record<ClipName, readonly FrameArt[]>>} art
 * @param {{ flip?: boolean, pad?: {side: number, top: number} }} [options]
 * @returns {Clips} */
export function actorClips(art, { flip = false, pad } = {}) {
  /** @param {FrameArt} frame @returns {FrameArt} */
  const idlePose = frame => ({ rows: frame.rows, anchors: frame.anchors });
  const [still, next = still] = art.idle.slice(0, 2).map(idlePose);
  const attacks = art.attack ?? [];
  const poses = {
    idle: art.idle, walk: art.walk ?? [still, next],
    attack: attacks.length > 1 ? attacks : [still, attacks[0] ?? still, still],
    hurt: art.hurt ?? [still, next], sleep: art.sleep ?? [still, next],
    fallen: art.fallen?.length === 1 ? [art.fallen[0], art.fallen[0]] : art.fallen ?? [still, next],
  };
  /** @type {(name: ClipName) => Clip} */
  const clip = name => {
    const times = name === "attack" && attacks.length === 4 ? FOUR_POSE_ATTACK : CLIP_TIMING[name];
    const frames = times.map((ms, i) => {
      const { rows, anchors: given, durationMs = ms } = poses[name][Math.min(i, poses[name].length - 1)];
      if (!Number.isInteger(durationMs) || durationMs <= 0) throw new RangeError(`${name}: コマ時間は正の整数`);
      const anchors = { ...defaultAnchors(rows, pad), ...given };
      if (!flip) return { rows, anchors, durationMs };
      return { rows: flipX(rows), durationMs, anchors: flipAnchors(anchors, [...rows[0]].length) };
    });
    return { frames, loop: name === "idle" || name === "sleep" };
  };
  return { idle: clip("idle"), walk: clip("walk"), attack: clip("attack"), hurt: clip("hurt"), sleep: clip("sleep"), fallen: clip("fallen") };
}

/** コマごとの保持時間の累計で選ぶ。ループしない型は最後のコマを保持する。
 * @param {Clip} clip @param {number} elapsed @returns {ActorFrame} */
export function actorFrame(clip, elapsed) {
  let remaining = Math.max(0, elapsed);
  if (clip.loop) remaining %= clip.frames.reduce((ms, frame) => ms + frame.durationMs, 0);
  for (const frame of clip.frames) {
    if (remaining < frame.durationMs) return frame;
    remaining -= frame.durationMs;
  }
  return clip.frames[clip.frames.length - 1];
}

/** 不透明な色記号だけを差し替える。色違いを先に、ぬしの差分を後に適用する。
 * @param {PaletteVariants} variants @param {{shiny?: boolean, nushi?: boolean}} form @returns {Palette} */
export function paletteFor(variants, form) {
  const { base, shiny, nushi } = variants;
  const edits = { ...(form.shiny && shiny), ...(form.nushi && nushi) };
  const colors = Object.entries(edits).filter(([dot, color]) => dot !== "." && typeof base[dot] === "string" && typeof color === "string");
  return colors.length ? swapPalette(base, Object.fromEntries(colors)) : base;
}
