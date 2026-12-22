// レベルアップの選択の画面（GD 47 章）: スキル 2 つとパッシブ 2 つを並べ、1 つ選ぶ。最初の技（GD 223 章）も同じ画面で選ぶ。描画のみ。
import { Z } from "../data/design.js";
import { THEME } from "../data/view.js";
import { HERO_SKILLS } from "../data/skills.js";
import { passiveById, PASSIVE_FINDS, SHRINE_TEXT } from "../data/passives.js";
import { PLAY_TEXT as T } from "../data/play-text.js";
import { countOf } from "../core/level-choice.js";
import { choosingFirstSkill, firstRoleOf } from "../core/first-skill.js";
import { FIRST_SKILL_TEXT } from "../data/first-skill.js";
import { card, line } from "./learn.js";
import { skillFacts } from "./play-text.js";
import { pairsFor } from "../core/hero-synergy.js";
import { SYNERGY_TEXT } from "../data/hero-synergy.js";

/** @typedef {import("../core/reduce.js").GameState} GameState */

/**
 * 画面を作る。state.levelChoice のときだけ出す（hidden か、スキルの入れ替え画面が先なら出さない）。
 * @param {{ onChoose: (index: number) => void }} handlers
 * @returns {{ element: HTMLElement, update: (state: GameState, hidden: boolean) => void }}
 */
export function createChoiceDialog(handlers) {
  const element = document.createElement("div");
  Object.assign(element.style, {
    position: "fixed", left: "50%", top: "50%", transform: "translate(-50%, -50%)", display: "none", zIndex: Z.confirm, boxSizing: "border-box",
    flexDirection: "column", gap: "8px", padding: "12px 14px", width: "min(calc(94 * var(--vw, 1vw)), 560px)", maxHeight: "calc(92 * var(--dvh, 1dvh))", overflowY: "auto",
    background: THEME.panel, border: `1px solid ${THEME.accent}`, borderRadius: `${THEME.radius}px`,
  });
  element.dataset.dialog = "levelChoice";
  element.addEventListener("click", (e) => e.stopPropagation());
  let shown = "";
  return {
    element,
    update(state, hidden) {
      const choice = state.status === "playing" && !hidden && !state.skillOffer ? state.levelChoice : null;
      element.style.display = choice ? "flex" : "none";
      const key = choice ? JSON.stringify(choice) : "";
      if (key === shown) return;
      shown = key;
      if (!choice) return;
      const { skills, passives } = state.player;
      const first = choosingFirstSkill(state);
      element.replaceChildren(
        line(first ? FIRST_SKILL_TEXT.title : choice.level === PASSIVE_FINDS.level ? SHRINE_TEXT.title : T.choiceTitle(choice.level), THEME.accent),
        line(first ? FIRST_SKILL_TEXT.hint : T.choiceHint(choice.pending.length, skills.length >= HERO_SKILLS.max && choice.level !== PASSIVE_FINDS.level), THEME.muted),
        ...choice.options.map((o, i) => {
          const passive = o.kind === "passive" ? passiveById(o.id) : null;
          const facts = passive ? { name: passive.name, lines: [passive.desc, T.choiceRank(countOf(passives, o.id), passive.max)] } : skillFacts(o.id, true);
          const pairs = pairsFor(state.player, o.id); // 今持っているものとの好相性（GD 165 章）
          if (pairs.length > 0) facts.lines.push(SYNERGY_TEXT.pairs(pairs));
          const role = first ? firstRoleOf(o.id) : null;
          const b = card(passive ? T.choicePassive(i, facts.name) : role ? FIRST_SKILL_TEXT.option(i, facts.name, FIRST_SKILL_TEXT.roles[role]) : T.choiceSkill(i, facts.name), facts.lines, "button");
          if (passive) b.style.borderColor = THEME.success;
          b.addEventListener("click", () => handlers.onChoose(i));
          return b;
        }),
      );
      element.scrollTop = 0;
    },
  };
}
