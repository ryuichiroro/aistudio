// 要素をゆっくり光らせる（ねらい目のスキルの欄。GD 154 章。残っている能力ポイント。GD 241 章）。描画のみ。
import { SKILL_GLOW } from "../data/board-view.js";

/**
 * 要素を光らせる・止める関数を作る。光っている間にもう一度 true にしても、動きは最初からにならない。明るさは時刻だけで決まるので、要素を作り直しても続きから光る。「動きを減らす」なら光ったまま動かさない。
 * @param {HTMLElement} element
 * @param {Readonly<import("../data/board-view.js").Glow>} [glow] 時間と見た目
 * @returns {(on: boolean) => void}
 */
export function createGlow(element, glow = SKILL_GLOW) {
  /** @type {Animation | null} */
  let anim = null;
  let lit = false;
  /** 光らせる前の見た目 @type {Record<string, string>} */
  let before = {};
  return (on) => {
    if (on === lit) return;
    lit = on;
    anim?.cancel();
    anim = null;
    const style = /** @type {Record<string, string>} */ (/** @type {unknown} */ (element.style));
    if (on) before = Object.fromEntries(Object.keys(glow.high).map((k) => [k, style[k] ?? ""]));
    Object.assign(element.style, on ? glow.high : before);
    if (on && !matchMedia("(prefers-reduced-motion: reduce)").matches) {
      anim = element.animate([{ ...glow.low }, { ...glow.high }], { duration: glow.periodMs / 2, iterations: Infinity, direction: "alternate", easing: "ease-in-out" });
      anim.startTime = 0;
    }
  };
}
