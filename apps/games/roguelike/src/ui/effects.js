// 一時的な効果（バフ・デバフ）の表示（GD 62 章）: 効果の一覧（DOM を使わない）と、札・盤面の印。描画のみ。
import { createSpriteCanvas } from "@kit/pixel";
import { EFFECTS, EFFECT_ICON_SCALE, EFFECT_MARK, EFFECT_TEXT } from "../data/effects.js";
import { EFFECT_ICONS } from "../data/sprites/index.js";
import { THEME } from "../data/view.js";
import { makePixelated } from "./sprite-cache.js";

/** @typedef {import("../core/reduce.js").GameState} GameState */
/** @typedef {import("../core/skill-ai.js").Unit} Unit 主人公・仲間・敵 */
/** 効果 1 つ。turns は残りターン（ターンで切れなければ null） @typedef {{ id: keyof typeof EFFECTS, turns: number | null, amount: number }} Effect */

/**
 * unit にかかっている効果（良いもの → 悪いものの順）。主人公だけ、この階の間の効果なども入る。奮い立ちは主人公と仲間。
 * @param {GameState} state
 * @param {Unit} unit
 * @returns {Effect[]}
 */
export function unitEffects(state, unit) {
  /** @type {Effect[]} */
  const out = [];
  const add = (/** @type {Effect["id"]} */ id, /** @type {number | null} */ turns, amount = 0) => { out.push({ id, turns, amount }); };
  const hero = !("species" in unit);
  if (state.boost && state.boost.turns > 0 && (hero || state.allies.some((a) => a === unit))) add("boost", state.boost.turns, state.boost.rate);
  const buff = unit.buff;
  if (buff && buff.atk !== 1) add(buff.atk > 1 ? "atkUp" : "atkDown", buff.turns, buff.atk);
  if (buff && buff.def !== 1) add(buff.def > 1 ? "defUp" : "defDown", buff.turns, buff.def);
  const sleep = unit.ail.sleep + ("sleep" in unit ? unit.sleep : 0);
  if (sleep > 0) add("sleep", sleep);
  if (unit.ail.poison > 0) add("poison", unit.ail.poison);
  if (unit.ail.bind > 0) add("bind", unit.ail.bind);
  if (hero) {
    if (state.charm) add("charm", null);
    if (state.recruitBonus > 0) add("recruit", null, state.recruitBonus);
    if ((state.nushiLure ?? 1) > 1) add("lure", null, state.nushiLure);
  }
  return out.sort((a, b) => Number(EFFECTS[b.id].good) - Number(EFFECTS[a.id].good));
}

/** マスの説明に出す短い文（名前と残りターン） @param {Effect} e @returns {string} */
export function effectChip(e) {
  return EFFECT_TEXT.chip(EFFECTS[e.id].name, e.turns);
}

/** 乗せたときの説明 @param {Effect} e @returns {string} */
export function effectTip(e) {
  return EFFECT_TEXT.tip(EFFECTS[e.id].name, e.turns, EFFECTS[e.id].tip(e.amount));
}

/**
 * ステータス画面の行（見出しと、効果ごとの説明）。
 * @param {GameState} state
 * @param {Unit} unit
 * @returns {string[]}
 */
export function effectLines(state, unit) {
  const rows = unitEffects(state, unit).map((e) => EFFECT_TEXT.row(EFFECTS[e.id].name, e.turns, EFFECTS[e.id].tip(e.amount)));
  return rows.length > 0 ? [EFFECT_TEXT.title, ...rows] : [`${EFFECT_TEXT.title} ${EFFECT_TEXT.none}`];
}

/**
 * 効果の札: アイコンと残りターンの数字（ターンで切れないものはアイコンだけ）。枠と数字は、良い効果なら緑、悪い効果なら赤。
 * @param {Effect} e
 * @returns {HTMLElement}
 */
export function createEffectChip(e) {
  const el = document.createElement("span");
  const color = EFFECTS[e.id].good ? THEME.success : THEME.danger;
  const { rows, palette } = EFFECT_ICONS[e.id];
  const icon = createSpriteCanvas(rows, palette, EFFECT_ICON_SCALE);
  makePixelated(icon);
  icon.style.flex = "none";
  el.append(icon, ...(e.turns === null ? [] : [String(e.turns)]));
  el.setAttribute("aria-label", effectChip(e));
  el.dataset.effect = e.id;
  Object.assign(el.style, { display: "inline-flex", alignItems: "center", gap: "4px", padding: "2px 4px", fontSize: "0.9em", lineHeight: "1", whiteSpace: "nowrap", color, background: THEME.overlay, border: `1px solid ${color}`, borderRadius: `${THEME.radius}px` });
  return el;
}

/**
 * 盤面の左上に重ねる、主人公の効果の札。下のマスを押せるように自分は操作を受けず、説明は盤面のツールチップが tipAt で聞く。
 * @returns {{ element: HTMLElement, update: (state: GameState) => void, tipAt: (x: number, y: number) => import("@kit/tooltip").AreaTip | null }}
 */
export function createEffectBar() {
  const element = document.createElement("div");
  Object.assign(element.style, { position: "absolute", left: "4px", top: "4px", maxWidth: "60%", display: "flex", flexWrap: "wrap", gap: "3px", pointerEvents: "none" });
  element.dataset.bar = "effects";
  /** @type {{ el: HTMLElement, tip: string }[]} */
  let chips = [];
  return {
    element,
    update(state) {
      chips = unitEffects(state, state.player).map((e) => ({ el: createEffectChip(e), tip: effectTip(e) }));
      element.replaceChildren(...chips.map((c) => c.el));
    },
    tipAt(x, y) {
      for (const c of chips) {
        const r = c.el.getBoundingClientRect();
        if (x >= r.left && x <= r.right && y >= r.top && y <= r.bottom) return { text: c.tip, rect: r };
      }
      return null;
    },
  };
}

/**
 * 盤面のキャラの左上に、効果ごとの小さな三角（良い効果は上向き、悪い効果は下向き）を並べる。
 * @param {CanvasRenderingContext2D} ctx
 * @param {readonly Effect[]} effects
 * @param {number} left キャラの左上（デバイスピクセル）
 * @param {number} top
 * @param {number} scale 1 ドットの大きさ
 */
export function drawEffectMarks(ctx, effects, left, top, scale) {
  const size = EFFECT_MARK.size * scale;
  effects.forEach((e, i) => {
    const x = left + i * (size + EFFECT_MARK.gap * scale);
    const [base, tip] = EFFECTS[e.id].good ? [top + size, top] : [top, top + size];
    ctx.beginPath();
    ctx.moveTo(x, base);
    ctx.lineTo(x + size, base);
    ctx.lineTo(x + size / 2, tip);
    ctx.closePath();
    ctx.strokeStyle = EFFECT_MARK.rim;
    ctx.lineWidth = scale;
    ctx.stroke();
    ctx.fillStyle = EFFECTS[e.id].color;
    ctx.fill();
  });
}
