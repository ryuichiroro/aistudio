// 一時的な効果（バフ・デバフ）の表示（GD 62 章）: 効果の一覧（DOM を使わない）と、札・盤面の印。描画のみ。
import { createSpriteCanvas } from "@kit/pixel";
import { CHAIN_TEXT, EFFECTS, EFFECT_ICON_SCALE, EFFECT_MARK, EFFECT_TEXT, POISON_TEXT } from "../data/effects.js";
import { BURN, BURN_TEXT } from "../data/burn.js";
import { EFFECT_ICONS, SPRITE_SIZE } from "../data/sprites/index.js";
import { boostParts, buffParts } from "../core/buffs.js";
import { burnLoss, poisonLoss } from "../core/poison.js";
import { fervorUp } from "../core/hero-synergy.js";
import { mendRate, takenRate } from "../core/passive-effects.js";
import { chainUp, chainView } from "../core/skill-chain.js";
import { burnStage, venomsOf } from "../core/skills.js";
import { SKILL_RULES } from "../data/skills.js";
import { THEME } from "../data/view.js";
import { belowBossBar } from "../data/board-view.js";
import { OBJECTIVE_VIEW } from "../data/first-steps.js";
import { makePixelated } from "./sprite-cache.js";

/** @typedef {import("../core/reduce.js").GameState} GameState */
/** @typedef {import("../core/skill-ai.js").Unit} Unit 主人公・仲間・敵 */
/** 効果 1 つ。turns は残りターン（ターンで切れなければ null）、total は同じ能力に重なっているときの合わせた倍率（GD 63 章。毒なら重なっている数）、stage は炎上の段階、hurt は受けるダメージ（炎上）か会心（かすみ）の増える割合（味方は 0。GD 262・264 章）、chain は技つなぎの今の連続と次の見込み @typedef {{ id: keyof typeof EFFECTS, turns: number | null, amount: number, total?: number, stage?: number, hurt?: number, chain?: import("../core/skill-chain.js").ChainView }} Effect */

/**
 * unit にかかっている効果（良いもの → 悪いものの順。能力アップは重ねた分を 1 つずつ）。主人公だけ、この階の間の効果なども入る。奮い立ちは主人公と仲間。
 * @param {GameState} state
 * @param {Unit} unit
 * @returns {Effect[]}
 */
export function unitEffects(state, unit) {
  /** @type {Effect[]} */
  const out = [];
  const add = (/** @type {Effect["id"]} */ id, /** @type {number | null} */ turns, amount = 0, /** @type {number | undefined} */ total = undefined) => { out.push({ id, turns, amount, ...(total === undefined ? {} : { total }) }); };
  const hero = !("species" in unit);
  if (state.boost && state.boost.turns > 0 && (hero || state.allies.some((a) => a === unit))) {
    const parts = boostParts(state.boost);
    for (const p of parts) add("boost", p.turns, p.rate, parts.length > 1 ? state.boost.rate : undefined);
  }
  for (const [key, up, down] of /** @type {const} */ ([["atk", "atkUp", "atkDown"], ["def", "defUp", "defDown"]])) {
    const parts = buffParts(unit.buff).filter((p) => p[key] !== 1);
    for (const p of parts) add(p[key] > 1 ? up : down, p.turns, p[key], parts.length > 1 ? unit.buff?.[key] : undefined);
  }
  if ("galeUp" in unit && unit.galeUp) add("gale", null, unit.galeUp);
  if ("beat" in unit && unit.beat) add("beat", unit.beat.turns, unit.beat.rate);
  if (state.breath && (hero || state.allies.some((a) => a === unit))) add("breath", state.breath.turns, state.breath.rate * mendRate(state.player) * (hero ? takenRate(state.player) : 1)); // 早い治りと体力も入れた、実際の割合
  if ("ward" in unit && unit.ward) add("ward", unit.ward);
  if ("spurUp" in unit && unit.spurUp) add("spur", null, unit.spurUp);
  if (hero && state.player.link) out.push({ id: "chain", turns: state.player.link.turns, amount: chainUp(state.player), chain: chainView(state) });
  if (hero && fervorUp(state.player) > 0) add("fervor", null, fervorUp(state.player));
  if (state.quarry && "species" in unit && unit.id === state.quarry.id) add("quarry", state.quarry.turns, state.quarry.rate);
  const sleep = unit.ail.sleep + ("sleep" in unit ? unit.sleep : 0);
  if (sleep > 0) add("sleep", sleep);
  if (unit.ail.poison > 0) add("poison", unit.ail.poison, poisonLoss(state, unit), venomsOf(unit.ail).length);
  const stage = burnStage(unit);
  if (stage > 0) out.push({ id: "burn", turns: unit.ail.burn ?? 0, amount: burnLoss(state, unit), stage, hurt: state.monsters.some((m) => m === unit) ? BURN.hurt[stage - 1] : 0 });
  if (unit.ail.bind > 0) add("bind", unit.ail.bind);
  if (unit.ail.enchant) add("enchant", unit.ail.enchant);
  if (unit.ail.haze) out.push({ id: "haze", turns: unit.ail.haze, amount: 0, hurt: state.monsters.some((m) => m === unit) ? SKILL_RULES.hazeCrit : 0 });
  if (hero) {
    if (state.charm) add("charm", null);
    if (state.recruitBonus > 0) add("recruit", null, state.recruitBonus);
    if ((state.nushiLure ?? 1) > 1) add("lure", null, state.nushiLure);
  }
  return out.sort((a, b) => Number(EFFECTS[b.id].good) - Number(EFFECTS[a.id].good));
}

