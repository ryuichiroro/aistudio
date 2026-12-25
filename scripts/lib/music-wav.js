// ブラウザで動く合成・計測。WAV は 16-bit PCM、測定は量子化する前の Web Audio の浮動小数点。
import { createSound } from "@kit/sound";
import { MUSIC_CATALOG } from "../../apps/games/roguelike/src/data/music-catalog.js";
import { SFX, SOUND_SETTINGS } from "../../apps/games/roguelike/src/data/sound.js";
import { MUSIC_START, renderMusic } from "../../apps/games/roguelike/src/ui/music-render.js";
import { scoreMusic } from "./music-score.js";

const RATE = 48_000;
const SFX_ANCHOR = MUSIC_START * RATE;
const DEFAULT = SOUND_SETTINGS.defaults;
const COMPARE = ["step", "hit", "hurt", "levelUp", "bossAppear", "evolve", "clear"];
const db = (value) => value > 0 ? 20 * Math.log10(value) : null;
const channels = (buffer) => [buffer.getChannelData(0), buffer.getChannelData(1)];
const effectLength = (tones) => Math.max(...tones.map((tone) => (tone.at ?? 0) + tone.duration)) / 1000;

function encodeWav(buffer, from, count) {
  const bytes = new ArrayBuffer(44 + count * 4);
  const wav = new DataView(bytes);
  function label(at, value) {
    [...value].forEach((char, i) => wav.setUint8(at + i, char.charCodeAt(0)));
  }
  label(0, "RIFF");
  wav.setUint32(4, bytes.byteLength - 8, true);
  label(8, "WAVE");
  label(12, "fmt ");
  wav.setUint32(16, 16, true);
  wav.setUint16(20, 1, true);
  wav.setUint16(22, 2, true);
  wav.setUint32(24, buffer.sampleRate, true);
  wav.setUint32(28, buffer.sampleRate * 4, true);
  wav.setUint16(32, 4, true);
  wav.setUint16(34, 16, true);
  label(36, "data");
  wav.setUint32(40, count * 4, true);
  const sides = channels(buffer);
  for (let i = 0; i < count; i++) {
    for (let side = 0; side < 2; side++) {
      const clamped = Math.max(-1, Math.min(1, sides[side][from + i]));
      wav.setInt16(44 + i * 4 + side * 2, Math.round(clamped * (clamped < 0 ? 32768 : 32767)), true);
    }
  }
  return bytes;
}

function levels(sides, start, end, gain = 1) {
  let peak = 0;
  let squares = 0;
  let clips = 0;
  let zeroFrames = 0;
  let maxZeroFrames = 0;
  let quiet = 0;
  let maxQuiet = 0;
  const window = RATE / 100;
  for (let base = start; base < end; base += window) {
    const limit = Math.min(base + window, end);
    let block = 0;
    for (let i = base; i < limit; i++) {
      const left = sides[0][i] * gain;
      const right = sides[1][i] * gain;
      const a = Math.max(Math.abs(left), Math.abs(right));
      peak = Math.max(peak, a);
      clips += Number(Math.abs(left) >= 1) + Number(Math.abs(right) >= 1);
      zeroFrames = a === 0 ? zeroFrames + 1 : 0;
      maxZeroFrames = Math.max(maxZeroFrames, zeroFrames);
      block += left * left + right * right;
    }
    squares += block;
    quiet = block < 2 * (limit - base) * 1e-6 ? quiet + limit - base : 0;
    maxQuiet = Math.max(maxQuiet, quiet);
  }
  const rms = Math.sqrt(squares / (2 * (end - start)));
  return { rms, rmsDb: db(rms), peak, peakDb: db(peak), clips, zeroMs: 1000 * maxZeroFrames / RATE, quietMs: 1000 * maxQuiet / RATE };
}

function seamStats(sides, seam) {
  const delta = (i) => Math.max(...sides.map((side) => Math.abs(side[i] - side[i - 1])));
  const around = [];
  let nearMax = 0;
  for (let d = -RATE / 2; d <= RATE / 2; d++) {
    const jump = delta(seam + d);
    if (Math.abs(d) <= RATE * 0.002) nearMax = Math.max(nearMax, jump);
    else around.push(jump);
  }
  around.sort((a, b) => a - b);
  return { jump: delta(seam), nearMax, nearbyP99: around[Math.floor(around.length * 0.99)] };
}

