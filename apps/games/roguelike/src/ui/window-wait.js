// 戦いの演出が終わるまで、自動で開く窓を待たせる（GD 256 章）。state は変えず、窓を見せる時機だけを決める。待つ秒数は持たず、演出のタイムラインが空になったかを見る。DOM を使わない。
import { currentChoice } from "../core/choices.js";

/** @typedef {import("../core/reduce.js").GameState} GameState */
/** @typedef {Pick<import("./render-types.js").ViewState, "started" | "foot" | "noticeDue">} WaitView */

/** 戦いの出来事。これのないターン（歩いて階段に乗ったなど）の窓は、待たせずに出す */
const FIGHT = new Set(["attack", "throw", "skill", "damage", "defeat", "allyDown", "effect", "blast", "venom", "crash", "counter"]);

/**
 * 自動で開く窓が控えているか: 技・クラス・大技・レベルアップの選択、仲間の申し出、階段の確認、大ボスの申し出、終了画面、足元、ぬしと満腹度の知らせ。
 * @param {GameState} state @param {WaitView} view
 * @returns {boolean}
 */
export const windowDue = (state, view) => view.started
  && (state.status !== "playing" || Boolean(state.bossOffer) || currentChoice(state) !== null || view.foot !== null || view.noticeDue === true);

/**
 * 待ちの係を作る。acting・holding は、turn か check を呼ぶまで変わらない（描いている途中で答えが変わらない）。
 * @param {object} ctx
 * @param {() => boolean} ctx.running 戦いの演出が残っているか（打ち切られたら false）
 * @param {() => void} ctx.onEnd 窓を待たせていて、演出が終わった
 * @returns {{ turn: (state: GameState, view: WaitView, prev: GameState | null) => void, check: () => void, acting: () => boolean, holding: () => boolean }}
 *   turn は演出を始めた直後、窓を描く前に呼ぶ。check は毎フレームと、待つ間の入力のたびに呼ぶ。acting は戦いの演出の間か、holding はそのために窓を待たせているか（この間は操作を受けない）
 */
export function createWindowWait({ running, onEnd }) {
  let acting = false;
  /** @type {{ state: GameState, view: WaitView } | null} */
  let now = null;
  const holding = () => acting && now !== null && windowDue(now.state, now.view);
  return {
    turn(state, view, prev) {
      now = { state, view };
      if (prev && state.events !== prev.events && state.events.some((e) => FIGHT.has(e.kind))) acting = true; // 答えた・称号を変えただけでは、開いている窓を隠さない
      acting = acting && running();
    },
    check() {
      if (!acting || running()) return;
      const held = holding();
      acting = false;
      if (held) onEnd();
    },
    acting: () => acting,
    holding,
  };
}
