// 実績の段階の印（GD 233 章）: 名前の横に出す金色の「神」。色だけに頼らず文字で分かる。描画のみ。
import { ACHIEVEMENT_TEXT } from "../data/achievements.js";
import { TIER_BADGE as B } from "../data/achievement-look.js";

/** 段階の印。段階のない実績なら空 @param {import("../data/achievements.js").Achievement["tier"]} tier @returns {HTMLElement[]} */
export function tierBadge(tier) {
  if (!tier) return [];
  const badge = document.createElement("span");
  badge.dataset.tier = tier;
  badge.textContent = ACHIEVEMENT_TEXT.tiers[tier];
  Object.assign(badge.style, {
    padding: B.padding, color: B.color, background: B.background, border: B.border, borderRadius: B.radius,
    fontSize: B.fontSize, fontWeight: "bold", lineHeight: B.lineHeight, whiteSpace: "nowrap",
  });
  // 名前の行と同じ高さの入れ物の中央に置く。名前の文字の大きさが違っても中心がそろい、行の高さは変わらない
  const holder = document.createElement("span");
  Object.assign(holder.style, { display: "inline-flex", alignItems: "center", height: "1lh", marginLeft: B.gap, verticalAlign: "top" });
  holder.append(badge);
  return [holder];
}
