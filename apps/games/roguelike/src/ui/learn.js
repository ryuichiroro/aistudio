// スキルの入れ替え画面（GD 35.2）: 枠が埋まった主人公か仲間が新しいスキルを覚えたがっているとき、新しいスキルと今のスキルの中身を並べ（主人公はレベルアップと同じ 2 行の選択肢。GD 241 章）、忘れるもの（か覚えない）を選ぶ。描画のみ。
import { createButton, setLine } from "./button.js";
import { BUTTON, Z } from "../data/design.js";
import { THEME } from "../data/view.js";
import { PLAY_TEXT as T } from "../data/play-text.js";
import { skillById } from "../data/skills.js";
import { forgetSlots } from "../core/hero-kit.js";
import { heroName } from "../core/hero-name.js";
import { monsterName } from "../core/monster.js";
import { learnerOf } from "../core/skills.js";
import { setKeyText } from "./key-text.js";
import { createPickCard, fitPairs, moreHint, pickModel } from "./pick-card.js";
import { skillFacts } from "./play-text.js";
import { createSpriteCanvas } from "@kit/pixel";
import { CLASSES, CLASS_TEXT, RECOMMEND_BADGE } from "../data/classes.js";
import { ADVICE_TEXT } from "../data/class-advice.js";
import { classAdvice } from "../core/class-advice.js";
import { unlockStep } from "../core/class-lock.js";
import { allyPower } from "../core/effective.js";
import { createMonsterCard } from "./monster-card.js";
import { createStatChanges } from "./stat-changes.js";
import { createWindow } from "./window.js";

/** @typedef {import("../core/reduce.js").GameState} GameState */

/**
 * 画面を作る。state.skillOffer のときだけ出す（hidden なら出さない）。
 * @param {{ onLearn: (forget: number | null) => void }} handlers forget は忘れる番目、null は覚えない
 * @param {import("@kit/tooltip").Tooltip} [tooltip] 仲間のカードのスキルの説明（クラスを選ぶ画面。GD 157 章）と、主人公のスキルの詳しい説明
 * @returns {{ element: HTMLElement, update: (state: GameState, hidden: boolean) => void }}
 */
export function createLearnDialog(handlers, tooltip) {
  const win = createWindow("learn", { size: "large", zIndex: Z.confirm });
  const { element, body } = win;
  const skipButton = (/** @type {string} */ label) => createButton(label, () => handlers.onLearn(null), { kind: "cancel", sound: "cancel" });

  let shown = "";
  return {
    element,
    update(state, hidden) {
      const pick = state.status === "playing" && !hidden && !state.skillOffer ? state.allyPick : null;
      if (pick) { // 仲間のクラスかスキルの選択（GD 157 章）
        const key = JSON.stringify(pick);
        win.show(true);
        if (key === shown) return;
        shown = key;
        const head = pickHead(state, pick);
        win.heading(head.title, head.note);
        win.actions(pick.kind === "skill" ? [skipButton(CLASS_TEXT.skip)] : []);
        body.replaceChildren(...pickRows(state, pick, handlers.onLearn, tooltip));
        body.scrollTop = 0;
        return;
      }
      const offer = state.status === "playing" && !hidden ? state.skillOffer : null;
      const unit = offer && learnerOf(state, offer);
      win.show(Boolean(offer && unit));
      if (!offer || !unit) { shown = ""; return; }
      const key = `${offer.who}:${offer.skill}:${unit.skills.map((s) => s.id).join(",")}`;
      if (key === shown) return;
      shown = key;
      const hero = offer.who === "player";
      const name = hero ? heroName(state) : monsterName(/** @type {import("../core/monster.js").Ally} */ (unit));
      const grid = document.createElement("div");
      Object.assign(grid.style, { display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 300px), 1fr))", gap: "6px" });
      const heroCard = (/** @type {string} */ id, /** @type {number | null} */ index, slot = 0) =>
        createPickCard(pickModel(state.player, { kind: "skill", id }), { index, onPick: index === null ? undefined : () => handlers.onLearn(slot), tooltip, beside: element });
      const slots = forgetSlots(unit.skills); // 専用技は忘れられないので並べない（GD 249 章）
      grid.append(...slots.map((slot, i) => {
        const s = unit.skills[slot];
        if (hero) return heroCard(s.id, i, slot);
        const b = card(T.learnForget(i, skillById(s.id).name), skillFacts(s.id, false).lines, "button");
        b.addEventListener("click", () => handlers.onLearn(slot));
        return b;
      }));
      const fresh = hero ? heroCard(offer.skill, null) : card(skillById(offer.skill).name, skillFacts(offer.skill, false).lines, "div");
      fresh.style.borderColor = THEME.accent;
      tooltip?.hide(); // 説明を出していた選択肢が消えるため
      win.heading(T.learnTitle(name, skillById(offer.skill).name));
      win.actions([skipButton(T.learnSkip)]);
      body.replaceChildren(line(T.learnNew, THEME.muted), fresh, line(`${T.learnCurrent} — ${T.learnHint}${hero ? `　${moreHint()}` : ""}`, THEME.muted), grid);
      if (hero) fitPairs(element);
      body.scrollTop = 0;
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
  Object.assign(body.style, { whiteSpace: "pre-wrap", fontSize: "0.86em", fontWeight: "normal" });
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
  Object.assign(stats.style, { fontSize: "0.86em", marginTop: "4px" });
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

/** 仲間の選択の窓の見出しと補足 @param {Parameters<typeof pickRows>[0]} state @param {import("../core/ally-class.js").AllyPick} pick @returns {{ title: string, note: string }} */
export function pickHead(state, pick) {
  const ally = state.allies.find((a) => a.id === pick.who), name = ally ? monsterName(ally) : "";
  const step = unlockStep(state);
  if (step) return { title: CLASS_TEXT.unlocked, note: CLASS_TEXT.unlockTitle(step.step, step.all, name) };
  return { title: pick.kind === "skill" ? CLASS_TEXT.skillTitle(name) : (pick.rate === undefined ? CLASS_TEXT.classTitle : CLASS_TEXT.reviveTitle)(name), note: "" };
}

/**
 * 仲間の選択の中身: クラス（3 つ）かスキルの候補のボタン。見出しは pickHead。
 * @param {Pick<GameState, "allies" | "allyPick" | "classQueue">} state
 * @param {import("../core/ally-class.js").AllyPick} pick
 * @param {(index: number) => void} onPick
 * @param {import("@kit/tooltip").Tooltip} [tooltip] あれば、クラスを選ぶときに仲間の今のカード（能力・スキル・装備）を出す
 * @returns {HTMLElement[]}
 */
export function pickRows(state, pick, onPick, tooltip) {
  const ally = state.allies.find((a) => a.id === pick.who);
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
  return [...about, ...now, line(pick.kind === "class" ? CLASS_TEXT.hint : CLASS_TEXT.skillHint, THEME.muted), ...why, grid];
}
