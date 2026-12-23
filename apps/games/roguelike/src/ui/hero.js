// 主人公の絵を選んで組み立てる（8 方向、待機・歩き・攻撃のコマ、武器の重ね絵）。DOM を使わない。
import { composeLayers, attachLayer, flipX } from "@kit/pixel";
import { PLAYER, WORN_GEAR, HERO_TIMING, HERO_FACING, IDLE_FRAME_MS } from "../data/sprites/index.js";
import { HELD_GEAR } from "../data/sprites/held-gear.js";
import { HERO_LOOK, heroArt } from "../data/hero-look.js";
import { ACTOR_SHADOW, defaultAnchors, flipAnchors } from "../data/actor-animation.js";

/** @typedef {import("@kit/pixel").Pixmap} Pixmap */
/** @typedef {import("@kit/pixel").Palette} Palette */
/** @typedef {import("@kit/grid").Dir} Dir */
/** @typedef {import("../data/sprites/index.js").HeroPose} HeroPose */
/** @typedef {Readonly<Record<"weapon" | "armor" | "accessory", string | null>>} Worn 枠 → 装備 id */
/** @typedef {{ x: number, y: number, movedAt: number }} HeroMotion 最後に見た位置と、動いた時刻（ミリ秒） */
/** @typedef {{ rows: Pixmap, palette: Palette, anchors: import("../data/actor-animation.js").Anchors }} HeroImage */

/** @type {Map<string, HeroImage>} */
const cache = new Map();

/**
 * 主人公の 1 コマに武器を重ねた絵。キャッシュは向き・コマ・姿と武器だけで引く。
 * 向きは HERO_FACING で描く向きと左右反転に変わる。
 * @param {Worn} equipment
 * @param {Dir} facing 8 方向
 * @param {HeroPose} pose
 * @param {number} index そのポーズの何コマ目か（0 から）
 * @param {import("../data/hero-look.js").HeroId} [look] 未指定はスプライト一覧用の P15 版
 * @returns {HeroImage}
 */
export function heroImage(equipment, facing, pose, index, look) {
  const key = [look, facing, pose, index, equipment.weapon].join("|");
  const hit = cache.get(key);
  if (hit) return hit;
  const { view, flip } = HERO_FACING[facing];
  if (look && view === "down" && pose === "idle") {
    const { shift, foldRow, weapon: { hand } } = heroArt(look);
    const front = frontIdle(heroPortrait(equipment, look), shift, foldRow, index);
    const image = { ...front, anchors: heroAnchors(front.rows, { x: hand.x + shift, y: hand.y + index }) };
    cache.set(key, image);
    return image;
  }
  const art = PLAYER.views[view];
  const weapon = WORN_GEAR[equipment.weapon ?? ""];
  const chosen = look && heroArt(look).frame(view, pose, index, !!weapon);
  /** @type {import("@kit/pixel").Layer[]} */
  const layers = [chosen || { rows: art.poses[pose][index], palette: PLAYER.palette }];
  const hand = chosen ? chosen.anchors.hand : art.anchors[pose][index].hand;
  if (weapon) {
    layers.push(chosen ? gearLayer(HELD_GEAR[equipment.weapon ?? ""], hand) : attachLayer(weapon.art, hand));
  }
  const image = composeLayers(layers);
  const anchors = heroAnchors(image.rows, hand);
  const out = flip ? { ...image, rows: flipX(image.rows), anchors: flipAnchors(anchors, image.rows[0].length) } : { ...image, anchors };
  cache.set(key, out);
  return out;
}

/** 足裏をマスの下端に揃えたあと、影の中心が床の高さに来るようにする。
 * @param {Pixmap} rows @param {import("@kit/grid").Point} hand */
function heroAnchors(rows, hand) {
  const anchors = defaultAnchors(rows);
  const bottom = rows.findLastIndex(row => /[^.]/u.test(row)) + 1;
  return { ...anchors, hand, foot: { ...anchors.foot, y: bottom - Math.round(rows.length * (1 - ACTOR_SHADOW.ground)) } };
}

/**
 * 正面の待機: 元の絵のまま、ほかのコマと同じ位置へ寄せる。2 コマ目は足を残して体を 1 ドット沈める。
 * @param {{ rows: Pixmap, palette: Palette }} portrait @param {number} shift 右へのドット数
 * @param {number} foldRow 沈むと隠れる行 @param {number} index
 * @returns {{ rows: Pixmap, palette: Palette }}
 */
function frontIdle({ rows, palette }, shift, foldRow, index) {
  const moved = rows.map((row) => (".".repeat(shift) + row).slice(0, row.length));
  return Object.freeze({ rows: index === 0 ? moved : [".".repeat(rows[0].length), ...moved.slice(0, foldRow), ...moved.slice(foldRow + 1)], palette });
}

/**
 * ステータスに表示する元の正面絵。武器を持つときだけ、手持ち品を武器に置き換える。
 * @param {Worn} equipment
 * @param {import("../data/hero-look.js").HeroId} [look]
 */
export function heroPortrait(equipment, look = HERO_LOOK.default) {
  const choice = heroArt(look);
  const weapon = HELD_GEAR[equipment.weapon ?? ""];
  if (!weapon) return choice.sprite;
  const { hand, firstRow, cutFrom } = choice.weapon;
  const rows = choice.sprite.rows.map((row, y) => {
    const cut = /** @type {readonly number[]} */ (cutFrom)[y - firstRow];
    return cut === undefined ? row : row.slice(0, cut).padEnd(row.length, ".");
  });
  const { palette } = choice.sprite;
  const grip = "grip" in choice.weapon ? [{ ...choice.weapon.grip, palette }] : [];
  return composeLayers([{ rows, palette }, ...grip, gearLayer(weapon, hand)]);
}

/** 武器の色記号を主人公と衝突しない範囲へ移し、表示する絵の基準ドット幅で重ねる。
 * @param {import("@kit/pixel").Attachment} art @param {import("@kit/pixel").Anchor} anchor
 * @param {number} [scale] */
export function gearLayer(art, anchor, scale = 1) {
  const layer = attachLayer(art, { ...anchor, x: 0, y: 0 });
  /** @param {string} c */
  const token = c => c === "." ? c : String.fromCharCode(0x100 + c.charCodeAt(0));
  const palette = Object.fromEntries(Object.entries(layer.palette).map(([c,v]) => [token(c),v]));
  const rows = layer.rows.flatMap(row => {
    const line = [...row].map(c => token(c).repeat(scale)).join("");
    return Array.from({ length: scale }, () => line);
  });
  return { rows, palette, x: anchor.x + (layer.x ?? 0) * scale, y: anchor.y + (layer.y ?? 0) * scale };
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
