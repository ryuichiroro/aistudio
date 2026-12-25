// 仲間の申し出の窓（GD 10・184・231 章）: 盤面の上に出し、選ぶまで残る。選べるものと並びは input/offer-pick.js の offerChoices。描画のみ。
import { BOSS_RECRUIT_TEXT } from "../data/boss-recruit.js";
import { FUSE_TEXT } from "../data/fuse.js";
import { skillById } from "../data/skills.js";
import { WINDOW, Z } from "../data/design.js";
import { OFFER_FLASH, TEXT, THEME } from "../data/view.js";
import { allyBoost } from "../core/allies.js";
import { monsterName } from "../core/monster.js";
import { rankOf } from "../core/stats.js";
import { offerChoices } from "../input/offer-pick.js";
import { createButton } from "./button.js";
import { setKeyText } from "./key-text.js";
import { createSpot } from "./menu-place.js";
import { setPhrases } from "./phrase.js";
import { createWindow } from "./window.js";

/** @typedef {import("../core/reduce.js").GameState} GameState */
/** @typedef {import("../input/offer-pick.js").OfferChoice} OfferChoice */

/** ボタンの文 @type {Readonly<Record<OfferChoice, string>>} */
const LABELS = Object.freeze({ accept: TEXT.offerAccept, replace: TEXT.offerReplace, fuse: FUSE_TEXT.open, decline: TEXT.offerDecline });

/**
 * 仲間に加わりたがっているときの確認。倒した大ボスの申し出にも使う。
 * @param {{ onAnswer: (choice: OfferChoice) => void }} handlers
 * @param {() => import("./menu-place.js").WindowSpace | null} [space] スマホで、置いてよい範囲と隠さない所（GD 246 章）。null なら真ん中の上寄り
 * @returns {{ element: HTMLElement, update: (state: GameState, hidden: boolean) => void, place: () => void, flash: (still: boolean) => void }}
 *   hidden なら出さない（比較画面を開いているときなど）。flash は枠を短く光らせる。still なら動かさず、枠の色だけ変える
 */
export function createOfferDialog({ onAnswer }, space = () => null) {
  const win = createWindow("offer", { size: "medium", fit: true, zIndex: Z.window });
  const { element } = win;
  element.className += " win-high";
  const info = document.createElement("div");
  const note = document.createElement("div");
  note.style.color = THEME.muted;
  const made = /** @type {Record<OfferChoice, HTMLButtonElement>} */ (Object.fromEntries(/** @type {OfferChoice[]} */ (Object.keys(LABELS)).map((choice) => {
    const kind = choice === "accept" || choice === "replace" ? "decide" : choice === "decline" ? "cancel" : "normal";
    return [choice, createButton(LABELS[choice], () => onAnswer(choice), { kind, sound: "none" })]; // 音は選べたときだけ鳴らす（出た直後は選べない）
  })));
  win.body.append(info, note);
  const spot = createSpot(element, space);
  /** 出している文（null は閉じている） @type {string | null} */
  let text = null;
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
      win.show(Boolean(offer));
      if (!offer) { text = null; spot(null); return; }
      const m = { ...offer, id: 0, hp: 0, goal: null, sleep: 0, scale: 1, home: null, ail: { sleep: 0, poison: 0, bind: 0 }, buff: null };
      win.heading((boss ? BOSS_RECRUIT_TEXT.offer : TEXT.offerTitle)(monsterName(m)));
      const choices = offerChoices(state);
      if (shown !== choices.join()) { // 押している途中のボタンを作り直さない
        shown = choices.join();
        choices.forEach((choice, i) => setKeyText(made[choice], `{${i + 1}. }${LABELS[choice]}`));
        win.actions(choices.map((choice) => made[choice]));
      }
      const boost = allyBoost(offer);
      setPhrases(note, [...(boss ? [BOSS_RECRUIT_TEXT.note] : []), ...(boost.hpRate > 1 ? [TEXT.offerBoost(boost.power * boost.hpRate, boost.power)] : []), ...(choices.includes("replace") ? [TEXT.offerFullNote] : [])].join("　"));
      const skills = m.skills.map((s) => skillById(s.id).name);
      setPhrases(info, [...TEXT.examine({ name: monsterName(m), level: m.level, rank: rankOf(m.ivs), shiny: m.shiny, skills: [] }).slice(1, 4), TEXT.offerSkills(skills)].join("　"));
      text = [win.element.textContent, shown].join();
      spot(text);
    },
    place: () => spot(text),
    flash(still) {
      clearTimeout(timer);
      glow?.cancel();
      element.style.borderColor = "";
      if (still) {
        element.style.borderColor = OFFER_FLASH.stillColor;
        timer = setTimeout(() => { element.style.borderColor = ""; }, OFFER_FLASH.stillMs);
        return;
      }
      const off = { borderColor: WINDOW.normal, boxShadow: `0 0 0 0 ${OFFER_FLASH.color}` };
      glow = element.animate([off, { borderColor: OFFER_FLASH.color, boxShadow: `0 0 ${OFFER_FLASH.blur}px ${OFFER_FLASH.spread}px ${OFFER_FLASH.color}` }, off], { duration: OFFER_FLASH.ms, easing: "ease-out" });
    },
  };
}
