// 足元の画面（GD 26.2・26.3）と、アイテムに乗った直後の確認（GD 35.5）: 拾う / 交換する / そのまま と、交換で手放すものの一覧。道しるべの加護（GD 59 章）も同じ画面で選ぶ。選択肢は input/foot.js が作る。描画のみ。
import { THEME, TEXT } from "../data/view.js";
import { PLAY_TEXT } from "../data/play-text.js";
import { awaitsAnswer, footOptions, footTitle } from "../input/foot.js";
import { setKeyText } from "./key-text.js";
import { itemAt } from "../core/items.js";
import { createGearCompare } from "./gear-compare.js";
import { footDetail } from "./play-text.js";

/** @typedef {import("../core/reduce.js").GameState} GameState */
/** @typedef {import("../input/foot.js").FootView} FootView */

/**
 * 画面を作る。foot が null でないときだけ出す（ほかの確認に答えるまでは待つ）。menu ではアイテムの説明と装備の差も出す。
 * @param {{ onChoose: (index: number) => void }} handlers index は選択肢の番目
 * @returns {{ element: HTMLElement, update: (state: GameState, foot: FootView | null) => void }}
 */
export function createFootDialog(handlers) {
  const element = document.createElement("div");
  Object.assign(element.style, {
    position: "absolute", left: "50%", top: "40%", transform: "translate(-50%, -50%)", display: "none", zIndex: "1",
    flexDirection: "column", gap: "8px", padding: "10px 14px", boxSizing: "border-box", width: "max-content", maxWidth: "min(92vw, 460px)", maxHeight: "86vh", overflowY: "auto",
    background: THEME.panel, border: `1px solid ${THEME.accent}`, borderRadius: `${THEME.radius}px`,
  });
  element.dataset.dialog = "foot";
  element.addEventListener("click", (e) => e.stopPropagation());
  const title = document.createElement("div");
  Object.assign(title.style, { color: THEME.accent, whiteSpace: "pre-wrap" });
  const buttons = document.createElement("div");
  Object.assign(buttons.style, { display: "flex", flexDirection: "column", gap: "6px" });
  const detail = document.createElement("div");
  Object.assign(detail.style, { whiteSpace: "pre-wrap", fontSize: "0.92em" });
  element.append(title, detail, buttons);

  let shown = "";
  return {
    element,
    update(state, foot) {
      const open = foot !== null && state.status === "playing" && !awaitsAnswer(state);
      element.style.display = open ? "flex" : "none";
      if (!open) { shown = ""; return; }
      const options = footOptions(state, foot);
      const key = JSON.stringify([foot, options, state.turn]);
      if (key === shown) return;
      shown = key;
      setKeyText(title, footTitle(state, foot));
      const text = foot.step === "menu" ? footDetail(state).join("\n") : foot.step === "wear" ? footDetail(state)[0] : foot.step === "rest" ? PLAY_TEXT.restNote : "";
      const kind = itemAt(state, state.player);
      detail.textContent = text;
      detail.style.display = text ? "block" : "none";
      buttons.replaceChildren(...options.map((o, i) => {
        const b = document.createElement("button");
        b.type = "button";
        setKeyText(b, TEXT.footOption(i, o.label));
        if (o.wearer !== undefined && kind) b.append(createGearCompare(state, kind, o.wearer)); // 今の装備との比較（GD 62 章）
        const current = i === foot.cursor;
        Object.assign(b.style, {
          font: "inherit", textAlign: "left", color: o.disabled ? THEME.muted : THEME.text, background: "transparent",
          border: `1px solid ${current ? THEME.accent : THEME.border}`, borderRadius: `${THEME.radius}px`, padding: "6px 12px", minHeight: "40px",
          cursor: o.disabled ? "not-allowed" : "pointer", touchAction: "manipulation",
        });
        b.addEventListener("click", () => { if (!o.disabled) handlers.onChoose(i); });
        return b;
      }));
    },
  };
}
