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
 * attack は立ち上がりの長さ、cutoff は音色を丸める低域通過の周波数（ノイズでは使わない）。
 * @typedef {{ wave: Exclude<Wave, "drum">, freq: number, freqEnd?: number, at?: number, duration: number, volume?: number, decay?: boolean, attack?: number, cutoff?: number }} Tone
 */

/** 効果音の立ち上がりと音の切れ目（秒） */
const ENVELOPE = Object.freeze({ attack: 0.005, release: 0.03, decayTo: 0.06 }); // decayTo は decay の音が消える直前の割合
/** 効果音の間だけ BGM を下げるときの、下げる長さと戻す長さ（秒） */
const DUCK = Object.freeze({ down: 0.03, up: 0.4 });

/** 効果音の長さ（ミリ秒。いちばん遅く終わる音まで） @param {readonly Tone[]} tones @returns {number} */
export const effectMs = (tones) => Math.max(0, ...tones.map((t) => (t.at ?? 0) + t.duration));

/**
 * 音を鳴らす係を作る。unlock() を呼ぶまで（最初のクリックかキー入力の中で呼ぶ）は何も鳴らさない。
 * 音の時計が止まっていないかを見張り、止まっていたら次の操作（unlock）で戻す。
 * @param {{ createContext?: () => AudioContext, nav?: object }} [options] 既定は new AudioContext() と navigator
 */
export function createSound(options = {}) {
  const createContext = options.createContext ?? (() => new AudioContext());
  /** @type {AudioContext | null} */
  let ctx = null;
  /** @type {{ bgm: GainNode, duck: GainNode, se: GainNode } | null} duck は効果音の間だけ BGM を下げる（音量の設定とは別） */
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
  /** 最後に鳴らした solo の効果音のまとまり（組の名前ごと） @type {Map<string, GainNode>} */
  const soloBuses = new Map();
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
   * 1 音を when 秒から鳴らす。
   * @param {GainNode} out @param {Tone} tone @param {number} when
   */
  const voice = (out, { wave, freq, freqEnd, duration, volume = 1, decay, attack: rise, cutoff }, when) => {
    if (!ctx) return;
    const length = duration / 1000;
    const attack = rise === undefined ? ENVELOPE.attack : Math.min(rise / 1000, length / 2);
    const env = ctx.createGain();
    env.gain.setValueAtTime(0, when);
    env.gain.linearRampToValueAtTime(volume * VOICE_GAIN, when + attack);
    const release = Math.max(when + attack, when + length - ENVELOPE.release);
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
      if (cutoff) {
        const filter = ctx.createBiquadFilter();
        filter.type = "lowpass";
        filter.frequency.setValueAtTime(cutoff, when);
        osc.connect(filter);
        filter.connect(env);
      } else osc.connect(env);
      source = osc;
    }
    source.start(when);
    source.stop(when + length + 0.01);
  };

  /** solo の組で鳴っている音を、at 秒から fade 秒で消す @param {string} name @param {number} at @param {number} fade */
  const hushSolo = (name, at, fade) => {
    const bus = soloBuses.get(name);
    bus?.gain.setValueAtTime(1, at);
    bus?.gain.linearRampToValueAtTime(0, at + fade);
    soloBuses.delete(name);
  };

  /** BGM を今の大きさから level まで下げ、until 秒に戻し始める。戻すところまで先に予約するので、画面や曲が変わっても必ず戻る @param {number} level @param {number} until */
  const duckMusic = (level, until) => {
    if (!ctx || !gains) return;
    const { gain } = gains.duck;
    const now = ctx.currentTime, from = gain.value;
    gain.cancelScheduledValues(now);
    gain.setValueAtTime(from, now);
    if (until > now + DUCK.down) {
      gain.linearRampToValueAtTime(level, now + DUCK.down);
      gain.setValueAtTime(level, until);
    }
    gain.linearRampToValueAtTime(1, Math.max(now, until) + DUCK.up);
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
      gains?.duck.disconnect();
      gains?.se.disconnect();
      if (previous && previous.state !== "closed") void previous.close().catch(() => {});
      if (previous) recreated++;
      ctx = replacement;
      noise = null;
      soloBuses.clear();
      gains = { bgm: ctx.createGain(), duck: ctx.createGain(), se: ctx.createGain() };
      gains.duck.gain.setValueAtTime(1, ctx.currentTime);
      gains.bgm.connect(gains.duck);
      gains.duck.connect(ctx.destination);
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
     * 確認用の今の様子。volume は BGM の音量、duck は効果音の間だけ下げる割合（ふだんは 1）、fade は今の曲のフェードの音量、recreated は作り直した回数。
     * @returns {{ state: string, time: number, session: string | null, song: Song | null, volume: number, duck: number, fade: number, recreated: number }}
     */
    status: () => ({
      state: ctx?.state ?? "none", time: ctx?.currentTime ?? 0, session: audioSessionType(options.nav), song: playing ? song : null,
      volume: gains?.bgm.gain.value ?? 0, duck: gains?.duck.gain.value ?? 1, fade: playing?.level() ?? 0, recreated,
    }),
    /**
     * 効果音を delayMs 後に鳴らす。unlock 前は鳴らさない。
     * solo なら、前の solo の音をすぐ消してから鳴らす（連打しても積み重ならない）。文字列なら、その名前の組の中だけで消す。
     * duck を渡すと、鳴っている間だけ BGM をその割合まで下げ、終わりに戻す。音量の設定は変えない。
     * @param {readonly Tone[]} tones
     * @param {number} [delayMs]
     * @param {{ solo?: boolean | string, duck?: number }} [options]
     */
    playEffect(tones, delayMs = 0, { solo = false, duck } = {}) {
      if (!ctx || !gains || paused || effectiveVolume(settings.se) === 0) return;
      const base = ctx.currentTime + delayMs / 1000;
      let out = gains.se;
      if (solo !== false) {
        const name = solo === true ? "" : solo;
        hushSolo(name, base, ENVELOPE.attack);
        out = ctx.createGain();
        out.connect(gains.se);
        soloBuses.set(name, out);
      }
      for (const t of tones) voice(out, t, base + (t.at ?? 0) / 1000);
      if (duck !== undefined) duckMusic(duck, base + effectMs(tones) / 1000);
    },
    /**
     * solo の組で鳴っている効果音を消し、下げていた BGM を戻し始める。鳴っていなければ何もしない。
     * @param {string} solo playEffect に渡した組の名前
     * @param {number} [fadeMs]
     */
    stopEffect(solo, fadeMs = 80) {
      if (!ctx || !soloBuses.has(solo)) return;
      hushSolo(solo, ctx.currentTime, fadeMs / 1000);
      if (gains && gains.duck.gain.value < 1) duckMusic(1, ctx.currentTime);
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
