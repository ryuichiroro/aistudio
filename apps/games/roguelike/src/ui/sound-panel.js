// 設定画面（GD 14・17 章）: BGM と効果音の音量（−／＋）と消音、バックグラウンドで止めるか、ほかの設定の行（extra）。スマホでも押しやすい大きさのボタン。描画のみ。
import { createButton, setDisabled, setLine } from "./button.js";
import { Z } from "../data/design.js";
import { THEME } from "../data/view.js";
import { SOUND_TEXT } from "../data/sound.js";
import { createWindow } from "./window.js";
import { stepVolume, toggleMute, togglePauseOnBlur } from "./sound-cues.js";

/** @typedef {import("@kit/sound").SoundSettings} SoundSettings */

/**
 * 設定画面を作る。ボタンを押すと onChange に新しい設定を渡す。
 * @param {{ onChange: (s: SoundSettings) => void, onClose: () => void, lead?: HTMLElement[], extra?: HTMLElement[] }} handlers lead は見出しのすぐ下、extra は閉じるボタンの前に足す行
 * @returns {{ element: HTMLElement, update: (s: SoundSettings, open: boolean) => void, closeAs: (kind: import("./window.js").CloseKind) => void }}
 */
export function createSoundPanel(handlers) {
  const win = createWindow("sound", { size: "medium", fit: true, dim: true, zIndex: Z.panel, onClose: handlers.onClose });
  const { element, body } = win;
  win.heading(SOUND_TEXT.title);
  body.append(...(handlers.lead ?? []));

  /** @type {SoundSettings | null} */
  let current = null;
  /** @param {(s: SoundSettings) => SoundSettings} f */
  const change = (f) => { if (current) handlers.onChange(f(current)); };

  /** @param {string} label @param {() => void} onClick @param {"cursor"} [sound] */
  const button = (label, onClick, sound) => createButton(label, onClick, { sound });

  /** @type {Record<"bgm" | "se", { value: HTMLElement, mute: HTMLButtonElement, lower: HTMLButtonElement, raise: HTMLButtonElement }>} */
  const rows = /** @type {any} */ ({});
  for (const channel of /** @type {const} */ (["bgm", "se"])) {
    const row = document.createElement("div");
    Object.assign(row.style, { display: "flex", alignItems: "center", gap: "8px" });
    const name = document.createElement("span");
    name.textContent = SOUND_TEXT[channel];
    Object.assign(name.style, { flex: "1", color: THEME.text });
    const value = document.createElement("span");
    Object.assign(value.style, { minWidth: "3.5em", textAlign: "right", fontWeight: "bold", color: THEME.strong });
    const mute = button("", () => change((s) => toggleMute(s, channel)));
    mute.style.minWidth = "5em";
    const lower = button(SOUND_TEXT.down, () => change((s) => stepVolume(s, channel, -1)), "cursor");
    const raise = button(SOUND_TEXT.up, () => change((s) => stepVolume(s, channel, 1)), "cursor");
    row.append(name, lower, value, raise, mute);
    body.append(row);
    rows[channel] = { value, mute, lower, raise };
  }
  const blurRow = document.createElement("div");
  Object.assign(blurRow.style, { display: "flex", alignItems: "center", gap: "8px" });
  const blurName = document.createElement("span");
  blurName.textContent = SOUND_TEXT.pauseOnBlur;
  Object.assign(blurName.style, { flex: "1", color: THEME.text });
  const blur = button("", () => change(togglePauseOnBlur));
  blur.style.minWidth = "5em";
  blurRow.append(blurName, blur);
  body.append(blurRow, ...(handlers.extra ?? []));

  return {
    element,
    closeAs: win.closeAs,
    update(s, open) {
      current = s;
      win.show(open);
      for (const channel of /** @type {const} */ (["bgm", "se"])) {
        const { value, mute, lower, raise } = rows[channel];
        value.textContent = SOUND_TEXT.percent(s[channel].volume);
        value.style.color = s[channel].muted ? THEME.muted : THEME.strong;
        mute.textContent = s[channel].muted ? SOUND_TEXT.unmute : SOUND_TEXT.mute;
        setLine(mute, s[channel].muted ? THEME.danger : null);
        setDisabled(lower, s[channel].volume <= 0);
        setDisabled(raise, s[channel].volume >= 1 && !s[channel].muted);
      }
      blur.textContent = (s.pauseOnBlur ?? true) ? SOUND_TEXT.on : SOUND_TEXT.off;
    },
  };
}
