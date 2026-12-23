// スキルの入れ替え画面（GD 35.2）: 枠が埋まった主人公か仲間が新しいスキルを覚えたがっているとき、新しいスキルと今のスキルの中身を並べ（主人公はレベルアップと同じ 2 行の選択肢。GD 241 章）、忘れるもの（か覚えない）を選ぶ。描画のみ。
import { createButton, setLine } from "./button.js";
import { BUTTON, Z } from "../data/design.js";
import { THEME } from "../data/view.js";
import { PLAY_TEXT as T } from "../data/play-text.js";
import { skillById } from "../data/skills.js";
import { heroName } from "../core/hero-name.js";
import { monsterName } from "../core/monster.js";
import { learnerOf } from "../core/skills.js";
import { setKeyText } from "./key-text.js";
import { createPickCard, fitPairs, moreHint, PICK_HEIGHT, pickModel } from "./pick-card.js";
import { skillFacts } from "./play-text.js";
import { createSpriteCanvas } from "@kit/pixel";
import { CLASSES, CLASS_TEXT, RECOMMEND_BADGE } from "../data/classes.js";
import { ADVICE_TEXT } from "../data/class-advice.js";
import { classAdvice } from "../core/class-advice.js";
import { unlockStep } from "../core/class-lock.js";
import { allyPower } from "../core/effective.js";
import { createMonsterCard } from "./monster-card.js";
import { createStatChanges } from "./stat-changes.js";

/** @typedef {import("../core/reduce.js").GameState} GameState */

/**
 * 画面を作る。state.skillOffer のときだけ出す（hidden なら出さない）。
 * @param {{ onLearn: (forget: number | null) => void }} handlers forget は忘れる番目、null は覚えない
 * @param {import("@kit/tooltip").Tooltip} [tooltip] 仲間のカードのスキルの説明（クラスを選ぶ画面。GD 157 章）と、主人公のスキルの詳しい説明
 * @returns {{ element: HTMLElement, update: (state: GameState, hidden: boolean) => void }}
 */
export function createLearnDialog(handlers, tooltip) {
  const element = document.createElement("div");
  Object.assign(element.style, {
    position: "fixed", left: "50%", top: "50%", transform: "translate(-50%, -50%)", display: "none", zIndex: Z.confirm, boxSizing: "border-box",
    flexDirection: "column", gap: "8px", padding: "12px 14px", width: "min(calc(94 * var(--vw, 1vw)), 720px)", maxHeight: "calc(92 * var(--dvh, 1dvh))", overflowY: "auto",
    background: THEME.panel, border: `1px solid ${THEME.accent}`, borderRadius: `${THEME.radius}px`,
  });
  element.dataset.dialog = "learn";
  element.addEventListener("click", (e) => e.stopPropagation());

  let shown = "";
  return {
    element,
    update(state, hidden) {
      const pick = state.status === "playing" && !hidden && !state.skillOffer ? state.allyPick : null;
      if (pick) { // 仲間のクラスかスキルの選択（GD 157 章）
        const key = JSON.stringify(pick);
        element.style.display = "flex";
        if (key !== shown) { shown = key; element.replaceChildren(...pickRows(state, pick, handlers.onLearn, tooltip)); element.scrollTop = 0; }
        return;
      }
      const offer = state.status === "playing" && !hidden ? state.skillOffer : null;
      const unit = offer && learnerOf(state, offer);
      element.style.display = offer && unit ? "flex" : "none";
      if (!offer || !unit) { shown = ""; return; }
      const key = `${offer.who}:${offer.skill}:${unit.skills.map((s) => s.id).join(",")}`;
      if (key === shown) return;
      shown = key;
      const hero = offer.who === "player";
      const name = hero ? heroName(state) : monsterName(/** @type {import("../core/monster.js").Ally} */ (unit));
      const grid = document.createElement("div");
      Object.assign(grid.style, { display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 260px), 1fr))", gap: "6px" });
      const heroCard = (/** @type {string} */ id, /** @type {number | null} */ index) =>
        createPickCard(pickModel(state.player, { kind: "skill", id }), { index, onPick: index === null ? undefined : () => handlers.onLearn(index), tooltip, beside: element });
      grid.append(...unit.skills.map((s, i) => {
        if (hero) return heroCard(s.id, i);
        const b = card(T.learnForget(i, skillById(s.id).name), skillFacts(s.id, false).lines, "button");
        b.addEventListener("click", () => handlers.onLearn(i));
        return b;
      }));
      const skip = card(T.learnSkip, [], "button");
      skip.dataset.choiceSound = "cancel";
      skip.style.textAlign = "center";
      skip.addEventListener("click", () => handlers.onLearn(null));
      if (hero) skip.style.minHeight = PICK_HEIGHT;
      const fresh = hero ? heroCard(offer.skill, null) : card(skillById(offer.skill).name, skillFacts(offer.skill, false).lines, "div");
      fresh.style.borderColor = THEME.accent;
      tooltip?.hide(); // 説明を出していた選択肢が消えるため
      element.replaceChildren(
        line(T.learnTitle(name, skillById(offer.skill).name), THEME.accent), line(T.learnNew, THEME.muted), fresh,
        line(`${T.learnCurrent} — ${T.learnHint}${hero ? `　${moreHint()}` : ""}`, THEME.muted), grid, skip,
      );
      if (hero) fitPairs(element);
      element.scrollTop = 0;
    },
  };
}

