import { auraOf, rankOf } from "../core/stats.js";
import { PORTRAIT_MARGIN } from "../data/ss-aura.js";
import { SPRITE_SIZE } from "../data/sprites/index.js";
import { THEME } from "../data/view.js";
import { monsterLook } from "./nushi-look.js";
import { cardGlow } from "./rank-aura.js";
import { withSparkle } from "./sparkle.js";
import { makePixelated, spriteCanvas } from "./sprite-cache.js";
import { withSsAura } from "./ss-aura-dom.js";

/**
 * 倍率ごとに固定した絵の枠を作る。絵とオーラは枠の中で重ね、はみ出した光を切る。
 * @param {{ species: string, shiny?: boolean, nushi?: boolean }} monster
 * @param {number} scale
 * @param {{ silhouette?: boolean, aura?: import("../core/stats.js").AuraKind | null, sparkle?: boolean, glow?: string }} [effects]
 */
export function monsterPortrait(monster, scale, { silhouette = false, aura = null, sparkle = false, glow = "" } = {}) {
  const { frames: [rows], palette } = monsterLook(monster);
  const colors = silhouette ? Object.fromEntries(Object.entries(palette).map(([key, color]) => [key, color === null ? null : THEME.border])) : palette;
  const source = spriteCanvas(rows, colors, 1);
  const fit = SPRITE_SIZE * scale / Math.max(source.width, source.height);
  const picture = document.createElement("canvas");
  picture.width = Math.round(source.width * fit);
  picture.height = Math.round(source.height * fit);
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
    display: "block", flex: "none", width: side, height: side, position: "relative", overflow: "hidden",
  });
  const art = document.createElement("span");
  Object.assign(art.style, { position: "absolute", inset: "0", display: "grid", placeItems: "center", pointerEvents: "none" });
  art.append(withSparkle(withSsAura(picture, aura, rows, palette), sparkle ? "shiny" : null));
  frame.append(art);
  return frame;
}

/** 冒険中やストックの仲間の絵。個体のランクと姿から重ねる光を決める。
 * @param {import("../core/monster.js").Ally} ally @param {number} scale */
export function allyPortrait(ally, scale) {
  return monsterPortrait(ally, scale, { aura: auraOf(rankOf(ally.ivs)), sparkle: ally.shiny, glow: cardGlow(ally, scale) });
}
