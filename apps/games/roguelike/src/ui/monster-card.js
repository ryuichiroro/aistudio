// モンスターのカード（GD 38 章）: 絵・名前・ランク・個体値・能力値・スキル・装備。中身は ui/card-model.js が作る。描画のみ。
import { createSpriteCanvas } from "@kit/pixel";
import { THEME } from "../data/view.js";
import { BADGE_COLORS, CARD_TEXT, DIFF_MARKS, MONSTER_CARD, RANK_COLORS } from "../data/monster-card.js";
import { FX_COLORS } from "../data/fx.js";
import { MONSTER_SPRITES } from "../data/sprites/index.js";
import { cardModel } from "./card-model.js";
import { makePixelated } from "./sprite-cache.js";
import { rankGlow } from "./rank-aura.js";
import { withSparkle } from "./sparkle.js";

/** @typedef {import("../core/monster.js").Ally} Ally */

/**
 * カードを作る。
 * @param {Ally} ally
 * @param {import("@kit/tooltip").Tooltip} tooltip スキルの説明（乗せる・長押し）
 * @param {{ rival?: Ally, big?: boolean, heading?: string, notes?: string[], action?: HTMLElement }} [options]
 *   rival は比べる相手（高い・低いの印を付ける）、big は大きな絵、heading は上に出す見出し（あれば枠も目立たせる）、notes は下に足す行、action はボタン（big ならいちばん下、そうでなければ名前の行の右。狭ければ次の行）
 * @returns {HTMLElement}
 */
export function createMonsterCard(ally, tooltip, { rival, big = false, heading, notes = [], action } = {}) {
  const m = cardModel(ally, rival);
  const el = box({
    display: "flex", flexDirection: "column", gap: "6px", padding: "8px 10px", boxSizing: "border-box", minWidth: "0",
    border: heading ? `2px solid ${THEME.accent}` : `1px solid ${THEME.border}`, borderRadius: `${THEME.radius}px`, background: heading ? THEME.background : "transparent",
  });
  el.dataset.card = String(ally.id);
  if (heading) el.append(text(heading, { color: THEME.accent, fontWeight: "bold" }));

  const head = box({ display: "flex", flexWrap: big ? "nowrap" : "wrap", alignItems: "center", gap: "6px 10px" });
  const titles = box({ flex: `1 1 ${big ? 0 : MONSTER_CARD.titleMin}px`, minWidth: "0" });
  const nameRow = box({ display: "flex", flexWrap: "wrap", alignItems: "center", columnGap: "8px" });
  nameRow.append(text(m.name, { fontSize: big ? "1.3em" : "1.1em", fontWeight: "bold" }), rankMark(m.rank, big));
  if (m.species) nameRow.append(text(CARD_TEXT.species(m.species), { fontSize: "0.8em", color: THEME.muted }));
  for (const b of m.badges) nameRow.append(text(CARD_TEXT.badges[b], { fontSize: "0.8em", padding: "0 5px", color: BADGE_COLORS[b], border: `1px solid ${BADGE_COLORS[b]}`, borderRadius: `${THEME.radius}px` }));
  const sub = box({ display: "flex", flexWrap: "wrap", columnGap: "12px" });
  const total = text(CARD_TEXT.ivTotal(m.total.value), {});
  total.append(diffMark(m.total.diff));
  sub.append(text(CARD_TEXT.level(m.level), {}), total);
  titles.append(nameRow, sub);
  head.append(picture(ally, big ? MONSTER_CARD.bigScale : MONSTER_CARD.spriteScale), titles);

  const body = box({ display: "flex", flexWrap: "wrap", gap: "6px 16px", fontSize: "0.92em" });
  const info = box({ flex: `1 1 ${MONSTER_CARD.infoMin}px`, minWidth: "0" });
  info.append(skillList(m.skills, tooltip), equipmentList(m.equipment));
  body.append(statTable(m.stats), info);
  el.append(head, body);
  for (const n of notes) el.append(text(n, { fontSize: "0.92em" }));
  if (action && big) { action.style.marginTop = "auto"; el.append(action); }
  else if (action) { action.style.marginLeft = "auto"; head.append(action); }
  return el;
}

/**
 * 絵（色違いはその色でキラキラし、ぬしと S ランクは光をまとう）。
 * @param {Ally} ally
 * @param {number} scale
 * @returns {HTMLElement}
 */
