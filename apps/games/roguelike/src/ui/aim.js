// 投げる向き・スキルの向きの選択中の表示（GD 9 章・21 章）: 何を投げる / 使うかと操作の案内、やめるボタン。向きの入力は main.js が受ける。描画のみ。
import { THEME, TEXT } from "../data/view.js";
import { itemById } from "../data/items.js";
import { skillById } from "../data/skills.js";

/** @typedef {import("../core/reduce.js").GameState} GameState */

/**
 * 盤面の上の方に出す小さな案内を作る。
 * @param {{ onCancel: () => void }} handlers
 * @returns {{ element: HTMLElement, update: (state: GameState, aiming: number | null, skillAim: number | null) => void }} aiming は投げる持ち物の位置、skillAim は向きを選んでいるスキルの枠（選んでいなければ null）
 */
export function createAimHint(handlers) {
  const element = document.createElement("div");
  Object.assign(element.style, {
    position: "absolute", left: "50%", top: "12%", transform: "translateX(-50%)", display: "none", zIndex: "1",
    alignItems: "center", gap: "10px", padding: "6px 12px", background: THEME.panel, border: `1px solid ${THEME.accent}`, borderRadius: `${THEME.radius}px`,
  });
  element.dataset.dialog = "aim";
  element.addEventListener("click", (e) => e.stopPropagation());
  const text = document.createElement("div");
  text.style.whiteSpace = "pre";
  const cancel = document.createElement("button");
  cancel.type = "button";
  cancel.textContent = TEXT.cancel;
  Object.assign(cancel.style, {
    font: "inherit", color: THEME.text, background: "transparent", border: `1px solid ${THEME.border}`,
    borderRadius: `${THEME.radius}px`, padding: "6px 12px", minHeight: "36px", cursor: "pointer",
  });
  cancel.addEventListener("click", handlers.onCancel);
  element.append(text, cancel);
  return {
    element,
    update(state, aiming, skillAim) {
      const playing = state.status === "playing";
      const kind = playing && aiming !== null ? state.inventory[aiming] : undefined;
      const skill = playing && skillAim !== null ? state.player.skills[skillAim] : undefined;
      element.style.display = kind || skill ? "flex" : "none";
      if (kind) text.textContent = `${TEXT.aimTitle(itemById(kind).name)}\n${TEXT.aimHint}`;
      else if (skill) text.textContent = `${TEXT.aimSkillTitle(skillById(skill.id).name)}\n${TEXT.aimHint}`;
    },
  };
}
