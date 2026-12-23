// 主人公のスキルのボタン 6 つ（GD 21.1）。常に出し、押すとキーと同じ入力を渡す。クールタイム中は残りのターン数を出す。今がねらい目のスキル（状態異常の決め技）は光り、今、敵に当たるスキルには動かない枠と ◎ が付く（GD 154 章）。描画のみ。
import { HERO_SKILLS, skillById } from "../data/skills.js";
import { heroDesc } from "../data/hero-synergy.js";
import { SKILL_KEY_LABELS } from "../data/keys.js";
import { keysShown, plainText, setKeyText } from "./key-text.js";
import { THEME, TOUCH, TEXT } from "../data/view.js";
import { BOARD_TEXT, SKILL_HIT } from "../data/board-view.js";
import { skillSign } from "../core/skill-choice.js";
import { createGlow } from "./glow.js";

/** @typedef {import("../core/reduce.js").GameState} GameState */
/** @typedef {import("../data/keys.js").KeyAction} KeyAction */

/** 今、敵に当たる印（ボタンの右上の ◎）。親は position: relative にする @returns {HTMLElement} */
export function createHitMark() {
  const hit = document.createElement("span");
  hit.textContent = SKILL_HIT.mark;
  hit.dataset.hit = "";
  hit.setAttribute("aria-hidden", "true");
  Object.assign(hit.style, { position: "absolute", top: "-5px", right: "-3px", fontSize: `${SKILL_HIT.px}px`, lineHeight: "1", color: SKILL_HIT.color, background: THEME.panel, borderRadius: "50%", pointerEvents: "none" });
  return hit;
}

/**
 * スキルのボタンの列を作る。
 * @param {(input: KeyAction) => void} onInput
 * @param {import("@kit/tooltip").Tooltip} tooltip 説明（乗せる・長押し）
 * @returns {{ element: HTMLElement, update: (state: GameState, aimingSlot: number | null) => void }} aimingSlot は向きを選んでいるスキルの枠
 */
export function createSkillBar(onInput, tooltip) {
  const element = document.createElement("div");
  Object.assign(element.style, { display: "grid", gridTemplateColumns: `repeat(${HERO_SKILLS.max}, minmax(0, 1fr))`, gap: `${TOUCH.gap}px`, flex: "none" });
  element.dataset.controls = "skills";
  element.addEventListener("click", (e) => e.stopPropagation());
  /** 今の表示に使った state の中身（変わったときだけ描き直す） */
  let shown = "";
  /** @type {{ tip: string }[]} */
  const tips = [];
  const buttons = SKILL_KEY_LABELS.slice(0, HERO_SKILLS.max).map((_, slot) => {
    const button = document.createElement("button");
    button.type = "button";
    button.dataset.skill = String(slot);
    const keyLabel = document.createElement("span");
    Object.assign(keyLabel.style, { fontSize: "0.62em", lineHeight: "1", whiteSpace: "nowrap", color: THEME.muted });
    const name = document.createElement("span");
    Object.assign(name.style, { fontSize: "0.68em", lineHeight: "1.15", textAlign: "center", maxWidth: "100%" });
    const hit = createHitMark();
    button.append(keyLabel, name, hit);
    Object.assign(button.style, {
      position: "relative", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: "0", minWidth: "0",
      height: `${TOUCH.toolbarHeight}px`, padding: "0 1px", font: "inherit", lineHeight: "1.1", color: THEME.text, background: THEME.panel,
      border: `1px solid ${THEME.border}`, borderRadius: `${THEME.radius}px`, cursor: "pointer", userSelect: "none", touchAction: "manipulation",
    });
    button.addEventListener("click", () => { if (button.getAttribute("aria-disabled") !== "true") onInput({ type: "skill", slot }); });
    tips.push({ tip: TEXT.skillEmptyTip });
    tooltip.attach(button, () => plainText(tips[slot].tip, keysShown(element)));
    element.append(button);
    return { button, keyLabel, name, hit, glow: createGlow(button) };
  });

  return {
    element,
    update(state, aimingSlot) {
      const playing = state.status === "playing";
      element.style.visibility = playing ? "visible" : "hidden";
      const skills = state.player.skills;
      const signs = skills.map((_, slot) => (playing ? skillSign(state, slot) : null));
      const key = `${skills.map((s, i) => `${s.id}:${s.cd}:${signs[i]}`).join(",")}|${aimingSlot}`;
      if (key === shown) return;
      shown = key;
      buttons.forEach(({ button, keyLabel, name, hit, glow }, slot) => {
        const s = skills[slot];
        const skill = s && skillById(s.id);
        const ready = s !== undefined && s.cd === 0;
        button.setAttribute("aria-disabled", String(!ready));
        name.textContent = skill ? skill.name : "";
        setKeyText(keyLabel, !s ? "" : s.cd > 0 ? `{${SKILL_KEY_LABELS[slot]} }${TEXT.skillCooldown(s.cd)}` : `{${SKILL_KEY_LABELS[slot]}}`);
        keyLabel.style.color = s && s.cd > 0 ? THEME.danger : THEME.muted;
        const sign = signs[slot] ?? null;
        const opening = sign !== null && sign !== "hit";
        glow(opening);
        hit.style.display = sign === "hit" ? "" : "none";
        tips[slot].tip = skill ? TEXT.skillButtonTip(SKILL_KEY_LABELS[slot], skill.name, heroDesc(skill), s.cd) + (sign ? `\n${BOARD_TEXT.opening[sign]}` : "") : TEXT.skillEmptyTip;
        button.style.opacity = ready ? "1" : skill ? "0.55" : "0.35"; // 押せなくはしない（説明は見られる。使えないときは core が受け付けない）
        button.style.cursor = ready ? "pointer" : "default";
        button.style.borderColor = aimingSlot === slot || opening ? THEME.accent : sign === "hit" ? SKILL_HIT.color : THEME.border;
      });
    },
  };
}
