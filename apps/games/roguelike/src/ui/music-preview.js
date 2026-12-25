import { createMix, stepSeconds, watchPage } from "@kit/sound";
import { SOUND_SETTINGS } from "../data/sound.js";
import { MUSIC_START, musicTimeline, renderSeam } from "./music-render.js";

/** @typedef {import("@kit/sound").Song} Song */
/** @typedef {"loop" | "seam"} Mode */

/**
 * 試聴専用の再生。切り替え時は前の音を止め、各パートを途中で消音できる。
 * @param {() => void} finished 継ぎ目の試聴が終わったとき
 */
export function createMusicPreview(finished) {
  /** @type {AudioContext | undefined} */
  let context;
  /** 仲間になった音の間だけ曲を下げる（GD 274 章） @type {GainNode | undefined} */
  let ducker;
  /** @type {{ bus: GainNode, gates: GainNode[], voices: Set<AudioScheduledSourceNode>, timer?: number } | undefined} */
  let active;
  let revision = 0;
  let visible = true;
  watchPage((page) => {
    if (visible === page.visible) return;
    visible = page.visible;
    if (context && active) void (visible ? context.resume() : context.suspend()).catch(() => {});
  });

  function stop() {
    revision++;
    if (!active) return;
    window.clearInterval(active.timer);
    active.bus.disconnect();
    for (const voice of active.voices) voice.stop();
    active = undefined;
  }

  /**
   * 選んだ曲を再生する。
   * @param {Song} song
   * @param {Mode} mode
   * @param {boolean[]} muted
   */
  async function play(song, mode, muted) {
    stop();
    const request = revision;
    const ctx = (context ??= new AudioContext());
    await ctx.resume();
    if (request !== revision) return;

    const bus = ctx.createGain();
    bus.gain.value = SOUND_SETTINGS.defaults.bgm.volume;
    if (!ducker) { ducker = ctx.createGain(); ducker.connect(ctx.destination); }
    bus.connect(ducker);
    const gates = song.tracks.map((_, i) => {
      const node = ctx.createGain();
      node.gain.value = muted[i] ? 0 : 1;
      return node;
    });
    /** @type {Set<AudioScheduledSourceNode>} */
    const voices = new Set();
    active = { bus, gates, voices };
    if (!visible) await ctx.suspend();
    if (request !== revision) return;

    if (mode === "seam") {
      const buffers = await renderSeam(song, ctx.sampleRate, 2);
      if (request !== revision) return;
      const start = ctx.currentTime + MUSIC_START;
      // 切り出した4秒間の両端だけを整え、中央のループ境界はそのまま鳴らす。
      bus.gain.setValueAtTime(0, start);
      bus.gain.linearRampToValueAtTime(SOUND_SETTINGS.defaults.bgm.volume, start + 0.01);
      bus.gain.setValueAtTime(SOUND_SETTINGS.defaults.bgm.volume, start + 3.99);
      bus.gain.linearRampToValueAtTime(0, start + 4);
      buffers.forEach((buffer, i) => {
        const voice = ctx.createBufferSource();
        voice.buffer = buffer;
        voice.connect(gates[i]).connect(bus);
        voices.add(voice);
        voice.start(start);
        if (i === 0) voice.onended = () => { if (request === revision) { stop(); finished(); } };
      });
      return;
    }

    const inputs = createMix(ctx, bus, song.tracks, stepSeconds(song.bpm, song.stepsPerBeat));
    gates.forEach((gate, i) => gate.connect(inputs[i]));
    const timeline = musicTimeline(ctx, song, gates);
    const origin = ctx.currentTime + MUSIC_START;
    let next = 0;
    const schedule = () => {
      const now = ctx.currentTime;
      const from = Math.max(next, Math.ceil((now - origin) / timeline.step));
      const to = Math.floor((now + 0.25 - origin) / timeline.step) + 1;
      if (to <= from) return;
      timeline.schedule(from, to, origin, (voice) => {
        voices.add(voice);
        voice.onended = () => voices.delete(voice);
      });
      next = to;
    };
    active.timer = window.setInterval(schedule, 50);
    schedule();
  }

  return {
    play,
    stop,
    /** 流している曲を ms の間だけ level 倍に下げて戻す（ゲームの duck と同じ形） @param {number} level @param {number} ms */
    duck(level, ms) {
      if (!context || !ducker) return;
      const { gain } = ducker, now = context.currentTime, from = gain.value;
      gain.cancelScheduledValues(now);
      gain.setValueAtTime(from, now);
      gain.linearRampToValueAtTime(level, now + 0.03);
      gain.setValueAtTime(level, now + ms / 1000);
      gain.linearRampToValueAtTime(1, now + ms / 1000 + 0.4);
    },
    /** @param {number} index @param {boolean} muted */
    mute(index, muted) {
      if (active && context) active.gates[index].gain.setTargetAtTime(muted ? 0 : 1, context.currentTime, 0.008);
    },
  };
}
