// 試聴と音量計測用。楽器、信号経路、固定ノイズ、ループ規則は @kit/sound を使う。
import { createMix, createNoiseBuffer, notesBetween, parseTrack, playNote, songLength, stepSeconds } from "@kit/sound";

/** @typedef {import("@kit/sound").Song} Song */

/** ゲームのエンジンが最初の音を予約するまでの秒数。 */
export const MUSIC_START = 0.05;

/**
 * トラックの入口を受け取る、音符の予約処理を作る。
 * @param {BaseAudioContext} ctx
 * @param {Song} song
 * @param {AudioNode[]} inputs パートごとのミックス入口
 */
export function musicTimeline(ctx, song, inputs) {
  const tracks = song.tracks.map((track) => parseTrack(track.notes));
  const step = stepSeconds(song.bpm, song.stepsPerBeat);
  const loop = songLength(tracks);
  const noise = createNoiseBuffer(ctx);

  /**
   * 通し番号 [from, to) の音符を鳴らす。
   * @param {number} from @param {number} to @param {number} origin 曲頭の時刻
   * @param {(source: AudioScheduledSourceNode) => void} [onSource]
   */
  function schedule(from, to, origin, onSource) {
    tracks.forEach((track, index) => {
      for (const note of notesBetween(track, loop, from, to)) {
        const sources = playNote(ctx, inputs[index], song.tracks[index], note, origin + note.step * step, note.length * step, noise);
        if (onSource) sources.forEach(onSource);
      }
    });
  }

  return { step, loop, seconds: loop * step, schedule };
}

/**
 * ウォームアップなしの曲頭から指定の周数をまとめて合成する。生の浮動小数点出力を返す。
 * @param {Song} song
 * @param {{ gain: number, sampleRate: number, loops: number }} options
 * @returns {Promise<AudioBuffer>}
 */
export async function renderMusic(song, { gain, sampleRate, loops }) {
  const step = stepSeconds(song.bpm, song.stepsPerBeat);
  const loop = songLength(song.tracks.map((track) => parseTrack(track.notes)));
  const length = Math.ceil((MUSIC_START + loops * loop * step) * sampleRate);
  const ctx = new OfflineAudioContext(2, length, sampleRate);
  const bus = ctx.createGain();
  bus.gain.value = gain;
  bus.connect(ctx.destination);
  const timeline = musicTimeline(ctx, song, createMix(ctx, bus, song.tracks, step));
  const end = loops * loop;
  const batch = Math.ceil(2 / step);
  // 先の音源を一度に作ると、レンダラーが未再生ノードも長時間抱える。
  // 2秒分ずつ予約し、バッチの切れ目の50ms前でオフライン時計を一度止める。
  let until = Math.min(batch, end);
  timeline.schedule(0, until, MUSIC_START);
  let paused = until < end ? ctx.suspend(until * step) : null;
  const rendered = ctx.startRendering();
  while (paused) {
    await paused;
    const next = Math.min(until + batch, end);
    timeline.schedule(until, next, MUSIC_START);
    until = next;
    paused = until < end ? ctx.suspend(until * step) : null;
    await ctx.resume();
  }
  return rendered;
}

/**
 * 継ぎ目の前後を合成し、各パートのバッファを返す。余韻を作るために直前の音符も予約する。
 * @param {Song} song
 * @param {number} sampleRate
 * @param {number} seconds 継ぎ目の前後に取る秒数
 * @returns {Promise<AudioBuffer[]>}
 */
export async function renderSeam(song, sampleRate, seconds) {
  const step = stepSeconds(song.bpm, song.stepsPerBeat);
  const loop = songLength(song.tracks.map((track) => parseTrack(track.notes)));
  const from = Math.max(0, Math.floor((loop * step - seconds - 8) / step));
  const origin = MUSIC_START - from * step;
  const seam = origin + loop * step;
  const start = Math.round((seam - seconds) * sampleRate);
  const size = Math.round(2 * seconds * sampleRate);
  const ctx = new OfflineAudioContext(song.tracks.length * 2, start + size, sampleRate);
  const merger = ctx.createChannelMerger(song.tracks.length * 2);
  merger.connect(ctx.destination);
  // 線形の残響をパートごとに分けると、試聴中に残響ごとミュートできる。
  const inputs = song.tracks.map((track, index) => {
    const channels = ctx.createChannelSplitter(2);
    channels.connect(merger, 0, index * 2);
    channels.connect(merger, 1, index * 2 + 1);
    return createMix(ctx, channels, [track], step)[0];
  });
  musicTimeline(ctx, song, inputs).schedule(from, loop + Math.ceil(seconds / step), origin);
  const rendered = await ctx.startRendering();
  return song.tracks.map((_, index) => {
    const buffer = ctx.createBuffer(2, size, sampleRate);
    for (let channel = 0; channel < 2; channel++) {
      buffer.getChannelData(channel).set(rendered.getChannelData(index * 2 + channel).subarray(start, start + size));
    }
    return buffer;
  });
}