function picture(ally, scale) {
  const sprite = MONSTER_SPRITES[ally.species];
  const canvas = createSpriteCanvas(sprite.frames[0], ally.shiny ? sprite.shinyPalette : sprite.palette, scale);
  makePixelated(canvas);
  canvas.style.flex = "none";
  canvas.style.filter = [ally.nushi ? `drop-shadow(0 0 ${scale}px ${FX_COLORS.nushi})` : "", rankGlow(ally, scale)].filter(Boolean).join(" ");
  return withSparkle(canvas, ally.shiny ? "shiny" : null);
}

/** @param {string} rank @param {boolean} big @returns {HTMLElement} 色付きの大きなランクの印 */
function rankMark(rank, big) {
  const color = RANK_COLORS[rank];
  const el = text(rank, { color, border: `2px solid ${color}`, borderRadius: `${THEME.radius}px`, padding: "0 7px", lineHeight: "1.2", fontWeight: "bold", fontSize: big ? "1.7em" : "1.35em" });
  el.dataset.rank = rank;
  return el;
}

/**
 * 能力の表: 能力の名前・個体値（★ と数字）・能力値。印の幅はいつも空けておき、列をそろえる。
 * @param {import("./card-model.js").StatRow[]} rows
 * @returns {HTMLElement}
 */
function statTable(rows) {
  const el = box({
    display: "grid", gridTemplateColumns: "max-content max-content max-content 1em max-content 1em", columnGap: "5px", alignContent: "start",
    flex: `1 1 ${MONSTER_CARD.statsMin}px`, minWidth: "0", whiteSpace: "nowrap",
  });
  const ivHead = text(CARD_TEXT.columnIv, { color: THEME.muted, gridColumn: "2 / 5" });
  el.append(text("", {}), ivHead, text(CARD_TEXT.columnStat, { color: THEME.muted, gridColumn: "5 / 7" }));
  for (const r of rows) {
    const value = text(r.value, {});
    if (r.bonus) value.append(text(` ${r.bonus}`, { color: THEME.success, fontSize: "0.85em" }));
    el.append(text(r.label, { color: THEME.muted }), text(r.stars, {}), text(String(r.iv), { textAlign: "right" }), diffMark(r.ivDiff), value, diffMark(r.valueDiff));
  }
  return el;
}

/**
 * スキルの名前を並べる。乗せる・長押しで説明。
 * @param {{ name: string, tip: string }[]} skills
 * @param {import("@kit/tooltip").Tooltip} tooltip
 * @returns {HTMLElement}
 */
function skillList(skills, tooltip) {
  const row = box({ display: "flex", flexWrap: "wrap", gap: "3px 6px" });
  for (const s of skills) {
    const chip = text(s.name, { padding: "1px 6px", border: `1px solid ${THEME.border}`, borderRadius: `${THEME.radius}px`, cursor: "help", touchAction: "manipulation" });
    chip.dataset.skillName = s.name;
    tooltip.attach(chip, () => s.tip);
    row.append(chip);
  }
  if (skills.length === 0) row.append(text(CARD_TEXT.none, {}));
  return labeled(CARD_TEXT.skills, row);
}

/** @param {string[]} equipment @returns {HTMLElement} */
function equipmentList(equipment) {
  const list = box({});
  list.append(...(equipment.length > 0 ? equipment : [CARD_TEXT.none]).map((line) => text(line, { display: "block" })));
  const el = labeled(CARD_TEXT.equipment, list);
  el.style.marginTop = "4px";
  return el;
}

/** @param {string} label @param {HTMLElement} content @returns {HTMLElement} 左に見出し、右に中身 */
function labeled(label, content) {
  const el = box({ display: "flex", gap: "8px" });
  Object.assign(content.style, { flex: "1", minWidth: "0" });
  el.append(text(label, { color: THEME.muted, flex: "none", width: "3em" }), content);
  return el;
}

/** @param {import("./card-model.js").Diff} diff @returns {HTMLElement} 上向き / 下向きの印（同じなら空） */
function diffMark(diff) {
  const mark = diff && DIFF_MARKS[diff];
  const el = text(mark ? mark.text : "", mark ? { color: mark.color } : {});
  if (diff) el.dataset.diff = diff;
  return el;
}

/** @param {Partial<CSSStyleDeclaration>} style @returns {HTMLElement} */
function box(style) {
  const el = document.createElement("div");
  Object.assign(el.style, style);
  return el;
}

/** @param {string} content @param {Partial<CSSStyleDeclaration>} style @returns {HTMLElement} */
function text(content, style) {
  const el = document.createElement("span");
  el.textContent = content;
  Object.assign(el.style, style);
  return el;
}
