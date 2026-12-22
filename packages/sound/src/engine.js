// Web Audio API の再生部分: 効果音の合成と、先読みで予約してループする BGM。BGM と効果音は別々の音量。
import { parseTrack, songLength, notesBetween, stepSeconds } from "./notes.js";
import { VOICE_GAIN, createMix, createNoiseBuffer, playNote } from "./instrument.js";
import { effectiveVolume } from "./settings.js";
import { createClockWatch } from "./recovery.js";
import { applyAudioSession, audioSessionType } from "./session.js";

/** @typedef {import("./notes.js").Wave} Wave */
/** @typedef {import("./notes.js").Song} Song */
/** @typedef {import("./notes.js").ParsedTrack} ParsedTrack */
/** @typedef {import("./settings.js").SoundSettings} SoundSettings */
/**
 * 効果音の 1 音。時間はミリ秒。freqEnd があれば鳴っている間に周波数を滑らせる（ノイズは低域通過の周波数）。
 * @typedef {{ wave: Exclude<Wave, "drum">, freq: number, freqEnd?: number, at?: number, duration: number, volume?: number }} Tone
 */

/** 先読みの間隔と先読みする長さ（秒） */
const LOOKAHEAD = Object.freeze({ intervalMs: 50, aheadSec: 0.25 });
/** 効果音の立ち上がりと音の切れ目（秒） */
const ENVELOPE = Object.freeze({ attack: 0.005, release: 0.03 });
/**
 * フェードの音量（0〜1、直線）。elapsedMs は始まってからの時間、fadeMs が 0 以下なら即座に終わった値。
 * @param {number} elapsedMs
 * @param {number} fadeMs
 * @param {"in" | "out"} direction in は 0 → 1、out は 1 → 0
 * @returns {number}
 */
export function fadeLevel(elapsedMs, fadeMs, direction) {
  const t = fadeMs <= 0 ? 1 : Math.max(0, Math.min(1, elapsedMs / fadeMs));
  return direction === "in" ? t : 1 - t;
}

/**
 * 音を鳴らす係を作る。unlock() を呼ぶまで（最初のクリックかキー入力の中で呼ぶ）は何も鳴らさない。
 * 音の時計が止まっていないかを見張り、止まっていたら次の操作（unlock）で戻す。
 * @param {{ createContext?: () => AudioContext, nav?: object }} [options] 既定は new AudioContext() と navigator
 */