/** 色つきの 1 行（`{…}` はキーの案内） @param {string} text @param {string} color @returns {HTMLElement} */
export function line(text, color) {
  const el = document.createElement("div");
  setKeyText(el, text);
  el.style.color = color;
  if (color === THEME.accent) el.style.fontWeight = "bold"; // 強調色の行は見出し
  return el;
}

/**
 * スキルかパッシブ 1 つの枠: 見出しと中身の行。
 * @param {string} title
 * @param {readonly string[]} lines
 * @param {"button" | "div"} tag
 * @returns {HTMLElement}
 */
export function card(title, lines, tag) {
  const el = tag === "button" ? createButton("", undefined, { layout: "card" }) : document.createElement("div");
  if (tag === "div") Object.assign(el.style, { border: `1px solid ${THEME.border}`, borderRadius: `${THEME.radius}px`, padding: "6px 12px" });
  const body = line([lines[0], lines.slice(1).join("　")].join("\n"), tag === "button" ? BUTTON.note : THEME.muted); // 範囲・威力・クールタイムは 1 行に詰める（スマホ幅では折り返す）
  Object.assign(body.style, { whiteSpace: "pre-wrap", fontSize: "0.85em", fontWeight: "normal" });
  const head = line(title, THEME.strong);
  head.style.fontWeight = "bold";
  el.append(head, ...(lines.length > 0 ? [body] : []));
  return el;
}

/** クラス 1 つの枠: 説明と、選ぶ前と後の能力 @param {number} i @param {typeof CLASSES[number]} c @param {import("../core/monster.js").Ally | undefined} ally */
function classCard(i, c, ally) {
  const el = card(CLASS_TEXT.option(i, `[${c.mark}] ${c.name}`), [c.desc], "button");
  if (!ally) return el;
  const stats = createStatChanges(CLASS_TEXT.stats(allyPower({ ...ally, role: undefined }), allyPower({ ...ally, role: c.id })));
  Object.assign(stats.style, { fontSize: "0.85em", marginTop: "4px" });
  el.append(stats);
  return el;
}

/**
 * カードを「おすすめ」にする（GD 181・232 章）: 枠を強調色にし、右上に札を少しはみ出して付ける。点滅は index.html の .recommend-badge。
 * @param {HTMLElement} el
 */
