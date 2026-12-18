import { createSound } from "@kit/sound";
import { SFX, SOUND_SETTINGS } from "../data/sound.js";

/** プレビュー専用の音源。再生時刻をまたいだ音だけを鳴らし、停止後に予約音を残さない。 */
export function createAudio() {
  const engine = createSound();
  let muted = false;
  engine.setSettings(SOUND_SETTINGS.defaults);
  return {
    unlock: () => engine.unlock(),
    /** @param {import("./scene.js").Scene} scene @param {number} [fromMs] @param {number} [toMs] */
    play(scene, fromMs = -1, toMs = 0) {
      if (muted) engine.setSettings(SOUND_SETTINGS.defaults);
      muted = false;
      for (const cue of scene.cues) {
        if (cue.delay > fromMs && cue.delay <= toMs) engine.playEffect(SFX[cue.name]);
      }
    },
    stop() {
      muted = true;
      engine.setSettings({ ...SOUND_SETTINGS.defaults, se: { ...SOUND_SETTINGS.defaults.se, muted: true } });
    },
  };
}
