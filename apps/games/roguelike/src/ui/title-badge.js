// 主人公の称号の札と、名乗るボタン（GD 221 章）。称号を出す所はどこもこの札を使う。描画のみ。
import { HERO_TITLE_TEXT as T, TITLE_BADGE as B, WEAR_BUTTON } from "../data/hero-title.js";
import { overlayButton } from "./ally-compare.js";

/** 称号の札。狭い所では省略記号で縮む @param {string} [title] @returns {HTMLElement} */
export function createTitleBadge(title = "") {
  const badge = document.createElement("span");
  badge.dataset.titleBadge = "";
  badge.textContent = title;
  Object.assign(badge.style, {
    display: "inline-block", boxSizing: "border-box", minWidth: "0", maxWidth: "100%", padding: B.padding, verticalAlign: "middle",
    color: B.color, background: B.background, border: `1px solid ${B.border}`, borderRadius: "999px",
    fontSize: B.fontSize, fontWeight: "normal", lineHeight: B.lineHeight, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis",
  });
  return badge;
}

/** 名乗ったときに札を 1 回だけ短く光らせる。動きを減らす設定では光らせない @param {HTMLElement} badge */
export function flashTitleBadge(badge) {
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const off = { boxShadow: `0 0 0 0 ${B.color}`, filter: "brightness(1)" };
  badge.animate([off, { boxShadow: `0 0 ${B.flash.blur}px ${B.flash.spread}px ${B.color}`, filter: "brightness(1.4)" }, off], { duration: B.flash.ms, easing: "ease-out" });
}

/** フォーカスしたボタンの Enter・スペースを、ゲームの「決定」「足踏み」に取られず、そのボタンに効かせる @param {HTMLElement} button */
export function ownKeys(button) {
  button.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") e.stopPropagation(); });
}

/** 「名乗る」のボタン。下の画面は押さない @param {string} title @param {() => void} onWear @returns {HTMLButtonElement} */
export function createWearButton(title, onWear) {
  const button = overlayButton(T.wear, () => {});
  button.addEventListener("click", (e) => { e.stopPropagation(); onWear(); });
  button.dataset.wear = "";
  button.dataset.choiceSound = "none"; // 音は名乗れたかどうかで main.js が決める
  button.setAttribute("aria-label", T.wearLabel(title));
  Object.assign(button.style, { flex: "none", minWidth: `${WEAR_BUTTON.width}px`, minHeight: `${WEAR_BUTTON.height}px`, whiteSpace: "nowrap", color: B.color, borderColor: B.border });
  ownKeys(button);
  return button;
}
