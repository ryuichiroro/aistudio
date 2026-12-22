// 強化合成の画面（GD 176 章）: 相手選びと、受け継ぐもの選び・結果の見比べ。描画のみ。
import { CARD_TEXT, DIFF_MARKS } from "../data/monster-card.js";
import { FUSE_COLORS, FUSE_TEXT } from "../data/fuse.js";
import { STAT_KEYS } from "../data/rules.js";
import { skillById } from "../data/skills.js";
import { PLAY_TEXT } from "../data/play-text.js";
import { THEME } from "../data/view.js";
import { allyPower } from "../core/effective.js";
import { baseOf, fusedAlly, fuseIvs, fuseSkills, isRare, materialOf, needsForget, planReady, sameLineage } from "../core/fuse.js";
import { monsterName } from "../core/monster.js";
import { slotSkill } from "../core/skills.js";
import { fuseOptions } from "../input/fuse.js";
import { withoutBuff } from "./card-model.js";
import { setKeyText } from "./key-text.js";

/** @typedef {import("../core/reduce.js").GameState} GameState */
/** @typedef {import("../core/fuse.js").FusePlan} FusePlan */
/** @typedef {import("../input/fuse.js").FuseView} FuseView */

/**
 * 合成の画面の中身。
 * @param {GameState} state
 * @param {FuseView} view
 * @param {(cmd: import("./overlay.js").UiCommand) => void} onUi
 * @param {import("@kit/tooltip").Tooltip} tooltip スキルの説明
 * @returns {{ title: string, body: HTMLElement[], confirm: string | null } | null} 開けなければ null。confirm は決めるボタンの文（まだ決められなければ null）
 */
export function fusePanel(state, view, onUi, tooltip) {
  const found = view.base === null ? null : baseOf(state, view.base);
  const base = found && withoutBuff(found);
  const material = view.material === null ? null : materialOf(state, view.material);
  if (!base || !material || !view.plan) {
    const known = base ?? material;
    if (!known) return null;
    const list = box({ display: "flex", flexDirection: "column", gap: "8px" });
    list.append(...fuseOptions(state, view).map((o, i) => choice(`{${i + 1}. }${o.label}`, false, () => onUi({ type: "fusePick", id: o.id }), o.disabled, "confirm")));
    return { title: base ? FUSE_TEXT.pickMaterial(monsterName(known)) : FUSE_TEXT.pickBase(monsterName(known)), body: [small(FUSE_TEXT.pickNote), list], confirm: null };
  }
  const plan = view.plan;
  const change = (/** @type {Partial<FusePlan>} */ part) => onUi({ type: "fusePlan", plan: { ...plan, ...part } });
  const ready = planReady(base, material, plan);
  const next = fusedAlly(base, material, plan, state.fuseUp);
  const ivs = fuseIvs(base, material).map((k) => choice(FUSE_TEXT.iv(CARD_TEXT.statLabels[k], base.ivs[k], material.ivs[k]), plan.iv === k, () => change({ iv: plan.iv === k ? null : k })));
  const skills = fuseSkills(base, material).map(({ id, up }) => {
    const { name, desc, cooldown } = skillById(id);
    const b = choice(up ? FUSE_TEXT.skillUp(name) : name, plan.skill === id, () => change({ skill: plan.skill === id ? null : id, forget: null }));
    tooltip.attach(b, () => CARD_TEXT.skillTip(name, desc, 0));
    return { id, b, text: `${name} — ${desc}（クールタイム ${cooldown}）` };
  });
  const body = [
    small(FUSE_TEXT.value(base.fuse ?? 0, next.fuse ?? 0, sameLineage(base, material), isRare(material))),
    statRows(allyPower(base), allyPower(next)),
    section(FUSE_TEXT.ivHead, ivs, FUSE_TEXT.ivNone),
    section(FUSE_TEXT.skillHead, skills.map((s) => s.b), FUSE_TEXT.skillNone),
    ...skills.filter((s) => s.id === plan.skill).map((s) => small(s.text)),
  ];
  if (needsForget(base, plan.skill)) {
    body.push(section(FUSE_TEXT.forgetHead, base.skills.map((s, i) => {
      const k = slotSkill(s);
      const b = choice(k.name, plan.forget === i, () => change({ forget: plan.forget === i ? null : i }));
      tooltip.attach(b, () => CARD_TEXT.skillTip(k.name, k.desc, s.cd));
      return b;
    }), ""));
  }
  const welcome = view.base === "offer"; // 入れ替えで迎える（GD 177 章）
  body.push(small(welcome ? FUSE_TEXT.welcomeNote : FUSE_TEXT.turnNote));
  return { title: FUSE_TEXT.title(monsterName(base), monsterName(material)), body, confirm: !ready ? null : welcome ? FUSE_TEXT.welcome(monsterName(base), monsterName(material)) : FUSE_TEXT.confirm(monsterName(material)) };
}

/** 能力値の前と後 @param {import("../core/stats.js").Stats} before @param {import("../core/stats.js").Stats} after @returns {HTMLElement} */
function statRows(before, after) {
  const el = box({ display: "flex", flexWrap: "wrap", gap: "2px 14px" });
  for (const key of STAT_KEYS) {
    const up = after[key] - before[key];
    const row = document.createElement("span");
    row.textContent = up > 0 ? `${PLAY_TEXT.compareStat(CARD_TEXT.statLabels[key], before[key], after[key])} ${DIFF_MARKS.up.text}${up}` : `${CARD_TEXT.statLabels[key]} ${after[key]}`;
    row.style.color = up > 0 ? DIFF_MARKS.up.color : THEME.muted;
    el.append(row);
  }
  return el;
}

/** @param {string} head @param {HTMLElement[]} items @param {string} none 候補がないときの文 @returns {HTMLElement} */
function section(head, items, none) {
  const el = box({ display: "flex", flexDirection: "column", gap: "4px" });
  const row = box({ display: "flex", flexWrap: "wrap", gap: "6px" });
  row.append(...(items.length > 0 ? items : [small(none)]));
  el.append(small(head), row);
  return el;
}

/** 押して選ぶボタン（選んでいるものは枠を目立たせる） @param {string} label @param {boolean} picked @param {() => void} onClick @param {boolean} [disabled] @param {"cursor" | "confirm"} [sound] @returns {HTMLButtonElement} */
function choice(label, picked, onClick, disabled = false, sound = "cursor") {
  const b = document.createElement("button");
  b.type = "button";
  if (disabled) b.setAttribute("aria-disabled", "true");
  b.dataset.choiceSound = sound;
  b.setAttribute("aria-pressed", String(picked));
  setKeyText(b, label);
  Object.assign(b.style, {
    font: "inherit", textAlign: "left", background: "transparent", padding: "6px 10px", minHeight: "36px", borderRadius: `${THEME.radius}px`,
    color: disabled ? THEME.disabled : picked ? FUSE_COLORS.picked : THEME.text, border: `1px solid ${picked ? FUSE_COLORS.picked : THEME.border}`, cursor: disabled ? "default" : "pointer",
  });
  b.addEventListener("click", () => { if (!disabled) onClick(); });
  return b;
}

/** @param {string} text @returns {HTMLElement} 小さな説明 */
function small(text) {
  const el = box({ color: THEME.muted, fontSize: "0.85em" });
  el.textContent = text;
  return el;
}

/** @param {Partial<CSSStyleDeclaration>} style @returns {HTMLElement} */
function box(style) {
  const el = document.createElement("div");
  Object.assign(el.style, style);
  return el;
}
