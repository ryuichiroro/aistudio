// 主人公のスキルのボタン 6 つ（GD 21.1）。常に出し、押すとキーと同じ入力を渡す。クールタイム中は残りのターン数を出す。今がねらい目のスキル（状態異常の決め技）は光り、今、敵に当たるスキルには動かない枠と ◎ が付く（GD 154 章）。描画のみ。
import { createButton, setDisabled, setLine } from "./button.js";
import { HERO_SKILLS, skillById } from "../data/skills.js";
import { heroDesc } from "../data/hero-synergy.js";
import { SKILL_KEY_LABELS } from "../data/keys.js";
import { keysShown, plainText, setKeyText } from "./key-text.js";
import { BUTTON } from "../data/design.js";
import { SKILL_NAME, THEME, TOUCH, TEXT } from "../data/view.js";
import { BOARD_TEXT, SKILL_HIT } from "../data/board-view.js";
import { skillSign } from "../core/skill-choice.js";
import { phrases, setPhrases } from "./phrase.js";
import { createGlow } from "./glow.js";

/** @typedef {import("../core/reduce.js").GameState} GameState */
/** @typedef {import("../data/keys.js").KeyAction} KeyAction */

/** スキルのボタンに出す名前。語の切れ目のない長い名前（甲羅がため）は、真ん中で折り返せるようにする @param {string} name @returns {string} */
export function skillLabel(name) {
  const text = phrases(name), half = Math.floor(name.length / 2);
  return text === name && name.length >= SKILL_NAME.chars ? phrases(name.slice(0, half)) + "\u200b" + name.slice(half) : text;
}

/** 今、敵に当たる印（ボタンの右上の ◎）。親は position: relative にする @returns {HTMLElement} */
export function createHitMark() {
  const hit = document.createElement("span");
  hit.textContent = SKILL_HIT.mark;
  hit.dataset.hit = "";
  hit.setAttribute("aria-hidden", "true");
  Object.assign(hit.style, { position: "absolute", top: "calc(-4px - var(--line, 0px) - var(--edge, 0px))", right: "-3px", fontSize: `${SKILL_HIT.px}px`, lineHeight: "1", color: SKILL_HIT.color, background: THEME.panel, borderRadius: "50%", pointerEvents: "none" });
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
    const button = createButton("", () => onInput({ type: "skill", slot }), { layout: "tool" });
    button.dataset.skill = String(slot);
    const keyLabel = document.createElement("span");
    Object.assign(keyLabel.style, { fontSize: "max(0.62em, var(--read-min, 0px), var(--small-text, 0px))", lineHeight: "1", whiteSpace: "nowrap", color: BUTTON.note });
    const name = document.createElement("span");
    Object.assign(name.style, { fontSize: `${SKILL_NAME.em}em`, lineHeight: "1.15", textAlign: "center", maxWidth: "100%" });
    const hit = createHitMark();
    button.append(keyLabel, name, hit);
    Object.assign(button.style, {
      position: "relative", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: "0",
      height: `var(--skill-height, ${TOUCH.toolbarHeight}px)`, padding: "0 var(--skill-pad, 1px)", lineHeight: "1.1", userSelect: "none",
    });
    tips.push({ tip: TEXT.skillEmptyTip });
    tooltip.attach(button, () => plainText(phrases(tips[slot].tip), keysShown(element)), { keepWords: true });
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
        setDisabled(button, !ready);
        setPhrases(name, "").textContent = skill ? skillLabel(skill.name) : "";
        name.style.wordBreak = "var(--skill-break, keep-all)"; // 4 文字が入らない横向きのスマホだけ、語の途中でも折る
        const size = skill?.name.length === SKILL_NAME.chars ? `max(var(--read-min, 0px), min(${SKILL_NAME.em}em, var(--skill-char, ${SKILL_NAME.em}em)))` : `${SKILL_NAME.em}em`;
        name.style.fontSize = `max(var(--small-text, 0px), ${size})`;
        setKeyText(keyLabel, !s ? "" : s.cd > 0 ? `{${SKILL_KEY_LABELS[slot]} }${TEXT.skillCooldown(s.cd)}` : `{${SKILL_KEY_LABELS[slot]}}`);
        keyLabel.style.color = s && s.cd > 0 ? THEME.danger : BUTTON.note;
        const sign = signs[slot] ?? null;
        const opening = sign !== null && sign !== "hit";
        glow(opening);
        hit.style.display = sign === "hit" ? "" : "none";
        tips[slot].tip = skill ? TEXT.skillButtonTip(SKILL_KEY_LABELS[slot], skill.name, heroDesc(skill), s.cd) + (sign ? `\n${BOARD_TEXT.opening[sign]}` : "") : TEXT.skillEmptyTip;
        button.style.opacity = skill ? "1" : "0.35"; // 押せなくはしない（説明は見られる。使えないときは core が受け付けない）
        setLine(button, aimingSlot === slot || opening ? THEME.accent : sign === "hit" ? SKILL_HIT.color : null);
      });
    },
  };
}
