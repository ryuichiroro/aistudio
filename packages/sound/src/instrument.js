// BGM の楽器: 音の形（立ち上がり・減衰）・明るさ・揺れ・厚み・左右の位置・残響と、合成の太鼓。指定がなければ、まっすぐ伸びる音になる。

/** @typedef {import("./notes.js").TrackSpec} TrackSpec */
/** @typedef {import("./notes.js").Note} Note */
/** @typedef {import("./notes.js").Drum} Drum */

/** 1 音あたりの音量（重なっても割れにくく） */
export const VOICE_GAIN = 0.25;
/** BGM の 1 音の音量。明るさを削って減衰させるぶん、効果音より少し大きくする */
const NOTE_GAIN = 0.32;

/** 音の形の既定（秒。sustain は減衰したあとの音量の割合） */
const SHAPE = Object.freeze({ attack: 0.005, decay: 0, sustain: 1, release: 0.03 });
/** 残響: 曲の何ステップ後に返るか・返る割合・返る音の明るさ（Hz） */
const ECHO = Object.freeze({ steps: 3, feedback: 0.32, cutoff: 2400 });
/** 音程の揺れ: 速さ（Hz）と、鳴り始めてから揺れるまで（秒） */
const VIBRATO = Object.freeze({ rate: 5.5, delay: 0.18 });

/**
 * 合成に使う 1 秒の固定ノイズ。再生中は同じバッファを使い回せる。
 * @param {BaseAudioContext} ctx
 * @returns {AudioBuffer}
 */
export function createNoiseBuffer(ctx) {
  const buffer = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  let x = 0x2545f491;
  for (let i = 0; i < data.length; i++) {
    x ^= x << 13;
    x ^= x >>> 17;
    x ^= x << 5;
    data[i] = ((x >>> 0) / 0xffffffff) * 2 - 1;
  }
  return buffer;
}

/**
 * 太鼓の音: tone は音程のある胴（from → to Hz）、noise は皮や金物の鳴り（高域だけを通す Hz）、length は秒。claps があれば、その秒数だけずらして重ねて打つ。rings は金属の澄まない響き（下がらない音の Hz）、rumble は地鳴り（低域だけを通す Hz）
 * @type {Readonly<Record<Drum, Readonly<{ length: number, gain: number, tone?: readonly [number, number], noise?: number, claps?: readonly number[], rings?: readonly number[], rumble?: number }>>>}
 */
const DRUMS = Object.freeze({
  k: Object.freeze({ length: 0.2, gain: 2.4, tone: Object.freeze(/** @type {[number, number]} */ ([150, 45])) }),
  s: Object.freeze({ length: 0.16, gain: 1.1, tone: Object.freeze(/** @type {[number, number]} */ ([210, 130])), noise: 1400 }),
  t: Object.freeze({ length: 0.26, gain: 1.7, tone: Object.freeze(/** @type {[number, number]} */ ([190, 80])) }),
  h: Object.freeze({ length: 0.045, gain: 0.55, noise: 7000 }),
  o: Object.freeze({ length: 0.22, gain: 0.5, noise: 6000 }),
  c: Object.freeze({ length: 0.13, gain: 0.95, noise: 1100, claps: Object.freeze([0.011, 0.024]) }),
  p: Object.freeze({ length: 0.1, gain: 1.1, tone: Object.freeze(/** @type {[number, number]} */ ([430, 310])), noise: 2600 }),
  b: Object.freeze({ length: 0.42, gain: 2.5, tone: Object.freeze(/** @type {[number, number]} */ ([105, 42])) }),
  m: Object.freeze({ length: 0.5, gain: 1.3, tone: Object.freeze(/** @type {[number, number]} */ ([170, 70])), noise: 3200, rings: Object.freeze([417, 683, 1129, 1787]) }),
  z: Object.freeze({ length: 1.1, gain: 2.1, tone: Object.freeze(/** @type {[number, number]} */ ([120, 32])), noise: 1800, rumble: 420 }),
});

/**
 * 1 曲ぶんの音の通り道を作る。トラックごとに左右の位置と残響へ送る量を持つ。
 * @param {BaseAudioContext} ctx
 * @param {AudioNode} out
 * @param {readonly TrackSpec[]} tracks
 * @param {number} secs 1 ステップの秒数
 * @returns {AudioNode[]} トラックごとの入口
 */
export function createMix(ctx, out, tracks, secs) {
  /** @type {AudioNode | null} */
  let echo = null;
  if (tracks.some((t) => t.echo)) {
    const delay = ctx.createDelay(2);
    delay.delayTime.value = Math.min(1.9, secs * ECHO.steps);
    const tone = ctx.createBiquadFilter();
    tone.type = "lowpass";
    tone.frequency.value = ECHO.cutoff;
    const back = ctx.createGain();
    back.gain.value = ECHO.feedback;
    delay.connect(tone);
    tone.connect(back);
    back.connect(delay);
    tone.connect(out);
    echo = delay;
  }
  return tracks.map((t) => {
    const input = ctx.createStereoPanner();
    input.pan.value = t.pan ?? 0;
    input.connect(out);
    if (t.echo && echo) {
      const send = ctx.createGain();
      send.gain.value = t.echo;
      input.connect(send);
      send.connect(echo);
    }
    return input;
  });
}

/**
 * 1 音を予約する。
 * @param {BaseAudioContext} ctx
 * @param {AudioNode} out
 * @param {TrackSpec} spec
 * @param {Note} note
 * @param {number} when 鳴り始め（秒）
 * @param {number} length 長さ（秒）
 * @param {AudioBuffer} noise ノイズの波形
 * @returns {AudioScheduledSourceNode[]} 予約した音源（止めるときに使う）
 */