/** 名前（炎上は段階つき） @param {Effect} e @returns {string} */
const nameOf = (e) => (e.stage ? BURN_TEXT.name(e.stage) : EFFECTS[e.id].name);

/** 技つなぎの見出し: 名前・今の倍率・残り @param {Effect} e @returns {string} */
const headOf = (e) => CHAIN_TEXT.head(EFFECTS[e.id].name, e.amount, e.turns ?? 0);

/** 札の読み上げの短い文（名前と残りターン） @param {Effect} e @returns {string} */
export function effectChip(e) {
  if (e.chain) return headOf(e);
  return EFFECT_TEXT.chip(nameOf(e), e.turns) + (e.id === "poison" || e.id === "burn" ? POISON_TEXT.chip(e.amount) : "");
}

/** 盤面で乗せたときと敵のメニューに出す行: 名前・残りターン・短い効果 @param {GameState} state @param {Unit} unit @returns {string[]} */
export const effectBriefs = (state, unit) => unitEffects(state, unit).map((e) => EFFECT_TEXT.line(nameOf(e), e.turns, EFFECTS[e.id].brief(e.amount, e.hurt ?? 0)));

/** 効果の説明。重なっていれば合わせた倍率も @param {Effect} e @returns {string} */
function describe(e) {
  if (e.chain) return EFFECTS[e.id].tip(e.amount, 0) + CHAIN_TEXT.view(e.chain);
  return EFFECTS[e.id].tip(e.amount, e.hurt ?? 0) + (e.id === "poison" ? POISON_TEXT.stack(e.total ?? 1) : e.total === undefined ? "" : EFFECT_TEXT.total(e.total));
}

/** 乗せたときの説明 @param {Effect} e @returns {string} */
export function effectTip(e) {
  return e.chain ? EFFECT_TEXT.tip(headOf(e), null, describe(e)) : EFFECT_TEXT.tip(nameOf(e), e.turns, describe(e));
}

/**
 * ステータス画面の行（効果ごとの説明。なければ空で、見出しごと出さない）。
 * @param {GameState} state
 * @param {Unit} unit
 * @returns {string[]}
 */
export function effectLines(state, unit) {
  return unitEffects(state, unit).map((e) => (e.chain ? EFFECT_TEXT.row(headOf(e), null, describe(e)) : EFFECT_TEXT.row(nameOf(e), e.turns, describe(e))));
}

/**
 * 効果の札: アイコンと残りターンの数字（ターンで切れないものはアイコンだけ）。技つなぎは今の倍率も出す。枠と数字は、良い効果なら緑、悪い効果なら赤。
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
  const stage = e.stage || e.chain ? [document.createElement("b")] : []; // 炎上の段階と技つなぎの倍率は、残りターンと見分けられるように効果の色で
  for (const b of stage) { b.textContent = e.chain ? CHAIN_TEXT.rate(e.amount) : BURN_TEXT.stage(e.stage ?? 1); b.style.color = EFFECTS[e.id].color; }
  el.append(icon, ...stage, ...(e.turns === null ? [] : [String(e.turns)]));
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
  Object.assign(element.style, { position: "absolute", left: "4px", top: belowBossBar(OBJECTIVE_VIEW.effectsTop), maxWidth: "var(--effects-width, 60%)", display: "flex", flexWrap: "wrap", gap: "3px", pointerEvents: "none" });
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
 * 盤面のキャラの左上に、効果ごとの小さな三角（良い効果は上向き、悪い効果は下向き）を並べる。同じ効果が重なっていても印は 1 つ。数が多いときは、隣のマスにはみ出さないように詰める。
 * @param {CanvasRenderingContext2D} ctx
 * @param {readonly Effect[]} effects
 * @param {number} left キャラの左上（デバイスピクセル）
 * @param {number} top
 * @param {number} scale 1 ドットの大きさ
 */
export function drawEffectMarks(ctx, effects, left, top, scale) {
  const size = EFFECT_MARK.size * scale;
  const kinds = effects.filter((e, i) => effects.findIndex((x) => x.id === e.id) === i);
  const step = Math.min(size + EFFECT_MARK.gap * scale, (SPRITE_SIZE * scale - size) / Math.max(1, kinds.length - 1));
  const y = top + EFFECT_MARK.top * scale;
  kinds.forEach((e, i) => {
    const x = left + i * step;
    const [base, tip] = EFFECTS[e.id].good ? [y + size, y] : [y, y + size];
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
