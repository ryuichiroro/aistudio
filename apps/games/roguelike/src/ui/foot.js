// 足元の画面（GD 26.2・26.3）と、アイテムに乗った直後の確認（GD 35.5）: 拾う / 交換する / そのまま と、交換で手放すものの一覧。道しるべの加護（GD 59 章）も同じ画面で選ぶ。選択肢は input/foot.js が作る。描画のみ。
import { Z } from "../data/design.js";
import { TEXT } from "../data/view.js";
import { PLAY_TEXT } from "../data/play-text.js";
import { awaitsAnswer, footOptions, footTitle } from "../input/foot.js";
import { createButton } from "./button.js";
import { createSpot } from "./menu-place.js";
import { setPhrases } from "./phrase.js";
import { footDetail } from "./play-text.js";
import { createWindow } from "./window.js";

/** @typedef {import("../core/reduce.js").GameState} GameState */
/** @typedef {import("../input/foot.js").FootView} FootView */

/** やめる選択肢か @param {import("../input/foot.js").FootOption} option */
const isLeave = (option) => Boolean(option.back || option.close);

/** 「今後表示しない」の行: 左に小さい補足、右下に小さいボタン（狭ければ、補足が上に回る。windows.css） @param {HTMLElement} button */
function autoRow(button) {
  const row = document.createElement("div"), note = document.createElement("div");
  row.className = "foot-auto";
  note.className = "win-note";
  setPhrases(note, PLAY_TEXT.askAutoNote);
  button.setAttribute("aria-label", PLAY_TEXT.askAutoName);
  row.append(note, button);
  return row;
}

/**
 * 画面を作る。foot が null でないときだけ出す（ほかの確認に答えるまでは待つ）。menu ではアイテムの説明と装備の差も出す。やめる選択肢は、中身を送っても見えるように下に分ける。
 * @param {{ onChoose: (index: number) => void, space: () => import("./menu-place.js").WindowSpace | null }} handlers index は選択肢の番目、space は置いてよい範囲と隠さない所
 * @returns {{ element: HTMLElement, update: (state: GameState, foot: FootView | null) => void, place: () => void }} place は表示領域が変わったときに置き直す
 */
export function createFootDialog(handlers) {
  const win = createWindow("foot", { size: "medium", fit: true, zIndex: Z.window });
  const { element, body } = win;
  const spot = createSpot(element, handlers.space);
  let shown = "", step = "";
  return {
    element,
    place: () => { if (shown) spot(step); },
    update(state, foot) {
      const open = foot !== null && state.status === "playing" && !awaitsAnswer(state);
      win.show(open);
      if (!open) { shown = ""; spot(null); return; }
      const options = footOptions(state, foot);
      const key = JSON.stringify([foot, options, state.turn]);
      if (key === shown) return;
      shown = key;
      win.heading(footTitle(state, foot));
      const text = foot.step === "menu" ? footDetail(state).join("\n") : foot.step === "rest" ? PLAY_TEXT.restNote : "";
      const detail = document.createElement("div");
      Object.assign(detail.style, { whiteSpace: "pre-wrap", fontSize: "0.92em" });
      setPhrases(detail, text);
      // 乗った直後の確認の「拾わない」は、ほかの選択肢と同じ重さなので、ふつうの色にする（GD 35.5）
      const asking = foot.asked && foot.step === "menu";
      const buttons = options.map((o, i) => createButton(TEXT.footOption(i, o.label), () => handlers.onChoose(i), {
        ...(o.auto ? { kind: /** @type {const} */ ("small") } : { layout: /** @type {const} */ ("row"), kind: isLeave(o) && !asking ? /** @type {const} */ ("cancel") : /** @type {const} */ ("normal") }),
        current: i === foot.cursor, disabled: o.disabled, ...(isLeave(o) ? { sound: "cancel" } : {}),
      }));
      // 最後の「やめる」だけを下の列に固定する。途中にあれば（「拾わない」）、番号キーの順のまま並べる
      const fixed = isLeave(options[options.length - 1]) ? buttons.length - 1 : buttons.length;
      body.replaceChildren(...(text ? [detail] : []), ...buttons.slice(0, fixed).map((b, i) => (options[i].auto ? autoRow(b) : b)));
      win.actions(buttons.slice(fixed));
      buttons[foot.cursor]?.scrollIntoView?.({ block: "nearest" });
      step = foot.step;
      spot(step); // カーソルを動かしても、窓は動かさない
    },
  };
}
