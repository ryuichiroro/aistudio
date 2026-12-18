import { heroFrameArt } from "../data/sprites/hero-frames.js";
// 主人公の絵を選んで組み立てる（8 方向の向き、待機・歩き・攻撃のコマ、装備の重ね絵）。DOM を使わない。
import { composeLayers, attachLayer, flipX } from "@kit/pixel";
import { PLAYER, WORN_GEAR, HERO_TIMING, HERO_FACING, IDLE_FRAME_MS } from "../data/sprites/index.js";

/** @typedef {import("@kit/pixel").Pixmap} Pixmap */
/** @typedef {import("@kit/pixel").Palette} Palette */
/** @typedef {import("@kit/grid").Dir} Dir */
/** @typedef {import("../data/sprites/index.js").HeroPose} HeroPose */
/** @typedef {Readonly<Record<"weapon" | "armor" | "accessory", string | null>>} Worn 枠 → 装備 id */
/** @typedef {{ x: number, y: number, movedAt: number }} HeroMotion 最後に見た位置と、動いた時刻（ミリ秒） */

/** 重ねる順（後ほど上）。武器がいちばん上 */
const LAYER_ORDER = /** @type {const} */ (["armor", "accessory", "weapon"]);

/** @type {Map<string, { rows: Pixmap, palette: Palette }>} */
const cache = new Map();

/**
 * 主人公の 1 コマに装備を重ねた絵。同じ組み合わせには同じオブジェクトを返す（描画のキャッシュが効く）。
 * 向きは HERO_FACING で描く向きと左右反転に変わる。重ね絵の無い装備は無視する。
 * @param {Worn} equipment
 * @param {Dir} facing 8 方向
 * @param {HeroPose} pose
 * @param {number} index そのポーズの何コマ目か（0 から）
 * @param {import("../data/hero-look.js").HeroLook} [look] 未指定は開発用の旧版
 * @returns {{ rows: Pixmap, palette: Palette }}
 */
export function heroImage(equipment, facing, pose, index, look) {
  const key = [look, facing, pose, index, ...LAYER_ORDER.map((s) => equipment[s] ?? "")].join("|");
  const hit = cache.get(key);
  if (hit) return hit;
  const { view, flip } = HERO_FACING[facing];
  const art = PLAYER.views[view];
  const hd = look && heroFrameArt(look,view,pose,index,!!equipment.weapon);
  /** @type {import("../data/sprites/index.js").HeroAnchors} */
  const anchors = hd ? hd.anchors : art.anchors[pose][index];
  /** @type {import("@kit/pixel").Layer[]} */
  const layers = [hd || { rows: art.poses[pose][index], palette: PLAYER.palette }];
  for (const slot of LAYER_ORDER) {
    const worn = WORN_GEAR[equipment[slot] ?? ""];
    if (!worn) continue;
    const anchor = anchors[worn.anchor];
    layers.push(hd ? gearLayer(worn.art,anchor) : attachLayer(worn.art,anchor));
  }
  const image = composeLayers(layers);
  const out = flip ? Object.freeze({ rows: flipX(image.rows), palette: image.palette }) : image;
  cache.set(key, out);
  return out;
}

/** 装備のドットを2倍にし、主人公の色と衝突しない記号に移す。
 * @param {import("@kit/pixel").Attachment} art @param {import("@kit/pixel").Anchor} anchor */
export function gearLayer(art, anchor) {
  const layer = attachLayer(art, { ...anchor, x: 0, y: 0 });
  /** @param {string} c */
  const token = c => c === "." ? c : String.fromCharCode(0x100 + c.charCodeAt(0));
  const palette = Object.fromEntries(Object.entries(layer.palette).map(([c,v]) => [token(c),v]));
  const rows = layer.rows.flatMap(row => {
    const line = [...row].map(c => token(c).repeat(2)).join("");
    return [line,line];
  });
  return { rows, palette, x: anchor.x + (layer.x ?? 0)*2, y: anchor.y + (layer.y ?? 0)*2 };
}

/**
 * 位置の変化から動いた時刻を更新する（歩きのコマを見せるため）。
 * @param {HeroMotion | null} prev 初回は null（止まっている）
 * @param {{ x: number, y: number }} at 今の位置
 * @param {number} timeMs
 * @returns {HeroMotion}
 */
export function nextMotion(prev, at, timeMs) {
  if (!prev) return { x: at.x, y: at.y, movedAt: -Infinity };
  const moved = at.x !== prev.x || at.y !== prev.y;
  return { x: at.x, y: at.y, movedAt: moved ? timeMs : prev.movedAt };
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
  return { pose, index: Math.floor(Math.max(0, timeMs) / frameMs) % PLAYER.views.side.poses[pose].length };
}
