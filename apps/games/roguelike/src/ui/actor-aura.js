// 駒にまとわせるオーラ（SS の炎・S ランクの金・大物の赤・エピックの赤・炎上の足元の炎・色違いのキラキラ）。盤面と fx-lab で共有する。描画のみ。
import { sizeOf } from "../core/body.js";
import { auraOf, rankOf } from "../core/stats.js";
import { CROWN_AURA, MIGHTY_AURA } from "../data/board-view.js";
import { auraMotes, drawAuraGlow, drawCrown, drawMotes, hasAura, isCrowned, isMighty } from "./rank-aura.js";
import { burnPainter } from "./burn-aura.js";
import { drawStars, sparkleStars } from "./sparkle.js";
import { drawSsBack, drawSsFront } from "./ss-aura.js";

/** @typedef {import("./rank-aura.js").AuraStyle} AuraStyle */
/** @typedef {import("../core/body.js").Body & { id: number, species: string, shiny?: boolean, nushi?: boolean, elite?: boolean, home?: unknown, ivs: Readonly<import("../core/stats.js").Stats> }} Wearer */

/**
 * その時刻のオーラを描く道具を作る。踏み込みにも付いていく。
 * @param {CanvasRenderingContext2D} ctx
 * @param {number} cell 1 マスの大きさ
 * @param {number} scale 1 ドットの大きさ
 * @param {number} timeMs
 * @param {import("./fx.js").FxFrame | null} fx
 * @param {boolean} reduced 動きを減らす
 * @param {import("./ss-aura.js").Quality} quality 「戦闘演出」の設定（SS のオーラと炎上の炎に効く）
 */
export function auraPainter(ctx, cell, scale, timeMs, fx, reduced, quality) {
  /** @param {Wearer} m */
  const place = (m) => {
    const o = fx?.offsets[String(m.id)] ?? { x: 0, y: 0 };
    return { left: (m.x + o.x) * cell, top: (m.y + o.y) * cell, body: cell * sizeOf(m), dot: scale * sizeOf(m) };
  };
  return {
    /** 炎上の足元の炎（GD 262 章） */
    burn: burnPainter(ctx, cell, timeMs, fx, reduced, quality),
    /** 色違いのキラキラ @param {Wearer} m */
    shiny(m) {
      if (!m.shiny) return;
      const { left, top, body, dot } = place(m);
      drawStars(ctx, sparkleStars("shiny", m.id, timeMs, reduced), left, top, body, dot);
    },
    /**
     * SS の金色の炎（GD 191 章）、S ランクの金色のオーラ（GD 48 章）と、中ボス・大ボス・ぬしの赤いオーラ（GD 51 章。重なるときは両方）。back は体の後ろ、そうでなければ前に重ねる粒
     * @param {Wearer} m @param {import("./actor-draw.js").Figure} figure @param {boolean} back @param {AuraStyle} [style] 赤いオーラの代わり
     */
    rank(m, figure, back, style = MIGHTY_AURA) {
      const mighty = isMighty(m);
      const ranked = hasAura(m);
      if (!mighty && !ranked) return;
      const ss = auraOf(rankOf(m.ivs)) !== null;
      const { left, top, body, dot } = place(m);
      const crowned = isCrowned(m) && !(ss && quality === "off"); // ランク S の中ボスは、さらに派手に（GD 111 章）
      if (back) {
        if (crowned) drawCrown(ctx, left, top, body, dot, timeMs, reduced);
        if (mighty || !ss) drawAuraGlow(ctx, left, top, body, timeMs, reduced, mighty ? style : undefined);
        if (ss) drawSsBack(ctx, figure, timeMs, quality, reduced);
        return;
      }
      if (mighty) drawMotes(ctx, auraMotes(m.id, timeMs, reduced, style), left, top, body, dot, style);
      if (ss) drawSsFront(ctx, m.id, left, top, body, dot, timeMs, quality, reduced);
      else if (ranked) drawMotes(ctx, auraMotes(m.id, timeMs, reduced, crowned ? CROWN_AURA : undefined), left, top, body, dot);
    },
    /** エピックの赤いオーラ（GD 71 章。床のアイテムと、着けている者） @param {number} x @param {number} y @param {number} seed @param {boolean} back @param {AuraStyle} style */
    epic(x, y, seed, back, style) {
      if (back) drawAuraGlow(ctx, x * cell, y * cell, cell, timeMs, reduced, style);
      else drawMotes(ctx, auraMotes(seed, timeMs, reduced, style), x * cell, y * cell, cell, scale, style);
    },
  };
}
