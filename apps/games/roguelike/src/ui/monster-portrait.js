import { auraOf, rankOf } from "../core/stats.js";
import { PORTRAIT_MARGIN, PORTRAIT_TOP_ROOM } from "../data/ss-aura.js";
import { NUSHI_PAD } from "../data/nushi-look.js";
import { SPRITE_SIZE } from "../data/sprites/index.js";
import { THEME } from "../data/view.js";
import { monsterLook } from "./nushi-look.js";
import { cardGlow } from "./rank-aura.js";
import { withSparkle } from "./sparkle.js";
import { makePixelated, spriteCanvas } from "./sprite-cache.js";
import { withSsAura } from "./ss-aura-dom.js";

/**
 * 倍率だけで大きさが決まる絵の枠を作る。体はどの個体も 16 ドット分 × 倍率で、枠の中央の同じ場所に描く（32 ドットの大物は 1 ドットを半分にする）。
 * ぬしの角・炎・輪・キラキラは枠に重ねた層で、並びに影響しない。枠からのはみ出しは、上だけ少し残して切る（カードの枠の中に収まる）。
 * @param {{ species: string, shiny?: boolean, nushi?: boolean, elite?: boolean }} monster
 * @param {number} scale
 * @param {{ silhouette?: boolean, aura?: import("../core/stats.js").AuraKind | null, sparkle?: boolean, glow?: string }} [effects]
 */
export function monsterPortrait(monster, scale, { silhouette = false, aura = null, sparkle = false, glow = "" } = {}) {
  const { frames: [rows], palette, padded } = monsterLook(monster);
  const colors = silhouette ? Object.fromEntries(Object.entries(palette).map(([key, color]) => [key, color === null ? null : THEME.border])) : palette;
  const source = spriteCanvas(rows, colors, 1);
  const dot = scale / Math.max(1, Math.round(rows.length / SPRITE_SIZE)); // 絵の 1 ドットの大きさ
  const pad = padded ? NUSHI_PAD : { side: 0, top: 0 }; // ぬしの絵は、体のまわりに角の余白がある
  const picture = document.createElement("canvas");
  picture.width = Math.round([...rows[0]].length * dot);
  picture.height = Math.round(rows.length * dot);
  const ctx = /** @type {CanvasRenderingContext2D} */ (picture.getContext("2d"));
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(source, 0, 0, picture.width, picture.height);
  Object.assign(picture.style, { display: "block", filter: glow });
  makePixelated(picture);

  const frame = document.createElement("span");
  frame.dataset.monsterPortrait = "";
  frame.ariaHidden = "true";
  const side = `${(SPRITE_SIZE + PORTRAIT_MARGIN * 2) * scale}px`;
  Object.assign(frame.style, {
    display: "block", flex: "none", width: side, height: side, position: "relative",
    background: THEME.portraitBackground, borderRadius: `${THEME.radius}px`,
  });
  const art = document.createElement("span");
  Object.assign(art.style, { position: "absolute", inset: "0", pointerEvents: "none", clipPath: `inset(${-Math.min(scale, PORTRAIT_TOP_ROOM)}px 0 0 0)` });
  const figure = withSparkle(withSsAura(picture, aura, rows, palette), sparkle ? "shiny" : null);
  Object.assign(figure.style, { position: "absolute", left: `${PORTRAIT_MARGIN * scale - pad.side * dot}px`, top: `${PORTRAIT_MARGIN * scale - pad.top * dot}px` });
  art.append(figure);
  frame.append(art);
  return frame;
}

/** 冒険中やストックの仲間の絵。個体のランクと姿から重ねる光を決める。
 * @param {import("../core/monster.js").Ally} ally @param {number} scale */
export function allyPortrait(ally, scale) {
  return monsterPortrait(ally, scale, { aura: auraOf(rankOf(ally.ivs)), sparkle: ally.shiny, glow: cardGlow(ally, scale) });
}
