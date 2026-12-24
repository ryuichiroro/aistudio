// 盤面に大きく出す文字（階の名前・ボスの登場・満腹度の警告など）。いつ何を出すかは ui/fx.js が決める。描画のみ。
import { FX_COLORS } from "../data/fx.js";
import { ART_FX } from "../data/art-fx.js";
import { Z } from "../data/design.js";
import { BANNER, THEME } from "../data/view.js";

/** ふだんの文字の高さ */
const TOP = "38%";

/**
 * 盤面の枠に置く。
 * @param {HTMLElement} board 盤面の枠
 * @returns {(banner: import("./fx.js").FxFrame["banner"]) => void} その時刻の文字に合わせる（null なら隠す）
 */
export function createBanner(board) {
  const element = document.createElement("div");
  Object.assign(element.style, {
    position: "absolute", left: "0", right: "0", top: TOP, textAlign: "center", pointerEvents: "none", display: "none",
    color: FX_COLORS.banner, fontWeight: "bold", textShadow: `0 0 6px ${THEME.background}, 0 0 2px ${THEME.background}`,
  });
  board.append(element);
  return (banner) => {
    element.style.display = banner ? "block" : "none";
    if (!banner) return;
    const { band } = ART_FX;
    element.textContent = banner.text;
    element.style.color = banner.color;
    // 大技の名前は、盤面の上寄りに色の帯で（GD 249.7）
    element.style.top = banner.band ? band.top : TOP;
    Object.assign(element.style, banner.band ? { zIndex: Z.board } : { zIndex: "" }); // 小さな地図より手前、窓より奥
    element.style.padding = banner.band ? "0.12em 0" : "0";
    element.style.letterSpacing = banner.band ? "0.12em" : "";
    element.style.background = banner.band ? `linear-gradient(90deg, transparent, ${banner.band}${band.edge} 18%, ${THEME.background}${band.core} 38%, ${THEME.background}${band.core} 62%, ${banner.band}${band.edge} 82%, transparent)` : "";
    if (banner.band) {
      element.style.fontSize = `${Math.round(board.clientWidth * Math.min(band.widthRatio, band.lineRatio / banner.text.length, band.heightRatio * board.clientHeight / board.clientWidth))}px`;
      element.style.opacity = String(banner.t < band.fadeFrom ? 1 : (1 - banner.t) / (1 - band.fadeFrom));
      return;
    }
    element.style.fontSize = `${Math.round(board.clientWidth * Math.min(BANNER.widthRatio, BANNER.lineRatio / banner.text.length))}px`;
    element.style.opacity = String(banner.t < BANNER.fadeFrom ? 1 : (1 - banner.t) / (1 - BANNER.fadeFrom));
  };
}
