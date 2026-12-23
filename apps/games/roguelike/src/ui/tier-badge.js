// 実績の段階の印（GD 233 章）: 名前の横に出す金色の「神」。色だけに頼らず文字で分かる。描画のみ。
import { ACHIEVEMENT_TEXT, TIER_BADGE as B } from "../data/achievements.js";

/** 段階の印。段階のない実績なら空 @param {import("../data/achievements.js").Achievement["tier"]} tier @returns {HTMLElement[]} */
export function tierBadge(tier) {
  if (!tier) return [];
  const badge = document.createElement("span");
  badge.dataset.tier = tier;
  badge.textContent = ACHIEVEMENT_TEXT.tiers[tier];
  Object.assign(badge.style, {
    display: "inline-block", boxSizing: "border-box", marginLeft: B.gap, padding: B.padding, verticalAlign: "middle",
    color: B.color, background: B.background, borderRadius: B.radius, fontSize: B.fontSize, fontWeight: "bold", lineHeight: B.lineHeight, whiteSpace: "nowrap",
  });
  return [badge];
}
