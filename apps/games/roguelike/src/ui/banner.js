// 盤面に大きく出す文字（階の名前・ボスの登場・満腹度の警告など）。いつ何を出すかは ui/fx.js が決める。描画のみ。
import { FX_COLORS } from "../data/fx.js";
import { BANNER, THEME } from "../data/view.js";

/**
 * 盤面の枠に置く。
 * @param {HTMLElement} board 盤面の枠
 * @returns {(banner: import("./fx.js").FxFrame["banner"]) => void} その時刻の文字に合わせる（null なら隠す）
 */
export function createBanner(board) {
  const element = document.createElement("div");
  Object.assign(element.style, {
    position: "absolute", left: "0", right: "0", top: "38%", textAlign: "center", pointerEvents: "none", display: "none",
    color: FX_COLORS.banner, fontWeight: "bold", textShadow: `0 0 6px ${THEME.background}, 0 0 2px ${THEME.background}`,
  });
  board.append(element);
  return (banner) => {
    element.style.display = banner ? "block" : "none";
    if (!banner) return;
    element.textContent = banner.text;
    element.style.color = banner.color;
    element.style.fontSize = `${Math.round(board.clientWidth * Math.min(BANNER.widthRatio, BANNER.lineRatio / banner.text.length))}px`;
    element.style.opacity = String(banner.t < BANNER.fadeFrom ? 1 : (1 - banner.t) / (1 - BANNER.fadeFrom));
  };
}
