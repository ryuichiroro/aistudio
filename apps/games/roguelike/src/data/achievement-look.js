// 実績の見た目の値（GD 197・233・239 章）: 達成のバナー、ごほうびの文字の色、段階の印。
import { COLOR } from "@kit/styles";

/**
 * 達成した瞬間のバナー（GD 197 章）。閉じるまで出したままにする。wornMs は「名乗った」を見せる長さ、pollMs は窓や予告を確かめる間隔、slideMs・slidePx はすべり込む動き（ミリ秒と px）。
 * top は盤面の上からの位置（目的・効果の札の下）、width は最大の幅、iconPx・labelPx・namePx は文字の大きさ、closePx は「×」の一辺、gap は部品の間（px）
 */
export const ACHIEVEMENT_CHEER = Object.freeze({ pollMs: 100, slideMs: 260, slidePx: 16, top: 58, width: 380, iconPx: 26, labelPx: 13, namePx: 18, wornMs: 900, closePx: 44, gap: 12, padding: "4px 4px 4px 10px" });

/** 一覧の行に出すごほうびの、種類ごとの文字の色（GD 239 章） */
export const GIFT_COLORS = Object.freeze({ title: COLOR.cold, passive: COLOR.success, dungeon: COLOR.rare, feature: COLOR.accent, monster: COLOR.hot });

/** 段階の印（ui/tier-badge.js）: 薄い金の地と細い金の枠に、名前より小さい金色の文字。gap は名前との間 */
export const TIER_BADGE = Object.freeze({
  color: COLOR.accent, background: `color-mix(in srgb, ${COLOR.accent} 13%, transparent)`, border: `1px solid color-mix(in srgb, ${COLOR.accent} 50%, transparent)`,
  fontSize: "12px", padding: "0 4px", gap: "8px", radius: "3px", lineHeight: "16px",
});
