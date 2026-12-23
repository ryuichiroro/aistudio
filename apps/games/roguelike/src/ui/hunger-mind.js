// 空腹の演出（GD 236 章）: 盤面の端のにじみと、幻・震え・吹き出しの時刻。何をいつ出すかは input/hunger.js の view.mind が決め、ここは時刻に合わせて見せるだけ。
import { playerPower } from "../core/effective.js";
import { HUNGER_STAGE, HUNGER_VEIL as V, PHANTOM_FX as P } from "../data/hunger-mind.js";
import { hpBar } from "./status-bar.js";

/** @typedef {import("../core/reduce.js").GameState} GameState */
/** @typedef {import("../input/hunger.js").MindShow} MindShow */
/** ある時刻の仲間 1 体。meat 肉に見えている、shiver 震え（x はマス）と汗（t は 0〜1）、bubble 吹き出し @typedef {{ kind: "meat", id: number } | { kind: "shiver", id: number, x: number, t: number } | { kind: "bubble", id: number, text: string }} MindFrame */

/**
 * 出してから ms ミリ秒の様子。まだなら null、終わっていれば "done"。
 * @param {MindShow} show @param {number} ms
 * @returns {MindFrame | "done" | null}
 */
export function mindFrame({ id, text }, ms) {
  if (text !== null) {
    if (ms < P.bubbleWait) return null;
    return ms < P.bubbleWait + P.bubble ? { kind: "bubble", id, text } : "done";
  }
  if (ms < P.wait) return null;
  const after = ms - P.wait - P.meat;
  if (after < 0) return { kind: "meat", id };
  if (after >= P.sweat) return "done";
  return { kind: "shiver", id, x: after < P.shiver ? P.shake * Math.sin(after / P.shakeMs * Math.PI * 2) : 0, t: after / P.sweat };
}

/**
 * にじみの濃さと、脈打つか。軽量・動きを減らす・HP が危ないときは薄くして止め、OFF なら出さない。
 * @param {number} stage @param {{ quality: string, reduced: boolean, danger: boolean }} how
 * @returns {{ opacity: number, pulse: boolean }}
 */
export function veilLook(stage, { quality, reduced, danger }) {
  const still = quality === "light" || reduced || danger;
  const opacity = quality === "off" ? 0 : V.opacity[stage] * (still ? V.dim : 1);
  return { opacity, pulse: opacity > 0 && !still };
}

/**
 * にじみを盤面の枠に置き、幻の時刻を数える。
 * @param {HTMLElement} board 盤面の枠（にじみは canvas のすぐ上。あとから置く表示より下になる）
 * @returns {{ update: (state: GameState, mind: import("../input/hunger.js").MindView | null, quality: string, reduced: boolean, now: number) => void, frame: (now: number, covered: boolean) => MindFrame | null, busy: (now: number) => boolean }}
 * frame は now に盤面へ描くもの（covered はメニューが開いているか。開いていれば取りやめる）、busy は描き直しが要るか
 */
export function createMindView(board) {
  const veil = document.createElement("div");
  veil.dataset.bar = "hungerVeil";
  veil.setAttribute("aria-hidden", "true");
  Object.assign(veil.style, { position: "absolute", inset: "0", pointerEvents: "none", opacity: "0", transition: `opacity ${V.fadeMs}ms ease-out` });
  const tint = document.createElement("div");
  Object.assign(tint.style, { position: "absolute", inset: "0", background: `radial-gradient(ellipse at center, transparent ${V.clear}%, ${V.color} 100%)` });
  veil.append(tint);
  board.append(veil);
  /** @type {Animation | null} */
  let pulse = null;
  /** @type {MindShow | null} */
  let seen = null;
  /** @type {{ show: MindShow, from: number } | null} */
  let playing = null;
  return {
    update(state, mind, quality, reduced, now) {
      const stage = mind?.stage ?? 0;
      const look = veilLook(stage, { quality, reduced, danger: hpBar(state.player.hp, playerPower(state).hp).danger });
      veil.style.opacity = String(look.opacity);
      if (look.pulse && !pulse) pulse = tint.animate([{ opacity: 1 }, { opacity: V.pulseTo }, { opacity: 1 }], { duration: V.pulseMs, iterations: Infinity, easing: "ease-in-out" });
      else if (!look.pulse && pulse) { pulse.cancel(); pulse = null; }
      const show = mind?.show ?? null;
      const plays = mind !== null && mind.quiet && stage >= HUNGER_STAGE.tempt && quality === "normal" && !reduced;
      if (!plays) playing = null;
      else if (show && show !== seen) playing = { show, from: now };
      seen = show;
    },
    frame(now, covered) {
      if (covered) playing = null;
      const at = playing && mindFrame(playing.show, now - playing.from);
      if (at !== "done") return at;
      playing = null;
      return null;
    },
    busy: () => playing !== null,
  };
}