function recommend(el) {
  Object.assign(el.style, { position: "relative", boxShadow: `0 0 0 1px ${THEME.accent}`, paddingTop: "18px" }); // 上の余白は、札が見出しに重ならないように
  setLine(el, THEME.accent);
  const badge = document.createElement("span");
  badge.className = "recommend-badge";
  Object.assign(badge.style, {
    position: "absolute", top: "-7px", right: "-3px", display: "flex", alignItems: "center", gap: "4px", padding: "2px 6px", pointerEvents: "none",
    fontSize: "12px", lineHeight: "14px", fontWeight: "bold", whiteSpace: "nowrap", color: THEME.background, background: THEME.accent, borderRadius: `${THEME.radius}px`,
  });
  const star = createSpriteCanvas(RECOMMEND_BADGE.star, { ".": null, "#": THEME.background }, 2);
  star.setAttribute("aria-hidden", "true");
  badge.append(star, RECOMMEND_BADGE.text);
  el.append(badge);
}

/**
 * 仲間の選択の中身: 見出しと、クラス（3 つ）かスキルの候補（＋覚えない）のボタン。
 * @param {Pick<GameState, "allies" | "allyPick" | "classQueue">} state
 * @param {import("../core/ally-class.js").AllyPick} pick
 * @param {(index: number | null) => void} onPick
 * @param {import("@kit/tooltip").Tooltip} [tooltip] あれば、クラスを選ぶときに仲間の今のカード（能力・スキル・装備）を出す
 * @returns {HTMLElement[]}
 */
export function pickRows(state, pick, onPick, tooltip) {
  const ally = state.allies.find((a) => a.id === pick.who);
  const name = ally ? monsterName(ally) : "";
  const grid = document.createElement("div");
  Object.assign(grid.style, { display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 200px), 1fr))", gap: "6px" });
  const options = pick.kind === "class"
    ? CLASSES.map((c, i) => classCard(i, c, ally)) // 今の Lv までの伸びにも効く（GD 157 章）
    : pick.options.map((id, i) => card(CLASS_TEXT.option(i, skillById(id).name), skillFacts(id, false).lines, "button"));
  options.forEach((b, i) => b.addEventListener("click", () => onPick(i)));
  const advice = pick.kind === "class" && ally ? classAdvice(ally) : null;
  if (advice?.classes.length) {
    grid.style.rowGap = "12px"; // はみ出した札が上のカードに重ならないように
    for (const id of advice.classes) recommend(options[CLASSES.findIndex((c) => c.id === id)]);
  }
  grid.append(...options);
  const now = pick.kind === "class" && ally && tooltip ? [createMonsterCard(ally, tooltip, { compact: true, heading: CLASS_TEXT.current })] : []; // 今の能力を見て決められるように
  const about = pick.kind === "class" ? [line(CLASS_TEXT.about, THEME.muted)] : [];
  const why = advice ? [line(ADVICE_TEXT.line(advice.balanced, ADVICE_TEXT.reasons(advice.reasons)), THEME.accent)] : []; // カードのすぐ上（GD 232 章）
  const step = unlockStep(state);
  const rows = step ? [line(CLASS_TEXT.unlocked, THEME.accent), line(CLASS_TEXT.unlockTitle(step.step, step.all, name), THEME.text), ...about, ...now, line(CLASS_TEXT.hint, THEME.muted), ...why, grid] : [line(pick.kind === "class" ? (pick.rate === undefined ? CLASS_TEXT.classTitle : CLASS_TEXT.reviveTitle)(name) : CLASS_TEXT.skillTitle(name), THEME.accent), ...about, ...now, line(pick.kind === "class" ? CLASS_TEXT.hint : CLASS_TEXT.skillHint, THEME.muted), ...why, grid];
  if (pick.kind === "skill") {
    const skip = card(CLASS_TEXT.skip, [], "button");
    skip.dataset.choiceSound = "cancel";
    skip.style.textAlign = "center";
    skip.addEventListener("click", () => onPick(null));
    rows.push(skip);
  }
  return rows;
}
