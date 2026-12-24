// 投げる向き・スキルの向き・向きだけ変える選択中の表示（GD 9・21・35.4 章）: 何を投げる / 使うかと操作の案内、やめるボタン。向きの入力は main.js が受ける。描画のみ。
import { createButton, setDisabled } from "./button.js";
import { bagItemAt } from "../core/footing.js";
import { Z } from "../data/design.js";
import { TEXT } from "../data/view.js";
import { setKeyText } from "./key-text.js";
import { createMenuFrame } from "./window.js";
import { PLAY_TEXT } from "../data/play-text.js";
import { itemById } from "../data/items.js";
import { skillById } from "../data/skills.js";
import { BOARD_TEXT } from "../data/board-view.js";
import { skillConfirms, skillReach } from "../core/skill-choice.js";
import { artOf, isArtSlot } from "../core/hero-arts.js";

/** @typedef {import("../core/reduce.js").GameState} GameState */

/**
 * 盤面の上の方に出す小さな案内を作る。
 * @param {{ onCancel: () => void, onUse: () => void }} handlers
 * @returns {{ element: HTMLElement, update: (state: GameState, aiming: number | null, skillAim: number | null, turning: boolean) => void }} aiming は投げる持ち物の位置、skillAim は向きを選んでいるスキルの枠（選んでいなければ null）、turning は向きだけ変えるところか
 */
export function createAimHint(handlers) {
  const element = createMenuFrame({ zIndex: Z.board });
  Object.assign(element.style, { left: "50%", top: "12%", transform: "translateX(-50%)", maxWidth: "94%", flexDirection: "row", alignItems: "center", gap: "10px" });
  element.dataset.dialog = "aim";
  const text = document.createElement("div");
  text.style.whiteSpace = "pre-wrap";
  const use = createButton(BOARD_TEXT.reachUse, handlers.onUse, { kind: "decide" }); // 向きの要らないスキルだけ
  const cancel = createButton(TEXT.cancel, handlers.onCancel, { kind: "cancel", sound: "cancel" });
  use.style.flex = cancel.style.flex = "none";
  element.append(text, use, cancel);
  return {
    element,
    update(state, aiming, skillAim, turning) {
      const playing = state.status === "playing";
      const kind = playing && aiming !== null ? bagItemAt(state, aiming) : undefined;
      const skill = playing && skillAim !== null ? state.player.skills[skillAim] : undefined;
      element.style.display = kind || skill || (playing && turning) ? "flex" : "none";
      const confirms = skill !== undefined && skillConfirms(skill.id);
      use.style.display = confirms ? "" : "none";
      if (kind) setKeyText(text, `${TEXT.aimTitle(itemById(kind).name)}\n${TEXT.aimHint}`);
      else if (turning) setKeyText(text, `${PLAY_TEXT.turnTitle}\n${PLAY_TEXT.turnHint}`);
      else if (skill && skillAim !== null) {
        const { name } = (isArtSlot(state, skillAim) && artOf(state)) || skillById(skill.id);
        const { hits, misses, landings } = skillReach(state, skillAim);
        const miss = misses.length > 0 && (hits.length > 0 || !confirms) ? `\n${BOARD_TEXT.reachMiss}` : "";
        setDisabled(use, hits.length === 0);
        setKeyText(text, confirms ? `${BOARD_TEXT.reachTitle(name)}\n${BOARD_TEXT.reachHint(hits.length)}${miss}` : `${TEXT.aimSkillTitle(name)}\n${TEXT.aimHint}${landings ? `\n${BOARD_TEXT.reachStep}` : ""}${miss}`);
      }
    },
  };
}
