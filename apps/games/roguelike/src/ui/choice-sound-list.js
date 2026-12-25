// 試聴ページの「決定音」の欄（GD 273 章）: 段階ごとに、使う場面と音を 1 行に並べる。BGM の試聴とは別の係で鳴らすので、曲を流したまま押し比べられる。
import { createSound } from "@kit/sound";
import { CHOICE_SOUNDS } from "../data/choice-sound.js";
import { CHOICE_SHEET, SFX, SOUND_SETTINGS } from "../data/sound.js";
import { createButton } from "./button.js";

/**
 * 欄を作る。音量はゲームの初期の設定と同じ。
 * @returns {HTMLElement}
 */
export function createChoiceSoundList() {
  const engine = createSound();
  engine.setSettings(SOUND_SETTINGS.defaults);
  /** @param {string} label @param {string} name 読み上げ用 @param {readonly import("@kit/sound").Tone[]} tones */
  const play = (label, name, tones) => {
    const button = createButton(label, () => { engine.unlock({ recreate: true }); engine.playEffect(tones, 0, { solo: true }); });
    button.setAttribute("aria-label", `${name} ${label}`);
    return button;
  };
  const section = document.createElement("section");
  section.className = "choice-sounds";
  section.id = CHOICE_SHEET.id;
  section.append(text("h2", CHOICE_SHEET.title), text("p", CHOICE_SHEET.note));
  for (const tier of /** @type {const} */ (["light", "normal", "big"])) {
    const list = document.createElement("ul");
    for (const { tier: own, sfx, use } of Object.values(CHOICE_SOUNDS)) {
      if (own !== tier) continue;
      const row = document.createElement("li");
      row.append(text("span", use), play(CHOICE_SHEET.play, use, SFX[sfx]));
      list.append(row);
    }
    section.append(text("h3", CHOICE_SHEET.tiers[tier]), list);
  }
  return section;
}

/** @param {string} tag @param {string} content */
function text(tag, content) {
  const el = document.createElement(tag);
  el.textContent = content;
  return el;
}
