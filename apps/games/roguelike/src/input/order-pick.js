// 仲間の順番を、並べたい順に押して決める（GD 248 章）。押した番号はここだけで持ち、state にも保存にも入れない。冒険中と出発前で同じものを使う。
import { allyOrderStatus } from "../core/ally-order.js";
import { currentChoice } from "../core/choices.js";
import { covered } from "./free-screen.js";

/** picked は押した順の id（並べていなければ null）、returned は選び終えたか自分でやめたか（「順番」にフォーカスを戻す） @typedef {{ picked: readonly number[] | null, returned: boolean }} PickView */
/** @typedef {ReturnType<typeof createOrderPick>} OrderPick */

/**
 * @param {object} options
 * @param {() => readonly number[]} options.ids 今の並びの id
 * @param {() => boolean} options.ready 今、並べられるか（並べる間に false になったらやめる）
 * @param {() => string | number} [options.stamp] 変わったら並べるのをやめる値（ターン数など）
 * @param {(ids: number[]) => void} options.commit 全員を押して、並びが変わるときに 1 回だけ呼ぶ
 * @param {() => void} options.redraw
 * @param {import("../ui/selection-sound.js").Select} options.select
 */
export function createOrderPick({ ids, ready, stamp = () => "", commit, redraw, select }) {
  /** @type {number[] | null} */
  let picked = null;
  let returned = false;
  let begun = "";
  const key = () => JSON.stringify([stamp(), ids()]);
  /** @param {boolean} back */
  const end = (back) => { picked = null; returned = back; };
  const pick = {
    /** @returns {PickView} */
    view: () => ({ picked, returned }),
    active: () => picked !== null,
    /** 「順番」か「やめる」を押した */
    toggle() {
      if (pick.cancel()) return;
      if (!ready()) { select("blocked"); return; }
      picked = [];
      begun = key();
      select("confirm");
      redraw();
    },
    /** カードを押した: 番号を付けるか、付いていれば外して後ろを詰める。全員に付いたら決まる @param {number} id */
    press(id) {
      pick.sync();
      if (!picked || !ids().includes(id)) return;
      const had = picked.includes(id);
      picked = had ? picked.filter((p) => p !== id) : [...picked, id];
      select(had ? "cancel" : "confirm");
      const now = ids();
      if (picked.length < now.length) { redraw(); return; }
      const order = picked;
      end(true);
      if (order.every((p, i) => p === now[i])) redraw();
      else commit(order);
    },
    /** 今の並びの index 番目のカードを押したことにする（1〜3 キー） @param {number} index */
    pressAt(index) {
      const id = ids()[index];
      if (id === undefined) select("blocked");
      else pick.press(id);
    },
    /** 自分でやめる。並べていなければ false @returns {boolean} */
    cancel() {
      if (!picked) return false;
      end(true);
      select("cancel");
      redraw();
      return true;
    },
    /** ほかの操作が始まるのでやめる。音もフォーカスも変えず、描き直しは呼ぶ側に任せる */
    stop() { if (picked) end(false); },
    /** 描き直す前に呼ぶ: ターン・顔ぶれ・敵の見え方・開いている窓が変わっていたらやめる */
    sync() { if (picked && (!ready() || key() !== begun)) end(false); },
  };
  return pick;
}

/**
 * 冒険中の順番選び。変えられる条件（core/ally-order.js）に、ほかの窓が開いていないことを足す。
 * @param {{ state: () => import("../core/reduce.js").GameState, view: import("../ui/render-types.js").ViewState, achieved: () => readonly string[], windowOpen: () => boolean, commit: (ids: number[]) => void, redraw: () => void, select: import("../ui/selection-sound.js").Select }} ctx
 */
export function createAllyOrder({ state, view, achieved, windowOpen, commit, redraw, select }) {
  return createOrderPick({
    ids: () => state().allies.map((a) => a.id),
    stamp: () => [state().seed, state().floor, state().turn].join(),
    ready: () => {
      const s = state();
      return view.started && s.status === "playing" && !currentChoice(s) && !s.bossOffer && !covered(view) && !windowOpen() && allyOrderStatus(achieved(), s.allies.length, s) === "ready";
    },
    commit, redraw, select,
  });
}
