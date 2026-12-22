// 端末の音の扱い（navigator.audioSession）。iPhone のマナーモードでも、音楽アプリのように鳴らすため。
import { effectiveVolume } from "./settings.js";

/** @typedef {import("./settings.js").SoundSettings} SoundSettings */

/**
 * @param {object | undefined} nav
 * @returns {{ type: string } | null} 対応していないブラウザでは null
 */
const sessionOf = (nav) => /** @type {any} */ (nav ?? globalThis.navigator)?.audioSession ?? null;

/**
 * 音が出る設定なら "playback"（マナーモードでも鳴る）、BGM も効果音も出ない設定なら "ambient"（ほかのアプリの音楽を止めない）にする。
 * 最初の AudioContext を作る前と、設定を変えたときに呼ぶ。対応していないブラウザでは何もしない。
 * @param {SoundSettings} settings
 * @param {object} [nav] 既定は navigator
 */
export function applyAudioSession(settings, nav) {
  const session = sessionOf(nav);
  if (!session) return;
  const type = effectiveVolume(settings.bgm) > 0 || effectiveVolume(settings.se) > 0 ? "playback" : "ambient";
  try { if (session.type !== type) session.type = type; } catch { /* 変えられなくても、音は今までどおり鳴らす */ }
}

/**
 * 今の audioSession の type（対応していないブラウザでは null）。
 * @param {object} [nav] 既定は navigator
 * @returns {string | null}
 */
export function audioSessionType(nav) {
  return sessionOf(nav)?.type ?? null;
}
