// 投げる向き・スキルの向き・向きだけ変える選択中の表示（GD 9・21・35.4 章）: 何を投げる / 使うかと操作の案内、やめるボタン。向きの入力は main.js が受ける。描画のみ。
import { bagItemAt } from "../core/footing.js";
import { Z } from "../data/design.js";
import { THEME, TEXT } from "../data/view.js";
import { setKeyText } from "./key-text.js";
import { PLAY_TEXT } from "../data/play-text.js";
import { itemById } from "../data/items.js";
import { skillById } from "../data/skills.js";

/** @typedef {import("../core/reduce.js").GameState} GameState */

/**
 * 盤面の上の方に出す小さな案内を作る。
 * @param {{ onCancel: () => void }} handlers
 * @returns {{ element: HTMLElement, update: (state: GameState, aiming: number | null, skillAim: number | null, turning: boolean) => void }} aiming は投げる持ち物の位置、skillAim は向きを選んでいるスキルの枠（選んでいなければ null）、turning は向きだけ変えるところか
 */
export function createAimHint(handlers) {
  const element = document.createElement("div");
  Object.assign(element.style, {
    position: "absolute", left: "50%", top: "12%", transform: "translateX(-50%)", display: "none", zIndex: Z.board,
    boxSizing: "border-box", width: "max-content", maxWidth: "94%", alignItems: "center", gap: "10px", padding: "6px 12px", background: THEME.panel, border: `1px solid ${THEME.accent}`, borderRadius: `${THEME.radius}px`,
  });
  element.dataset.dialog = "aim";
  element.addEventListener("click", (e) => e.stopPropagation());
  const text = document.createElement("div");
  text.style.whiteSpace = "pre-wrap";
  const cancel = document.createElement("button");
  cancel.type = "button";
  cancel.dataset.choiceSound = "cancel";
  setKeyText(cancel, TEXT.cancel);
  Object.assign(cancel.style, {
    font: "inherit", color: THEME.text, background: "transparent", border: `1px solid ${THEME.border}`,
    borderRadius: `${THEME.radius}px`, padding: "6px 12px", minHeight: "36px", flex: "none", cursor: "pointer",
  });
  cancel.addEventListener("click", handlers.onCancel);
  element.append(text, cancel);
  return {
    element,
    update(state, aiming, skillAim, turning) {
      const playing = state.status === "playing";
      const kind = playing && aiming !== null ? bagItemAt(state, aiming) : undefined;
      const skill = playing && skillAim !== null ? state.player.skills[skillAim] : undefined;
      element.style.display = kind || skill || (playing && turning) ? "flex" : "none";
      if (kind) setKeyText(text, `${TEXT.aimTitle(itemById(kind).name)}\n${TEXT.aimHint}`);
      else if (turning) setKeyText(text, `${PLAY_TEXT.turnTitle}\n${PLAY_TEXT.turnHint}`);
      else if (skill) setKeyText(text, `${TEXT.aimSkillTitle(skillById(skill.id).name)}\n${TEXT.aimHint}`);
    },
  };
}
