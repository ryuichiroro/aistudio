// 曲 1 回分の再生: 先読みの予約・フェード・1 周の終わり・後片付け。時刻はすべて音の時計（currentTime）で測るので、一時停止している間は進まない。
import { songLength, notesBetween, stepSeconds } from "./notes.js";
import { createMix, playNote } from "./instrument.js";

/** @typedef {import("./notes.js").Song} Song */
/** @typedef {import("./notes.js").ParsedTrack} ParsedTrack */

/** 先読みの間隔、先読みする長さ、流し始める前の余裕（秒） */
const LOOKAHEAD = Object.freeze({ intervalMs: 50, aheadSec: 0.25, leadSec: 0.05 });
/** ステップの境目ちょうどを、小数の誤差で「過ぎた」とみなさないための幅（ステップ） */
const STEP_EPSILON = 1e-6;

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
 * 曲を流し始める。止めるか、フェードアウトが終わるまで予約を続ける。
 * @param {AudioContext} ctx
 * @param {AudioNode} out
 * @param {Song} song
 * @param {ParsedTrack[]} tracks song のトラックを解釈したもの
 * @param {AudioBuffer} noise
 * @param {{ fadeMs?: number, elapsed?: number, onEnd?: () => void, onDispose?: () => void }} [options]
 *   fadeMs はフェードインの長さ、elapsed は始める位置（秒）。onEnd を渡すと 1 周だけ予約し、1 周の終わりに 1 回呼ぶ。onDispose は片付けたとき
 */
export function startPlayback(ctx, out, song, tracks, noise, options = {}) {
  const { fadeMs = 0, elapsed = 0, onEnd, onDispose } = options;
  const secs = stepSeconds(song.bpm, song.stepsPerBeat);
  const loop = songLength(tracks);
  const lap = loop * secs;
  const offset = onEnd ? Math.min(elapsed, lap) : lap > 0 ? elapsed % lap : 0;
  const born = ctx.currentTime;
  const start = born + LOOKAHEAD.leadSec - offset;
  /** この曲だけの音量（フェード用） */
  const bus = ctx.createGain();
  bus.connect(out);
  bus.gain.setValueAtTime(fadeLevel(0, fadeMs, "in"), born);
  if (fadeMs > 0) bus.gain.linearRampToValueAtTime(1, born + fadeMs / 1000);
  const inputs = createMix(ctx, bus, song.tracks, secs);
  /** 予約した音 @type {Set<AudioScheduledSourceNode>} */
  const voices = new Set();
  let nextStep = Math.ceil(offset / secs - STEP_EPSILON);
  /** フェードアウトが終わる時刻（していなければ Infinity） */
  let silentAt = Infinity;
  let ended = false;
  let disposed = false;

  const schedule = () => {
    const now = ctx.currentTime;
    // 処理が詰まって過ぎてしまったステップは鳴らさず、今の位置から続ける
    const from = Math.max(nextStep, Math.ceil((now - start) / secs - STEP_EPSILON));
    const until = Math.min(
      Math.floor((now + LOOKAHEAD.aheadSec - start) / secs) + 1,
      Math.ceil((silentAt - start) / secs), onEnd ? loop : Infinity,
    );
    if (until <= from) return;
    song.tracks.forEach((spec, i) => {
      for (const n of notesBetween(tracks[i], loop, from, until)) {
        for (const v of playNote(ctx, inputs[i], spec, n, start + n.step * secs, n.length * secs, noise)) {
          voices.add(v);
          v.onended = () => voices.delete(v);
        }
      }
    });
    nextStep = until;
  };

  /** すぐに止めて片付ける（何度呼んでもよい） */
  const dispose = () => {
    if (disposed) return;
    disposed = true;
    clearInterval(timer);
    for (const v of voices) { try { v.stop(); } catch { /* もう止まっている */ } }
    voices.clear();
    bus.disconnect();
    onDispose?.();
  };

  const tick = () => {
    if (ctx.currentTime >= silentAt) { dispose(); return; }
    schedule();
    if (onEnd && !ended && silentAt === Infinity && ctx.currentTime >= start + lap) { ended = true; onEnd(); }
  };
  const timer = setInterval(tick, LOOKAHEAD.intervalMs);
  schedule();

  return {
    /** 1 周だけ流す曲か */
    once: onEnd !== undefined,
    dispose,
    /** 今の音量から fadeMs かけて消し、消えたら片付ける。まだ聞こえていなければすぐ片付ける @param {number} ms */
    fadeOut(ms) {
      const now = ctx.currentTime;
      const level = fadeLevel((now - born) * 1000, fadeMs, "in");
      if (ms <= 0 || level === 0) { dispose(); return; }
      silentAt = now + ms / 1000;
      bus.gain.cancelScheduledValues(now);
      bus.gain.setValueAtTime(level, now);
      bus.gain.linearRampToValueAtTime(0, silentAt);
    },
    /** @returns {number} 曲の頭からの位置（秒） */
    position: () => Math.max(0, ctx.currentTime - start),
    /** @returns {number} 今のフェードの音量 */
    level: () => bus.gain.value,
  };
}
