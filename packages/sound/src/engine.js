// Web Audio API の再生部分: 効果音の合成と、BGM の切り替え（曲 1 回分の再生は playback.js）。BGM と効果音は別々の音量。
import { parseTrack } from "./notes.js";
import { VOICE_GAIN, createNoiseBuffer } from "./instrument.js";
import { startPlayback } from "./playback.js";
import { effectiveVolume } from "./settings.js";
import { createClockWatch } from "./recovery.js";
import { applyAudioSession, audioSessionType } from "./session.js";

/** @typedef {import("./notes.js").Wave} Wave */
/** @typedef {import("./notes.js").Song} Song */
/** @typedef {import("./notes.js").ParsedTrack} ParsedTrack */
/** @typedef {import("./settings.js").SoundSettings} SoundSettings */
/**
 * 効果音の 1 音。時間はミリ秒。freqEnd があれば鳴っている間に周波数を滑らせる（ノイズは低域通過の周波数）。decay なら、鐘のように鳴り始めから消えていく。
 * @typedef {{ wave: Exclude<Wave, "drum">, freq: number, freqEnd?: number, at?: number, duration: number, volume?: number, decay?: boolean }} Tone
 */

/** 効果音の立ち上がりと音の切れ目（秒） */
const ENVELOPE = Object.freeze({ attack: 0.005, release: 0.03, decayTo: 0.06 }); // decayTo は decay の音が消える直前の割合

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
  /** 今の曲の 1 周が終わったときに呼ぶもの（ループする曲なら undefined） @type {(() => void) | undefined} */
  let onSongEnd;
  /** @typedef {ReturnType<typeof startPlayback>} Playback */
  /** 流している曲 @type {Playback | null} */
  let playing = null;
  /** 片付けていない再生のすべて（流している曲と、フェードアウト中の前の曲） @type {Set<Playback>} */
  const alive = new Set();
  /** 最後に鳴らした solo の効果音のまとまり @type {GainNode | null} */
  let soloBus = null;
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
   * @param {number} when @param {number} length @param {number} volume @param {boolean} [decay]
   * @returns {AudioScheduledSourceNode | null}
   */
  const voice = (out, wave, freq, freqEnd, when, length, volume, decay = false) => {
    if (!ctx) return null;
    const env = ctx.createGain();
    env.gain.setValueAtTime(0, when);
    env.gain.linearRampToValueAtTime(volume * VOICE_GAIN, when + ENVELOPE.attack);
    const release = Math.max(when + ENVELOPE.attack, when + length - ENVELOPE.release);
    if (decay) env.gain.exponentialRampToValueAtTime(volume * VOICE_GAIN * ENVELOPE.decayTo, release);
    else env.gain.setValueAtTime(volume * VOICE_GAIN, release);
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

  /** @param {number} [fadeMs] 0 より大きければ音量 0 からフェードインする @param {number} [elapsed] 曲を再開する位置（秒） */
  const startMusic = (fadeMs = 0, elapsed = 0) => {
    if (!ctx || !gains || !song) return;
    let tracks = parsed.get(song);
    if (!tracks) { tracks = song.tracks.map((t) => parseTrack(t.notes)); parsed.set(song, tracks); }
    const notify = onSongEnd;
    const onEnd = notify && (() => {
      notify();
      if (playing === playback) { haltMusic(); song = null; } // 次の曲が決まらなければ止める
    });
    const playback = startPlayback(ctx, gains.bgm, song, tracks, noiseBuffer(ctx), { fadeMs, elapsed, onEnd, onDispose: () => alive.delete(playback) });
    alive.add(playback);
    playing = playback;
  };

  /** @param {number} [fadeMs] 0 より大きければフェードアウトしてから止める（その間に次の曲を始めてよい）。0 なら、フェードアウト中の前の曲もすぐ止める */
  const haltMusic = (fadeMs = 0) => {
    if (fadeMs > 0) playing?.fadeOut(fadeMs);
    else for (const p of alive) p.dispose();
    playing = null;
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
      const elapsed = playing?.position() ?? 0;
      haltMusic();
      gains?.bgm.disconnect();
      gains?.se.disconnect();
      if (previous && previous.state !== "closed") void previous.close().catch(() => {});
      if (previous) recreated++;
      ctx = replacement;
      noise = null;
      soloBus = null;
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
      volume: gains?.bgm.gain.value ?? 0, fade: playing?.level() ?? 0, recreated,
    }),
    /**
     * 効果音を delayMs 後に鳴らす。unlock 前は鳴らさない。
     * solo なら、前の solo の音をすぐ消してから鳴らす（連打しても積み重ならない）。
     * @param {readonly Tone[]} tones
     * @param {number} [delayMs]
     * @param {{ solo?: boolean }} [options]
     */
    playEffect(tones, delayMs = 0, { solo = false } = {}) {
      if (!ctx || !gains || paused || effectiveVolume(settings.se) === 0) return;
      const base = ctx.currentTime + delayMs / 1000;
      let out = gains.se;
      if (solo) {
        soloBus?.gain.setValueAtTime(1, base);
        soloBus?.gain.linearRampToValueAtTime(0, base + ENVELOPE.attack);
        out = soloBus = ctx.createGain();
        out.connect(gains.se);
      }
      for (const t of tones) voice(out, t.wave, t.freq, t.freqEnd, base + (t.at ?? 0) / 1000, t.duration / 1000, t.volume ?? 1, t.decay);
    },
    /**
     * BGM を頭から流してループする（同じ曲なら続ける）。unlock 前なら unlock したときに流す。
     * fadeMs を渡すと、前の曲をフェードアウトしながら次の曲をフェードインする（重ねて切り替える）。
     * onEnd を渡すと、頭から 1 周だけ流し、終わったら呼ぶ（この中で次の曲を流す。流さなければ止まる）。1 周は音の時計で測り、一時停止中は進まない。途中でほかの曲に替えるか止めたら呼ばない。
     * @param {Song} next
     * @param {{ fadeMs?: number, onEnd?: () => void }} [options]
     */
    playMusic(next, options = {}) {
      if (song === next && playing && !playing.once && !options.onEnd) return;
      const fadeMs = options.fadeMs ?? 0;
      const fadeIn = playing ? fadeMs : 0;
      haltMusic(fadeMs);
      song = next;
      onSongEnd = options.onEnd;
      startMusic(fadeIn);
    },
    /**
     * BGM を止める。fadeMs を渡すとフェードアウトしてから止める。渡さなければ、切り替え中の前の曲もすぐ止める。
     * @param {{ fadeMs?: number }} [options]
     */
    stopMusic(options = {}) { haltMusic(options.fadeMs ?? 0); song = null; },
  };
}
