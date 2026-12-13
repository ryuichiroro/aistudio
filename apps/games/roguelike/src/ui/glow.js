// 要素の周りをゆっくり光らせる（ねらい目のスキルの欄。GD 154 章）。描画のみ。
import { SKILL_GLOW } from "../data/board-view.js";

/**
 * 要素を光らせる・止める関数を作る。光っている間にもう一度 true にしても、動きは最初からにならない。「動きを減らす」なら光ったまま動かさない。
 * @param {HTMLElement} element
 * @returns {(on: boolean) => void}
 */
export function createGlow(element) {
  /** @type {Animation | null} */
  let anim = null;
  let lit = false;
  return (on) => {
    if (on === lit) return;
    lit = on;
    anim?.cancel();
    anim = null;
    const [low, high] = [`${SKILL_GLOW.low} ${SKILL_GLOW.color}`, `${SKILL_GLOW.high} ${SKILL_GLOW.color}`];
    element.style.boxShadow = on ? high : "";
    if (on && !matchMedia("(prefers-reduced-motion: reduce)").matches) {
      anim = element.animate([{ boxShadow: low }, { boxShadow: high }], { duration: SKILL_GLOW.periodMs / 2, iterations: Infinity, direction: "alternate", easing: "ease-in-out" });
    }
  };
}
