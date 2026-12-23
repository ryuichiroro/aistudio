// 仲間の申し出の窓（GD 10・184・231 章）: 盤面の上に出し、選ぶまで残る。選べるものと並びは input/offer-pick.js の offerChoices。描画のみ。
import { BOSS_RECRUIT_TEXT } from "../data/boss-recruit.js";
import { FUSE_TEXT } from "../data/fuse.js";
import { skillById } from "../data/skills.js";
import { Z } from "../data/design.js";
import { OFFER_FLASH, TEXT, THEME } from "../data/view.js";
import { allyBoost } from "../core/allies.js";
import { monsterName } from "../core/monster.js";
import { rankOf } from "../core/stats.js";
import { offerChoices } from "../input/offer-pick.js";
import { createButton } from "./button.js";
import { setKeyText } from "./key-text.js";

/** @typedef {import("../core/reduce.js").GameState} GameState */
/** @typedef {import("../input/offer-pick.js").OfferChoice} OfferChoice */

/** ボタンの文 @type {Readonly<Record<OfferChoice, string>>} */
const LABELS = Object.freeze({ accept: TEXT.offerAccept, replace: TEXT.offerReplace, fuse: FUSE_TEXT.open, decline: TEXT.offerDecline });

/**
 * 仲間に加わりたがっているときの確認。倒した大ボスの申し出にも使う。
 * @param {{ onAnswer: (choice: OfferChoice) => void }} handlers
 * @returns {{ element: HTMLElement, update: (state: GameState, hidden: boolean) => void, flash: (still: boolean) => void }}
 *   hidden なら出さない（比較画面を開いているときなど）。flash は枠を短く光らせる。still なら動かさず、枠の色だけ変える
 */
export function createOfferDialog({ onAnswer }) {
  const element = document.createElement("div");
  Object.assign(element.style, {
    position: "absolute", left: "50%", top: "40%", transform: "translate(-50%, -50%)", display: "none", zIndex: Z.window,
    boxSizing: "border-box", width: "max-content", maxWidth: "calc(92 * var(--vw, 1vw))", flexDirection: "column", gap: "6px", padding: "10px 14px", background: THEME.panel, border: `1px solid ${THEME.accent}`, borderRadius: `${THEME.radius}px`,
  });
  element.dataset.dialog = "offer";
  const title = document.createElement("div");
  Object.assign(title.style, { color: THEME.accent, fontWeight: "bold" });
  const info = document.createElement("div");
  const note = document.createElement("div");
  note.style.color = THEME.muted;
  const buttons = document.createElement("div");
  Object.assign(buttons.style, { display: "flex", flexWrap: "wrap", gap: "8px" });
  const made = /** @type {Record<OfferChoice, HTMLButtonElement>} */ (Object.fromEntries(/** @type {OfferChoice[]} */ (Object.keys(LABELS)).map((choice) => {
    const kind = choice === "accept" || choice === "replace" ? "decide" : "normal";
    return [choice, createButton(LABELS[choice], () => onAnswer(choice), { kind, sound: "none" })]; // 音は選べたときだけ鳴らす（出た直後は選べない）
  })));
  element.append(title, info, note, buttons);
  element.addEventListener("click", (e) => e.stopPropagation());
  let shown = "";
  /** @type {Animation | undefined} */
  let glow;
  /** @type {ReturnType<typeof setTimeout> | undefined} */
  let timer;
  return {
    element,
    update(state, hidden) {
      const boss = hidden ? null : state.bossOffer;
      const offer = boss ?? (state.status === "playing" && !hidden ? state.offer : null);
      element.style.display = offer ? "flex" : "none";
      if (!offer) return;
      const m = { ...offer, id: 0, hp: 0, goal: null, sleep: 0, scale: 1, home: null, ail: { sleep: 0, poison: 0, bind: 0 }, buff: null };
      title.textContent = (boss ? BOSS_RECRUIT_TEXT.offer : TEXT.offerTitle)(monsterName(m));
      const choices = offerChoices(state);
      if (shown !== choices.join()) { // 押している途中のボタンを作り直さない
        shown = choices.join();
        choices.forEach((choice, i) => setKeyText(made[choice], `{${i + 1}. }${LABELS[choice]}`));
        buttons.replaceChildren(...choices.map((choice) => made[choice]));
      }
      const boost = allyBoost(offer);
      note.textContent = [...(boss ? [BOSS_RECRUIT_TEXT.note] : []), ...(boost.hpRate > 1 ? [TEXT.offerBoost(boost.power * boost.hpRate, boost.power)] : []), ...(choices.includes("replace") ? [TEXT.offerFullNote] : [])].join("　");
      const skills = m.skills.map((s) => skillById(s.id).name);
      info.textContent = [...TEXT.examine({ name: monsterName(m), level: m.level, rank: rankOf(m.ivs), shiny: m.shiny, skills: [] }).slice(1, 4), TEXT.offerSkills(skills)].join("　");
    },
    flash(still) {
      clearTimeout(timer);
      glow?.cancel();
      element.style.borderColor = THEME.accent;
      if (still) {
        element.style.borderColor = OFFER_FLASH.stillColor;
        timer = setTimeout(() => { element.style.borderColor = THEME.accent; }, OFFER_FLASH.stillMs);
        return;
      }
      const off = { borderColor: THEME.accent, boxShadow: `0 0 0 0 ${OFFER_FLASH.color}` };
      glow = element.animate([off, { borderColor: OFFER_FLASH.color, boxShadow: `0 0 ${OFFER_FLASH.blur}px ${OFFER_FLASH.spread}px ${OFFER_FLASH.color}` }, off], { duration: OFFER_FLASH.ms, easing: "ease-out" });
    },
  };
}
