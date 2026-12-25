// @kit/sound: Web Audio API で合成する効果音とループする BGM（音声ファイルを使わない）。
export { noteFrequency, parseTrack, songLength, notesBetween, stepSeconds } from "./notes.js";
export { isSoundSettings, effectiveVolume } from "./settings.js";
export { createSound, effectMs } from "./engine.js";
export { fadeLevel } from "./playback.js";
export { createMix, createNoiseBuffer, playNote } from "./instrument.js";
export { applyAudioSession, audioSessionType } from "./session.js";
export { shouldPause, watchPage } from "./page.js";

/** @typedef {import("./notes.js").Song} Song */
/** @typedef {import("./notes.js").Wave} Wave */
/** @typedef {import("./notes.js").TrackSpec} TrackSpec */
/** @typedef {import("./engine.js").Tone} Tone */
/** @typedef {import("./settings.js").SoundSettings} SoundSettings */
