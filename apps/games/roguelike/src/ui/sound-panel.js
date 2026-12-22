// 設定画面（GD 14・17 章）: BGM と効果音の音量（−／＋）と消音、バックグラウンドで止めるか、ほかの設定の行（extra）。スマホでも押しやすい大きさのボタン。描画のみ。
import { Z } from "../data/design.js";
import { THEME } from "../data/view.js";
import { SOUND_TEXT } from "../data/sound.js";
import { stepVolume, toggleMute, togglePauseOnBlur } from "./sound-cues.js";

/** @typedef {import("@kit/sound").SoundSettings} SoundSettings */

/** 押しやすいボタンの最小の大きさ（CSS px） */
const TOUCH_SIZE = 44;

/**
 * 設定画面を作る。ボタンを押すと onChange に新しい設定を渡す。
 * @param {{ onChange: (s: SoundSettings) => void, onClose: () => void, lead?: HTMLElement[], extra?: HTMLElement[] }} handlers lead は見出しのすぐ下、extra は閉じるボタンの前に足す行
 * @returns {{ element: HTMLElement, update: (s: SoundSettings, open: boolean) => void }}
 */
export function createSoundPanel(handlers) {
  const element = document.createElement("div");
  Object.assign(element.style, {
    position: "fixed", left: "50%", top: "50%", transform: "translate(-50%, -50%)", display: "none", zIndex: Z.panel,
    flexDirection: "column", gap: "12px", padding: "14px 16px", minWidth: "min(292px, calc(92 * var(--vw, 1vw)))", maxWidth: "calc(92 * var(--vw, 1vw))", maxHeight: "calc(94 * var(--dvh, 1dvh))", boxSizing: "border-box", overflowY: "auto",
    background: THEME.panel, border: `1px solid ${THEME.accent}`, borderRadius: `${THEME.radius}px`,
  });
  element.dataset.dialog = "sound";
  element.addEventListener("click", (e) => e.stopPropagation());
  const title = document.createElement("div");
  title.textContent = SOUND_TEXT.title;
  title.style.color = THEME.accent;
  element.append(title, ...(handlers.lead ?? []));

  /** @type {SoundSettings | null} */
  let current = null;
  /** @param {(s: SoundSettings) => SoundSettings} f */
  const change = (f) => { if (current) handlers.onChange(f(current)); };

  /** @param {string} label @param {() => void} onClick */
  const button = (label, onClick) => {
    const b = document.createElement("button");
    b.type = "button";
    b.dataset.choiceSound = "cursor";
    b.textContent = label;
    Object.assign(b.style, {
      font: "inherit", color: THEME.text, background: "transparent", border: `1px solid ${THEME.border}`, borderRadius: `${THEME.radius}px`,
      minWidth: `${TOUCH_SIZE}px`, minHeight: `${TOUCH_SIZE}px`, padding: "0 10px", cursor: "pointer", touchAction: "manipulation",
    });
    b.addEventListener("click", () => { if (b.getAttribute("aria-disabled") !== "true") onClick(); });
    return b;
  };

  /** @type {Record<"bgm" | "se", { value: HTMLElement, mute: HTMLButtonElement, lower: HTMLButtonElement, raise: HTMLButtonElement }>} */
  const rows = /** @type {any} */ ({});
  for (const channel of /** @type {const} */ (["bgm", "se"])) {
    const row = document.createElement("div");
    Object.assign(row.style, { display: "flex", alignItems: "center", gap: "8px" });
    const name = document.createElement("span");
    name.textContent = SOUND_TEXT[channel];
    Object.assign(name.style, { flex: "1", color: THEME.text });
    const value = document.createElement("span");
    Object.assign(value.style, { minWidth: "3.5em", textAlign: "center", color: THEME.text });
    const mute = button("", () => change((s) => toggleMute(s, channel)));
    mute.style.minWidth = "5em";
    const lower = button(SOUND_TEXT.down, () => change((s) => stepVolume(s, channel, -1)));
    const raise = button(SOUND_TEXT.up, () => change((s) => stepVolume(s, channel, 1)));
    row.append(name, lower, value, raise, mute);
    element.append(row);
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
  element.append(blurRow, ...(handlers.extra ?? []));
  const close = button(SOUND_TEXT.close, handlers.onClose);
  close.dataset.choiceSound = "cancel";
  close.dataset.titlePaneBack = "";
  close.style.alignSelf = "flex-end";
  element.append(close);

  return {
    element,
    update(s, open) {
      current = s;
      element.style.display = open ? "flex" : "none";
      for (const channel of /** @type {const} */ (["bgm", "se"])) {
        const { value, mute, lower, raise } = rows[channel];
        value.textContent = SOUND_TEXT.percent(s[channel].volume);
        value.style.color = s[channel].muted ? THEME.muted : THEME.text;
        mute.textContent = s[channel].muted ? SOUND_TEXT.unmute : SOUND_TEXT.mute;
        mute.style.borderColor = s[channel].muted ? THEME.danger : THEME.border;
        lower.setAttribute("aria-disabled", String(s[channel].volume <= 0));
        raise.setAttribute("aria-disabled", String(s[channel].volume >= 1 && !s[channel].muted));
      }
      blur.textContent = (s.pauseOnBlur ?? true) ? SOUND_TEXT.on : SOUND_TEXT.off;
    },
  };
}
