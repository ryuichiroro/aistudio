// スキルを忘れる選択（GD 16 章）: 4 つ埋まった仲間が新しいスキルを覚えたがっているとき、忘れるもの（か覚えない）をボタンで選ぶ。描画のみ。
import { THEME, TEXT } from "../data/view.js";
import { skillById } from "../data/skills.js";
import { monsterName } from "../core/monster.js";

/** @typedef {import("../core/reduce.js").GameState} GameState */

/**
 * 選択の画面を作る。state.skillOffer のときだけ出す。
 * @param {{ onLearn: (forget: number | null) => void }} handlers forget は忘れる番目、null は覚えない
 * @returns {{ element: HTMLElement, update: (state: GameState) => void }}
 */
export function createLearnDialog(handlers) {
  const element = document.createElement("div");
  Object.assign(element.style, {
    position: "absolute", left: "50%", top: "40%", transform: "translate(-50%, -50%)", display: "none", zIndex: "1",
    flexDirection: "column", gap: "8px", padding: "10px 14px", maxWidth: "92vw",
    background: THEME.panel, border: `1px solid ${THEME.accent}`, borderRadius: `${THEME.radius}px`,
  });
  element.dataset.dialog = "learn";
  element.addEventListener("click", (e) => e.stopPropagation());
  const title = document.createElement("div");
  Object.assign(title.style, { color: THEME.accent, whiteSpace: "pre-wrap" });
  const buttons = document.createElement("div");
  Object.assign(buttons.style, { display: "flex", flexDirection: "column", gap: "6px" });
  element.append(title, buttons);

  /** @param {string} label @param {number | null} forget */
  const button = (label, forget) => {
    const b = document.createElement("button");
    b.type = "button";
    b.textContent = label;
    Object.assign(b.style, {
      font: "inherit", color: THEME.text, background: "transparent", border: `1px solid ${THEME.border}`,
      borderRadius: `${THEME.radius}px`, padding: "6px 12px", minHeight: "40px", cursor: "pointer", textAlign: "left",
    });
    b.addEventListener("click", () => handlers.onLearn(forget));
    return b;
  };

  let shown = "";
  return {
    element,
    update(state) {
      const offer = state.status === "playing" ? state.skillOffer : null;
      const ally = offer && state.allies.find((a) => a.id === offer.allyId);
      element.style.display = offer && ally ? "flex" : "none";
      if (!offer || !ally) { shown = ""; return; }
      const key = `${offer.allyId}:${offer.skill}:${ally.skills.map((s) => s.id).join(",")}`;
      if (key === shown) return;
      shown = key;
      title.textContent = TEXT.learnTitle(monsterName(ally), skillById(offer.skill).name);
      buttons.replaceChildren(...ally.skills.map((s, i) => button(TEXT.learnForget(i, skillById(s.id).name), i)), button(TEXT.learnSkip, null));
    },
  };
}
