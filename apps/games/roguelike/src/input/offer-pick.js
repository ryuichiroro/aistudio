// 仲間の申し出の入力（GD 231 章）: 出す選択肢と並び、番号キー・Enter・ボタンで選ぶ、出た直後は選ばない。Esc では閉じない。描画は ui/offer.js。
import { currentChoice } from "../core/choices.js";
import { FUSE } from "../data/fuse.js";
import { RECRUIT } from "../data/rules.js";
import { createOpenGuard } from "./open-guard.js";

/** @typedef {import("../core/reduce.js").GameState} GameState */
/** 加える / 入れ替える（満員） / 合成 / 断る @typedef {"accept" | "replace" | "fuse" | "decline"} OfferChoice */

/**
 * 申し出で選べるもの。ボタンの左からの並びで、番号キーの 1・2・3 とも同じ。先頭は Enter でも選べる。
 * @param {GameState} state 申し出（offer か bossOffer）のある状態
 * @returns {OfferChoice[]}
 */
export function offerChoices(state) {
  if (state.bossOffer) return ["accept", "decline"]; // 隊に入らないので、入れ替えも合成もない（GD 184 章）
  return [
    state.allies.length >= RECRUIT.maxAllies ? "replace" : "accept",
    ...(state.allies.some((a) => (a.fuse ?? 0) < FUSE.max) ? [/** @type {const} */ ("fuse")] : []),
    "decline",
  ];
}

/**
 * 係を作る。
 * @param {object} ctx
 * @param {() => GameState} ctx.state
 * @param {import("../ui/render-types.js").ViewState} ctx.view compare を書き換える
 * @param {(action: import("../core/reduce.js").Action) => void} ctx.dispatch
 * @param {() => void} ctx.redraw
 * @param {(cmd: import("../ui/overlay.js").UiCommand) => void} ctx.handleUi
 * @param {() => boolean} ctx.overlayOpen 比較・合成・ステータスなどを重ねているか
 * @param {import("../ui/selection-sound.js").Select} ctx.select
 * @param {() => boolean} [ctx.holding] 戦いの演出のために、窓を待たせているか（GD 256 章）
 * @param {() => void} [ctx.flashOffer] 申し出の枠を短く光らせる
 * @param {ReturnType<typeof createOpenGuard>} [ctx.guard]
 * @returns {{ front: () => boolean, update: () => void, choose: (choice: OfferChoice) => void, input: (input: import("../data/keys.js").KeyAction) => void }}
 *   front は申し出がいちばん手前に見えているか。update は描いたあとに呼ぶ（新しく見えたら、待ち時間を数え始める）
 */
export function createOfferPick({ state, view, dispatch, redraw, handleUi, overlayOpen, select, holding = () => false, flashOffer = () => {}, guard = createOpenGuard() }) {
  let shown = "";
  const front = () => {
    const s = state();
    if (!view.started || holding()) return false;
    if (s.bossOffer) return true;
    return s.status === "playing" && currentChoice(s) === "recruit" && !overlayOpen()
      && (view.help ?? null) === null && (view.pause ?? null) === null && !view.soundOpen && !view.dexOpen && !view.titleMenu && !view.mapOpen;
  };
  const update = () => {
    const s = state();
    const key = front() ? JSON.stringify([s.bossOffer ?? s.offer, s.offerQueue?.length ?? 0]) : ""; // 似た個体が続いても、残りの数で見分ける
    if (key && key !== shown) guard.open();
    shown = key;
  };
  /** @param {OfferChoice} choice */
  const choose = (choice) => {
    update();
    if (!shown || !guard.ready() || !offerChoices(state()).includes(choice)) return;
    if (choice === "fuse") handleUi({ type: "askFuse" });
    else if (choice === "replace") { select("confirm"); view.compare = { open: true }; redraw(); } // 満員: まず比較の画面（GD 38 章）
    else dispatch({ type: "recruit", accept: choice === "accept" });
  };
  return {
    front,
    update,
    choose,
    input(input) {
      if (!front()) return;
      if (input.type === "close") { flashOffer(); return; } // 閉じると個体を失うので、選ぶまで残す
      const index = input.type === "confirm" ? 0 : input.type === "slot" ? input.index : -1;
      const choice = offerChoices(state())[index];
      if (choice) choose(choice);
    },
  };
}
