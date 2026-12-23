// 音の確認用の表示（GD 14.1）。URL に ?audiodebug を付けたときだけ、画面の隅に出す。描画のみで、操作は受けない。
import { AUDIO_DEBUG } from "../data/sound.js";
import { BOSS_SONGS, EVENT_SONGS, NORMAL_SONGS, TITLE_SONG } from "../data/music/index.js";
import { Z } from "../data/design.js";
import { THEME } from "../data/view.js";

/** @typedef {import("@kit/sound").Song} Song */

/** 曲 → データの名前 @type {Map<Song | null, string>} */
const NAMES = new Map([["title", TITLE_SONG], ...Object.entries({ ...NORMAL_SONGS, ...BOSS_SONGS, ...EVENT_SONGS })].map(([id, song]) => [/** @type {Song} */ (song), String(id)]));

/**
 * 音の様子を小さく出し続ける。
 * @param {HTMLElement} root
 * @param {() => { state: string, time: number, session: string | null, song: Song | null, volume: number, fade: number, recreated: number }} status
 */
export function showAudioDebug(root, status) {
  const box = document.createElement("div");
  box.dataset.audioDebug = "";
  box.setAttribute("aria-hidden", "true");
  Object.assign(box.style, {
    position: "fixed", left: "0", bottom: "0", zIndex: Z.debug, pointerEvents: "none", whiteSpace: "pre", padding: "2px 4px",
    font: `10px/1.3 ${THEME.font}`, color: THEME.text, background: THEME.overlay,
  });
  const draw = () => {
    const s = status();
    box.textContent = AUDIO_DEBUG.text({ ...s, session: s.session ?? AUDIO_DEBUG.none, song: NAMES.get(s.song) ?? AUDIO_DEBUG.none });
  };
  draw();
  setInterval(draw, AUDIO_DEBUG.intervalMs);
  root.append(box);
}