export function createSound(options = {}) {
  const createContext = options.createContext ?? (() => new AudioContext());
  /** @type {AudioContext | null} */
  let ctx = null;
  /** @type {{ bgm: GainNode, se: GainNode } | null} */
  let gains = null;
  /** @type {AudioBuffer | null} */
  let noise = null;
  /** @type {SoundSettings} */
  let settings = { bgm: { volume: 1, muted: false }, se: { volume: 1, muted: false } };
  /** @type {Song | null} */
  let song = null;
  /**
   * 流している曲。bus はこの曲だけの音量（フェード用）、inputs はトラックごとの入口、voices は予約した音
   * @type {{ tracks: ParsedTrack[], loop: number, start: number, nextStep: number, timer: ReturnType<typeof setInterval>, bus: GainNode, inputs: AudioNode[], voices: Set<AudioScheduledSourceNode> } | null}
   */
  let playing = null;
  let paused = false;
  let recreated = 0;
  const watch = createClockWatch(() => ctx);
  /** @type {WeakMap<Song, ParsedTrack[]>} */
  const parsed = new WeakMap();

  /** @param {boolean} [afterPause] 停止直後は、suspend の反映を待たず resume を予約する */
  const resume = (afterPause = false) => {
    if (!ctx || ctx.state === "closed" || (!afterPause && ctx.state === "running")) return;
    // ブラウザが再開を拒んだ場合も、フォーカスが戻ったときや次の操作で再試行できる。
    void ctx.resume().catch(() => {});
  };

  const applyVolumes = () => {
    if (!ctx || !gains) return;
    gains.bgm.gain.setValueAtTime(effectiveVolume(settings.bgm), ctx.currentTime);
    gains.se.gain.setValueAtTime(effectiveVolume(settings.se), ctx.currentTime);
  };

  /** @param {AudioContext} c */
  const noiseBuffer = (c) => (noise ??= createNoiseBuffer(c));

  /**
   * 1 音を when 秒から length 秒鳴らす。
   * @param {GainNode} out @param {Exclude<Wave, "drum">} wave @param {number} freq @param {number | undefined} freqEnd
   * @param {number} when @param {number} length @param {number} volume
   * @returns {AudioScheduledSourceNode | null}
   */
  const voice = (out, wave, freq, freqEnd, when, length, volume) => {
    if (!ctx) return null;
    const env = ctx.createGain();
    env.gain.setValueAtTime(0, when);
    env.gain.linearRampToValueAtTime(volume * VOICE_GAIN, when + ENVELOPE.attack);
    env.gain.setValueAtTime(volume * VOICE_GAIN, Math.max(when + ENVELOPE.attack, when + length - ENVELOPE.release));
    env.gain.linearRampToValueAtTime(0, when + length);
    env.connect(out);
    /** @type {AudioScheduledSourceNode} */
    let source;
    if (wave === "noise") {
      const src = ctx.createBufferSource();
      src.buffer = noiseBuffer(ctx);
      src.loop = true;
      const filter = ctx.createBiquadFilter();
      filter.type = "lowpass";
      filter.frequency.setValueAtTime(freq || 8000, when);
      if (freqEnd) filter.frequency.exponentialRampToValueAtTime(freqEnd, when + length);
      src.connect(filter);
      filter.connect(env);
      source = src;
    } else {
      const osc = ctx.createOscillator();
      osc.type = wave;
      osc.frequency.setValueAtTime(freq, when);
      if (freqEnd) osc.frequency.exponentialRampToValueAtTime(freqEnd, when + length);
      osc.connect(env);
      source = osc;
    }
    source.start(when);
    source.stop(when + length + 0.01);
    return source;
  };

  const schedule = () => {
    const c = ctx;
    if (!c || !playing || !song) return;
    const now = playing;
    const buffer = noiseBuffer(c);
    const secs = stepSeconds(song.bpm, song.stepsPerBeat);
    const until = Math.floor((c.currentTime + LOOKAHEAD.aheadSec - now.start) / secs) + 1;
    if (until <= now.nextStep) return;
    const { tracks } = song;
    tracks.forEach((spec, i) => {
      for (const n of notesBetween(now.tracks[i], now.loop, now.nextStep, until)) {
        for (const v of playNote(c, now.inputs[i], spec, n, now.start + n.step * secs, n.length * secs, buffer)) {
          now.voices.add(v);
          v.onended = () => now.voices.delete(v);
        }
      }
    });
    now.nextStep = until;
  };

  /** @param {number} [fadeMs] 0 より大きければ音量 0 からフェードインする @param {number} [elapsed] 曲を再開する位置（秒） */
  const startMusic = (fadeMs = 0, elapsed = 0) => {
    if (!ctx || !gains || !song) return;
    let tracks = parsed.get(song);
    if (!tracks) { tracks = song.tracks.map((t) => parseTrack(t.notes)); parsed.set(song, tracks); }
    const bus = ctx.createGain();
    bus.connect(gains.bgm);
    bus.gain.setValueAtTime(fadeLevel(0, fadeMs, "in"), ctx.currentTime);
    if (fadeMs > 0) bus.gain.linearRampToValueAtTime(1, ctx.currentTime + fadeMs / 1000);
    const step = stepSeconds(song.bpm, song.stepsPerBeat);
    const loop = songLength(tracks);
    const offset = loop > 0 ? elapsed % (loop * step) : 0;
    const inputs = createMix(ctx, bus, song.tracks, step);
    playing = { tracks, loop, start: ctx.currentTime + 0.05 - offset, nextStep: Math.ceil(offset / step), timer: setInterval(schedule, LOOKAHEAD.intervalMs), bus, inputs, voices: new Set() };
    schedule();
  };

  /** @param {number} [fadeMs] 0 より大きければフェードアウトしてから止める（その間に次の曲を始めてよい） */
  const haltMusic = (fadeMs = 0) => {
    const old = playing;
    playing = null;
    if (!old) return;
    clearInterval(old.timer);
    const stop = () => {
      for (const v of old.voices) { try { v.stop(); } catch { /* もう止まっている */ } }
      old.voices.clear();
      old.bus.disconnect();
    };
    if (!ctx || fadeMs <= 0) { stop(); return; }
    old.bus.gain.cancelScheduledValues(ctx.currentTime);
    old.bus.gain.setValueAtTime(old.bus.gain.value, ctx.currentTime);
    old.bus.gain.linearRampToValueAtTime(0, ctx.currentTime + fadeMs / 1000);
    setTimeout(stop, fadeMs + LOOKAHEAD.aheadSec * 1000);
  };

  return {
    /**
     * クリックやキー入力の中で呼ぶ。鳴っていれば何もしない。ブラウザに止められていれば再開を試す（何度でも）。
     * recreate は「この操作で作り直してよい」。音の時計が止まったままのときだけ、曲の位置と設定を引き継いで作り直す。
     * @param {{ recreate?: boolean }} [options]
     * @returns {boolean} AudioContext を作ったか
     */
    unlock({ recreate = false } = {}) {
      const previous = ctx;
      if (previous && paused) return false;
      if (previous && previous.state !== "closed" && !(recreate && watch.stalled())) {
        resume();
        if (recreate) watch.tried();
        return false;
      }
      applyAudioSession(settings, options.nav);
      let replacement;
      try { replacement = createContext(); } catch { if (!paused) resume(); return false; }
      const elapsed = previous && playing ? Math.max(0, previous.currentTime - playing.start) : 0;
      haltMusic();
      gains?.bgm.disconnect();
      gains?.se.disconnect();
      if (previous && previous.state !== "closed") void previous.close().catch(() => {});
      if (previous) recreated++;
      ctx = replacement;
      noise = null;
      gains = { bgm: ctx.createGain(), se: ctx.createGain() };
      gains.bgm.connect(ctx.destination);
      gains.se.connect(ctx.destination);
      applyVolumes();
      if (paused) void ctx.suspend().catch(() => {});
      else { resume(); watch.start(); if (recreate) watch.tried(); }
      if (song) startMusic(0, elapsed);
      return true;
    },
    /**
     * 一時停止する / 再開する。止めている間は時間も止まるので、BGM は止めたところから続く。止めている間の効果音は鳴らさない（後からも鳴らない）。
     * @param {boolean} next
     */
    setPaused(next) {
      const changed = paused !== next;
      paused = next;
      if (paused) watch.stop();
      if (!ctx) return;
      if (changed && !paused) watch.start();
      if (!paused) resume(changed);
      else if (changed) void ctx.suspend().catch(() => {});
    },
    /** @returns {boolean} 一時停止中か */
    paused: () => paused,
    /** @returns {boolean} unlock 済みで鳴らせるか */
    ready: () => ctx !== null,
    /**
     * 音量とミュートを変える（すぐ反映）。音が出る設定ならマナーモードでも鳴らし、どちらも出ない設定ならほかのアプリの音楽を止めない（対応ブラウザだけ）。
     * @param {SoundSettings} next
     */
    setSettings(next) { settings = next; applyAudioSession(settings, options.nav); applyVolumes(); },
    /**
     * 確認用の今の様子。volume は BGM の音量、fade は今の曲のフェードの音量、recreated は作り直した回数。
     * @returns {{ state: string, time: number, session: string | null, song: Song | null, volume: number, fade: number, recreated: number }}
     */
    status: () => ({
      state: ctx?.state ?? "none", time: ctx?.currentTime ?? 0, session: audioSessionType(options.nav), song: playing ? song : null,
      volume: gains?.bgm.gain.value ?? 0, fade: playing?.bus.gain.value ?? 0, recreated,
    }),
    /**
     * 効果音を delayMs 後に鳴らす。unlock 前は鳴らさない。
     * @param {readonly Tone[]} tones
     * @param {number} [delayMs]
     */
    playEffect(tones, delayMs = 0) {
      if (!ctx || !gains || paused || effectiveVolume(settings.se) === 0) return;
      const base = ctx.currentTime + delayMs / 1000;
      for (const t of tones) voice(gains.se, t.wave, t.freq, t.freqEnd, base + (t.at ?? 0) / 1000, t.duration / 1000, t.volume ?? 1);
    },
    /**
     * BGM を頭から流してループする（同じ曲なら続ける）。unlock 前なら unlock したときに流す。
     * fadeMs を渡すと、前の曲をフェードアウトしながら次の曲をフェードインする（重ねて切り替える）。
     * @param {Song} next
     * @param {{ fadeMs?: number }} [options]
     */
    playMusic(next, options = {}) {
      if (song === next && playing) return;
      const fade = playing ? options.fadeMs ?? 0 : 0;
      haltMusic(fade);
      song = next;
      startMusic(fade);
    },
    /**
     * BGM を止める。fadeMs を渡すとフェードアウトしてから止める。
     * @param {{ fadeMs?: number }} [options]
     */
    stopMusic(options = {}) { haltMusic(options.fadeMs ?? 0); song = null; },
  };
}
