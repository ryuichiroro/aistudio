// 冒険中に Esc で開くメニュー（GD 198 章）の操作。view.pause は選んでいる項目の番目（閉じていれば null）。
// 設定・遊び方・「仲間と記録」は、開いたまま上に重ねる。閉じるとメニューに戻る。
import { PAUSE_ITEMS } from "../data/pause.js";

/** @typedef {import("../data/pause.js").PauseItemId} PauseItemId */

/**
 * @param {object} ctx
 * @param {Pick<import("../ui/render.js").ViewState, "pause">} ctx.view
 * @param {() => void} ctx.redraw
 * @param {import("../ui/selection-sound.js").Select} ctx.select
 * @param {Record<Exclude<PauseItemId, "resume">, () => void>} ctx.actions 選んだときにすること
 */
export function createPause({ view, redraw, select, actions }) {
  const close = () => { view.pause = null; redraw(); };
  /** 項目を選ぶ @param {number} index */
  const choose = (index) => {
    const item = PAUSE_ITEMS[index];
    if (!item) return;
    select(item.back ? "cancel" : "confirm");
    view.pause = index;
    if (item.id === "resume") close();
    else actions[item.id]();
  };
  return {
    open() { select("confirm"); view.pause = 0; redraw(); },
    choose,
    /** メニューを開いている間の入力（上下は端でつながる） @param {import("../data/keys.js").KeyAction} input */
    input(input) {
      if (view.pause === null) return;
      if (input.type === "close") { select("cancel"); close(); }
      else if (input.type === "confirm") choose(view.pause);
      else if (input.type === "move" && (input.dir === "n" || input.dir === "s")) {
        view.pause = (view.pause + (input.dir === "n" ? -1 : 1) + PAUSE_ITEMS.length) % PAUSE_ITEMS.length;
        select("cursor");
        redraw();
      }
    },
  };
}

/** Esc の押しっぱなしで、メニューが開いたり閉じたりを繰り返さないようにする。冒険中でない間（終了画面とタイトル）は Enter も同じで、1 回押して 2 画面進まない @param {Window} win @param {() => boolean} [playing] */
export function ignoreHeldEscape(win, playing = () => true) {
  win.addEventListener("keydown", (e) => { if (e.repeat && (e.code === "Escape" || (/^(Numpad)?Enter$/.test(e.code) && !playing()))) { e.preventDefault(); e.stopImmediatePropagation(); } }, { capture: true });
}
