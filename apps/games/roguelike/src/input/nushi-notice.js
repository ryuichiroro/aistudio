// ぬしの知らせ（対面の窓と、操作を止めない気配の札）を、いつ出し、いつ閉じるか（GD 225 章）。出すことは core/nushi-notice.js が決め、ここはほかの画面が閉じるのを待つだけ。
import { nextNotice } from "../core/nushi-notice.js";
import { covered } from "./free-screen.js";
import { createOpenGuard } from "./open-guard.js";

/** @typedef {import("../core/reduce.js").GameState} GameState */
/** @typedef {import("../ui/render-types.js").ViewState} ViewState */

/**
 * 係を作る。
 * @param {object} ctx
 * @param {() => GameState} ctx.state
 * @param {ViewState} ctx.view nushi（対面の窓）と nushiSign（気配の札）を書き換える
 * @param {() => boolean} ctx.overlayOpen ステータスなどを重ねているか
 * @param {(action: import("../core/reduce.js").Action) => void} ctx.dispatch
 * @param {() => boolean} [ctx.later] 戦いの演出の間か。対面の窓は終わるまで待ち、view.noticeDue を立てる（GD 256 章）
 * @param {() => void} ctx.onOpen 新しい知らせが出た
 * @param {ReturnType<typeof createOpenGuard>} [ctx.guard]
 * @returns {{ update: () => void, close: () => boolean, closeSign: () => boolean }} update は描く前に呼び、出すものを決める。close は対面を読み終えた（出た直後は閉じず false）。closeSign は気配の札を閉じる（出ていなければ false。出た直後は閉じない）
 */
export function createNushiNotice({ state, view, overlayOpen, dispatch, later = () => false, onOpen, guard = createOpenGuard() }) {
  let shown = "";
  return {
    update() {
      const notice = !view.started || view.hungerGuide || covered(view) || overlayOpen() ? null : nextNotice(state());
      if (notice?.kind === "meet" && !view.nushi && later()) { view.noticeDue = true; view.nushiSign = null; return; }
      view.nushi = notice?.kind === "meet" ? notice : null;
      view.nushiSign = notice?.kind === "sign" ? notice : null;
      if (!notice) return; // ほかの画面で隠れている間。戻ったときに、同じ知らせで音を鳴らし直さない
      const key = `${state().seed}:${state().floor}:${notice.kind}:${notice.ids}`;
      if (key === shown) return;
      shown = key;
      guard.open();
      onOpen();
    },
    close() {
      if (!view.nushi || !guard.ready()) return false;
      dispatch({ type: "nushiTold" });
      return true;
    },
    closeSign() {
      if (!view.nushiSign) return false;
      if (guard.ready()) dispatch({ type: "nushiTold" });
      return true;
    },
  };
}

/**
 * 窓の後ろを動かさない: 窓が出る前から押していたボタンや、選ばれていたボタンのクリックを届けない。押しっぱなしのキーでも閉じない。
 * @param {Window} win @param {() => boolean} isOpen
 */
export function holdBehind(win, isOpen) {
  win.addEventListener("keydown", (e) => {
    if (e.repeat && isOpen()) { e.preventDefault(); e.stopImmediatePropagation(); }
  }, { capture: true });
  win.document.addEventListener("click", (e) => { // 外を押して閉じる判定（input/outside.js）も document で受けるので、そこまでは届ける
    if (isOpen() && !(e.target instanceof Element && e.target.closest("[data-dialog=nushi], [data-dialog=hunger]"))) { e.preventDefault(); e.stopPropagation(); }
  }, { capture: true });
}
