// 大きい地図から飛ぶ操作（GD 53・257 章）: 道しるべのボタンと番号キー、印を押したときの確認。飛べるかは core が決める。
import { mapWarpBlocked } from "../core/map-warp.js";
import { warpBlocked } from "../core/waypoints.js";

/** @typedef {import("@kit/grid").Point} Point */

/**
 * 係を作る。
 * @param {object} ctx
 * @param {() => import("../core/reduce.js").GameState} ctx.state
 * @param {Pick<import("../ui/render-types.js").ViewState, "mapOpen" | "mapAsk">} ctx.view 書き換える
 * @param {(action: import("../core/reduce.js").Action) => void} ctx.dispatch
 * @param {() => void} ctx.redraw
 * @param {import("../ui/selection-sound.js").Select} ctx.select
 * @returns {{ warp: (index: number) => void, ask: (at: Point) => void, answer: (go: boolean) => void, close: () => void }}
 *   warp は index 番目の道しるべへ飛ぶ（飛べなければ地図のまま）。ask は印を押した（確認か、飛べない理由の窓を出す）。answer は窓の答え（false なら地図に戻る）。close は地図を閉じる
 */
export function createMapWarp({ state, view, dispatch, redraw, select }) {
  const close = () => { view.mapOpen = false; view.mapAsk = null; };
  return {
    warp(index) {
      if (warpBlocked(state(), index)) { select("blocked"); return; }
      close();
      dispatch({ type: "warp", index });
    },
    ask(at) {
      view.mapAsk = { x: at.x, y: at.y };
      select(mapWarpBlocked(state(), at) === null ? "confirm" : "blocked");
      redraw();
    },
    answer(go) {
      const at = view.mapAsk;
      if (!at) return;
      if (go && mapWarpBlocked(state(), at) === null) {
        close();
        dispatch({ type: "mapWarp", x: at.x, y: at.y });
        return;
      }
      view.mapAsk = null;
      select("cancel");
      redraw();
    },
    close() { close(); redraw(); },
  };
}