async function renderEffects(tones, repeats = []) {
  const seconds = effectLength(tones);
  const ctx = new OfflineAudioContext(2, Math.ceil((MUSIC_START + seconds + 0.012) * RATE), RATE);
  const sound = createSound({ createContext: () => ctx });
  sound.unlock();
  sound.playEffect(tones, MUSIC_START * 1000);
  for (const extra of repeats) sound.playEffect(extra, MUSIC_START * 1000);
  return ctx.startRendering();
}

function compareMix(bgm, from, count, sfx, offsets = 16) {
  const length = sfx[0].length - SFX_ANCHOR;
  const bgmGain = DEFAULT.bgm.volume;
  const seGain = DEFAULT.se.volume;
  let defaultPeak = 0;
  let fullPeak = 0;
  let fullClips = 0;
  let defaultClips = 0;
  let bgmSquares = 0;
  for (let j = 0; j < offsets; j++) {
    const start = from + Math.floor(j * count / offsets);
    let runFullClips = 0;
    let runDefaultClips = 0;
    for (let side = 0; side < 2; side++) {
      for (let i = 0; i < length; i++) {
        const music = bgm[side][from + (start - from + i) % count];
        const effect = sfx[side][SFX_ANCHOR + i];
        const full = Math.abs(music + effect);
        const standard = Math.abs(music * bgmGain + effect * seGain);
        fullPeak = Math.max(fullPeak, full);
        defaultPeak = Math.max(defaultPeak, standard);
        runFullClips += Number(full >= 1);
        runDefaultClips += Number(standard >= 1);
        bgmSquares += (music * bgmGain) ** 2;
      }
    }
    fullClips = Math.max(fullClips, runFullClips);
    defaultClips = Math.max(defaultClips, runDefaultClips);
  }
  return { defaultPeak, fullPeak, defaultClips, fullClips, bgmWindowRms: Math.sqrt(bgmSquares / (offsets * length * 2)) };
}

async function upload(file, body) {
  const response = await fetch(`/out/${file}`, { method: "POST", body });
  if (!response.ok) throw new Error(`${file}: HTTP ${response.status}`);
}

/** 曲と効果音を合成して計測し、書き出しサーバへ WAV と JSON を渡す。 @param {string[]} [ids] 書き出す曲（空なら全曲） */
export async function exportAll(ids = []) {
  const effects = {};
  const mixes = {};
  for (const [id, tones] of Object.entries(SFX)) {
    const buffer = await renderEffects(tones);
    const data = channels(buffer);
    const end = SFX_ANCHOR + Math.round(effectLength(tones) * RATE);
    effects[id] = { seconds: effectLength(tones), default: levels(data, SFX_ANCHOR, end, DEFAULT.se.volume), raw: levels(data, SFX_ANCHOR, end) };
    if (COMPARE.includes(id)) mixes[id] = data.map((side) => side.subarray(0, end));
  }
  const stack = await renderEffects(SFX.blast, [SFX.hit, SFX.hit, SFX.epicHit]);
  mixes.stack = channels(stack);

  const songs = {};
  for (const { id, title, scene, song, seconds } of MUSIC_CATALOG.filter((entry) => !ids.length || ids.includes(entry.id))) {
    const buffer = await renderMusic(song, { gain: 1, sampleRate: RATE, loops: 2 });
    const data = channels(buffer);
    const first = Math.round(MUSIC_START * RATE);
    const seam = Math.round((MUSIC_START + seconds) * RATE);
    const end = Math.round((MUSIC_START + 2 * seconds) * RATE);
    const blend = Object.fromEntries(Object.entries(mixes).map(([name, sides]) => {
      const result = compareMix(data, seam, end - seam, sides);
      return [name, { ...result, effectVsBgmDb: effects[name] ? db(effects[name].default.rms / result.bgmWindowRms) : null }];
    }));
    songs[id] = { title, scene, seconds, bpm: song.bpm, raw: levels(data, seam, end),
      default: levels(data, seam, end, DEFAULT.bgm.volume), first: levels(data, first, seam, DEFAULT.bgm.volume),
      seam: seamStats(data, seam), blend };
    // WAV もミックスの既定値。初回と次の周を連続で収録し、接続時の余韻を含める。
    data.forEach((side) => { for (let i = first; i < end; i++) side[i] *= DEFAULT.bgm.volume; });
    await upload(`${id}.wav`, encodeWav(buffer, first, end - first));
  }
  await upload("report.json", JSON.stringify({
    sampleRate: RATE, browser: navigator.userAgent, settings: DEFAULT, songs, effects, score: scoreMusic(MUSIC_CATALOG),
  }, null, 2));
}
