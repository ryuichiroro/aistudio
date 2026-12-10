// 主人公の絵を選んで組み立てる（待機・歩き・攻撃のコマ、左右の向き、装備の重ね絵）。DOM を使わない。
import { composeLayers, attachLayer, flipX } from "@kit/pixel";
import { PLAYER, WORN_GEAR, HERO_TIMING, IDLE_FRAME_MS } from "../data/sprites/index.js";

/** @typedef {import("@kit/pixel").Pixmap} Pixmap */
/** @typedef {import("@kit/pixel").Palette} Palette */
/** @typedef {import("../data/sprites/index.js").HeroPose} HeroPose */
/** @typedef {"left" | "right"} Facing */
/** @typedef {Readonly<Record<"weapon" | "armor" | "accessory", string | null>>} Worn 枠 → 装備 id */
/** @typedef {{ x: number, y: number, facing: Facing, movedAt: number }} HeroMotion 最後に見た位置・向き・動いた時刻（ミリ秒） */

/** 重ねる順（後ほど上）。武器がいちばん上 */
const LAYER_ORDER = /** @type {const} */ (["armor", "accessory", "weapon"]);

/** @type {Map<string, { rows: Pixmap, palette: Palette }>} */
const cache = new Map();

/**
 * 主人公の 1 コマに装備を重ねた絵。同じ組み合わせには同じオブジェクトを返す（描画のキャッシュが効く）。
 * 重ね絵の無い装備は無視する。
 * @param {Worn} equipment
 * @param {HeroPose} pose
 * @param {number} index そのポーズの何コマ目か（0 から）
 * @param {Facing} facing 左向きは左右反転
 * @returns {{ rows: Pixmap, palette: Palette }}
 */
export function heroImage(equipment, pose, index, facing) {
  const key = [pose, index, facing, ...LAYER_ORDER.map((s) => equipment[s] ?? "")].join("|");
  const hit = cache.get(key);
  if (hit) return hit;
  const anchors = PLAYER.anchors[pose][index];
  /** @type {import("@kit/pixel").Layer[]} */
  const layers = [{ rows: PLAYER.poses[pose][index], palette: PLAYER.palette }];
  for (const slot of LAYER_ORDER) {
    const worn = WORN_GEAR[equipment[slot] ?? ""];
    if (worn) layers.push(attachLayer(worn.art, anchors[worn.anchor]));
  }
  const image = composeLayers(layers);
  const out = facing === "left" ? Object.freeze({ rows: flipX(image.rows), palette: image.palette }) : image;
  cache.set(key, out);
  return out;
}

/**
 * 位置の変化から向きと動いた時刻を更新する。攻撃の踏み込み（attackDx の符号）があればその向きを優先する。
 * @param {HeroMotion | null} prev 初回は null（右向き・止まっている）
 * @param {{ x: number, y: number }} at 今の位置
 * @param {number} timeMs
 * @param {number} attackDx 攻撃の踏み込みの横向き（無ければ 0）
 * @returns {HeroMotion}
 */
export function nextMotion(prev, at, timeMs, attackDx) {
  if (!prev) return { x: at.x, y: at.y, facing: "right", movedAt: -Infinity };
  const dx = attackDx !== 0 ? attackDx : at.x - prev.x;
  const facing = dx > 0 ? "right" : dx < 0 ? "left" : prev.facing;
  const moved = at.x !== prev.x || at.y !== prev.y;
  return { x: at.x, y: at.y, facing, movedAt: moved ? timeMs : prev.movedAt };
}

/**
 * その時刻に見せるポーズとコマ。攻撃中は攻撃、動いた直後は歩き、ほかは待機。
 * @param {HeroMotion} motion
 * @param {number} timeMs
 * @param {boolean} attacking
 * @returns {{ pose: HeroPose, index: number }}
 */
export function heroFrame(motion, timeMs, attacking) {
  if (attacking) return { pose: "attack", index: 0 };
  const walking = timeMs - motion.movedAt < HERO_TIMING.walkHoldMs;
  const pose = walking ? "walk" : "idle";
  const frameMs = walking ? HERO_TIMING.walkFrameMs : IDLE_FRAME_MS;
  return { pose, index: Math.floor(Math.max(0, timeMs) / frameMs) % PLAYER.poses[pose].length };
}
