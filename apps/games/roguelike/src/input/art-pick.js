// 専用技のあとに同じボタンを押したときの、大技の選び方（GD 249.5）: 向きが要るものは向き、敵が 2 体以上いるものは敵を選び、ほかはすぐ出す。使えない理由は core がログに出す。
import { artAim, artNeedsDir, artOf, chainFoes, isArtSlot } from "../core/hero-arts.js";

/**
 * slot 番目のボタンが今は大技なら、大技として扱う。
 * @param {Pick<import("./commands.js").CommandContext, "state" | "view" | "dispatch" | "redraw"> & { select?: import("../ui/selection-sound.js").Select }} ctx
 * @param {number} slot
 * @returns {boolean} 大技として扱ったか（false なら、ふだんの技として使う）
 */
export function chooseArt({ state, view, dispatch, redraw, select = () => {} }, slot) {
  const s = state();
  const art = artOf(s);
  if (!art || !isArtSlot(s, slot)) return false;
  select("confirm");
  if (artNeedsDir(art)) { view.skillAim = slot; view.aiming = null; view.turning = false; redraw(); }
  else if (!artAim(s) && chainFoes(s).length > 1) { view.givePick = { type: "art" }; redraw(); }
  else dispatch({ type: "art" });
  return true;
}
