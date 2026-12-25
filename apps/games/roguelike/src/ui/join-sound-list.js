// 試聴ページの「仲間になった音」の欄（GD 274 章）: 6 種類と、色違いが重なった場合を 1 行ずつ並べる。
import { createSound, effectMs } from "@kit/sound";
import { JOIN_PLAY, JOIN_SHEET, JOIN_SOUNDS } from "../data/join-sound.js";
import { SOUND_SETTINGS } from "../data/sound.js";
import { createButton } from "./button.js";

/**
 * 欄を作る。音量はゲームの初期の設定と同じ。
 * @param {(level: number, ms: number) => void} duck 試聴中の曲を ms の間だけ下げる
 * @returns {HTMLElement}
 */
export function createJoinSoundList(duck) {
  const engine = createSound();
  engine.setSettings(SOUND_SETTINGS.defaults);
  const list = document.createElement("ul");
  /** @param {string} use @param {readonly import("@kit/sound").Tone[]} tones */
  const add = (use, tones) => {
    const button = createButton(JOIN_SHEET.play, () => {
      engine.unlock({ recreate: true });
      engine.playEffect(tones, 0, { solo: JOIN_PLAY.solo });
      duck(JOIN_PLAY.duck, effectMs(tones));
    });
    button.setAttribute("aria-label", `${use} ${JOIN_SHEET.play}`);
    const row = document.createElement("li");
    row.append(text("span", use), button);
    list.append(row);
  };
  for (const { tones, use } of Object.values(JOIN_SOUNDS)) add(use, tones);
  const section = document.createElement("section");
  section.className = "choice-sounds";
  section.id = JOIN_SHEET.id;
  section.append(text("h2", JOIN_SHEET.title), text("p", JOIN_SHEET.note), list);
  return section;
}

/** @param {string} tag @param {string} content */
function text(tag, content) {
  const el = document.createElement(tag);
  el.textContent = content;
  return el;
}