export function playNote(ctx, out, spec, note, when, length, noise) {
  const volume = (spec.volume ?? 1) * NOTE_GAIN;
  if (note.drum) return playDrum(ctx, out, note.drum, when, volume, noise);
  const attack = Math.min(spec.attack ?? SHAPE.attack, length / 2);
  const decay = spec.decay ?? SHAPE.decay;
  const hold = volume * (decay > 0 ? spec.sustain ?? SHAPE.sustain : 1);
  const end = when + length;
  const release = Math.min(spec.release ?? SHAPE.release, 1);
  const off = Math.max(when + attack, end - SHAPE.release); // 減衰する音の余韻（release）は、次の音に少し重なってよい
  const env = ctx.createGain();
  env.gain.value = 0;
  env.gain.setValueAtTime(0, when);
  env.gain.linearRampToValueAtTime(volume, when + attack);
  if (decay > 0) env.gain.setTargetAtTime(hold, when + attack, decay / 3);
  else env.gain.setValueAtTime(volume, off);
  if (decay > 0) env.gain.setTargetAtTime(0, off, release / 4);
  else env.gain.linearRampToValueAtTime(0, off + release);
  const stop = off + release + 0.02;
  /** @type {AudioNode} */
  let target = env;
  if (spec.cutoff || spec.wave === "noise") {
    const filter = ctx.createBiquadFilter();
    filter.type = "lowpass";
    filter.frequency.value = spec.cutoff ?? 8000;
    filter.connect(env);
    target = filter;
  }
  env.connect(out);
  if (spec.wave === "noise" || spec.wave === "drum") {
    const src = ctx.createBufferSource();
    src.buffer = noise;
    src.loop = true;
    src.connect(target);
    src.start(when);
    src.stop(stop);
    return [src];
  }
  const { wave } = spec;
  const spread = spec.detune ?? 0;
  /** @type {AudioScheduledSourceNode[]} */
  const sources = (spread ? [-spread, spread] : [0]).map((cents) => {
    const osc = ctx.createOscillator();
    osc.type = wave;
    osc.frequency.value = note.freq;
    osc.detune.value = cents;
    if (spec.vibrato && length > VIBRATO.delay * 2) {
      const lfo = ctx.createOscillator();
      const depth = ctx.createGain();
      lfo.frequency.value = VIBRATO.rate;
      depth.gain.value = spec.vibrato;
      lfo.connect(depth);
      depth.connect(osc.detune);
      lfo.start(when + VIBRATO.delay);
      lfo.stop(stop);
    }
    osc.connect(target);
    osc.start(when);
    osc.stop(stop);
    return osc;
  });
  return sources;
}

/**
 * 太鼓を 1 つ鳴らす。
 * @param {BaseAudioContext} ctx @param {AudioNode} out @param {Drum} kind @param {number} when @param {number} volume @param {AudioBuffer} noise
 * @returns {AudioScheduledSourceNode[]}
 */
function playDrum(ctx, out, kind, when, volume, noise) {
  const d = DRUMS[kind];
  const end = when + d.length;
  /** @param {number} level @param {number} [until] 消え終わる時刻 */
  const fade = (level, until = end) => {
    const env = ctx.createGain();
    env.gain.value = 0; // 既定の 1 のままだと、鳴り始めの一瞬に漏れて雑音になる
    env.gain.setValueAtTime(volume * d.gain * level, when);
    for (const at of d.claps ?? []) { // 何人かの手が少しずつずれて鳴る
      env.gain.exponentialRampToValueAtTime(volume * d.gain * level * 0.15, when + at - 0.001);
      env.gain.linearRampToValueAtTime(volume * d.gain * level, when + at);
    }
    env.gain.exponentialRampToValueAtTime(0.0001, until);
    env.connect(out);
    return env;
  };
  /** @type {AudioScheduledSourceNode[]} */
  const sources = [];
  if (d.tone) {
    const osc = ctx.createOscillator();
    osc.type = "sine";
    osc.frequency.setValueAtTime(d.tone[0], when);
    osc.frequency.exponentialRampToValueAtTime(d.tone[1], when + d.length * 0.5);
    osc.connect(fade(d.noise ? 0.6 : 1));
    sources.push(osc);
  }
  if (d.noise) {
    const src = ctx.createBufferSource();
    src.buffer = noise;
    src.loop = true;
    const filter = ctx.createBiquadFilter();
    filter.type = "highpass";
    filter.frequency.value = d.noise;
    src.connect(filter);
    filter.connect(d.rings || d.rumble ? fade(0.5, when + d.length * 0.3) : fade(1)); // 金属と雷は、鋭い鳴りが先に消えて響きが残る
    sources.push(src);
  }
  for (const [i, freq] of (d.rings ?? []).entries()) { // 高い響きほど小さい
    const osc = ctx.createOscillator();
    osc.type = "triangle";
    osc.frequency.value = freq;
    osc.connect(fade(0.3 / (i + 1)));
    sources.push(osc);
  }
  if (d.rumble) {
    const src = ctx.createBufferSource();
    src.buffer = noise;
    src.loop = true;
    const filter = ctx.createBiquadFilter();
    filter.type = "lowpass";
    filter.frequency.value = d.rumble;
    src.connect(filter);
    filter.connect(fade(1.2));
    sources.push(src);
  }
  for (const s of sources) { s.start(when); s.stop(end + 0.01); }
  return sources;
}
