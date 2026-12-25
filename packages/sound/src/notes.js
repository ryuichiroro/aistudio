// 音符データの解釈（純粋関数）。1 トラックは空白区切りの音符の並び: 「C4」「F#3:2」「Bb5:4」「r:2」（休符）「x」（ノイズを鳴らす）・太鼓「k」（大太鼓）「s」（小太鼓）「t」（低い太鼓）「h」（閉じた金物）「o」（開いた金物）「c」（手拍子）「p」（手太鼓の高い音）「b」（心音のような深い低音）「m」（重い金属の打撃）「z」（雷）。
// 「:数」は長さ（ステップ数、既定 1）。「|」は小節の区切りの目印で無視する。

/** @typedef {"square" | "triangle" | "sawtooth" | "sine" | "noise" | "drum"} Wave drum は太鼓だけのトラック */
/** @typedef {"k" | "s" | "t" | "h" | "o" | "c" | "p" | "b" | "m" | "z"} Drum */
/**
 * トラック。volume は 0〜1（既定 1）。ほかは楽器の形で、なければまっすぐ伸びる音になる。
 * attack 立ち上がり・decay 減衰（秒。0 より大きければ sustain の割合まで小さくなる）・release 余韻（秒）・cutoff 明るさ（これより高い音を削る Hz）・
 * vibrato 長い音の音程の揺れ（セント）・detune 2 つの音をずらして重ねる厚み（セント）・pan 左右の位置（−1〜1）・echo 残響へ送る割合（0〜1）
 * @typedef {{ wave: Wave, notes: string, volume?: number, attack?: number, decay?: number, sustain?: number, release?: number, cutoff?: number, vibrato?: number, detune?: number, pan?: number, echo?: number }} TrackSpec
 */
/** @typedef {{ bpm: number, stepsPerBeat?: number, tracks: readonly TrackSpec[] }} Song stepsPerBeat の既定は 4（1 ステップ = 16 分音符） */
/** @typedef {{ step: number, length: number, freq: number, drum?: Drum }} Note freq は Hz（ノイズと太鼓は 0） */
/** @typedef {{ notes: Note[], length: number }} ParsedTrack length は休符を含む全体のステップ数 */

const SEMITONE = Object.freeze({ C: -9, D: -7, E: -5, F: -4, G: -2, A: 0, B: 2 });

/**
 * 音名の周波数（A4 = 440Hz、平均律）。
 * @param {string} name 例 "A4" "C#5" "Bb2"
 * @returns {number}
 */
export function noteFrequency(name) {
  const m = /^([A-G])([#b]?)(-?\d)$/.exec(name);
  if (!m) throw new Error(`noteFrequency: 音名ではありません ${name}`);
  const semi = SEMITONE[/** @type {keyof typeof SEMITONE} */ (m[1])] + (m[2] === "#" ? 1 : m[2] === "b" ? -1 : 0) + (Number(m[3]) - 4) * 12;
  return 440 * 2 ** (semi / 12);
}

/**
 * 1 トラックの音符の並びを解釈する。
 * @param {string} text
 * @returns {ParsedTrack}
 */
export function parseTrack(text) {
  /** @type {Note[]} */
  const notes = [];
  let step = 0;
  for (const token of text.split(/\s+/)) {
    if (token === "" || token === "|") continue;
    const [name, len = "1"] = token.split(":");
    const length = Number(len);
    if (!Number.isInteger(length) || length < 1) throw new Error(`parseTrack: 長さが正しくありません ${token}`);
    if (/^[ksthocpbmz]$/.test(name)) notes.push({ step, length, freq: 0, drum: /** @type {Drum} */ (name) });
    else if (name !== "r") notes.push({ step, length, freq: name === "x" ? 0 : noteFrequency(name) });
    step += length;
  }
  return { notes, length: step };
}

/**
 * 曲 1 周のステップ数（いちばん長いトラック）。短いトラックは曲の中で繰り返す。
 * @param {readonly ParsedTrack[]} tracks
 * @returns {number}
 */
export function songLength(tracks) {
  return tracks.reduce((max, t) => Math.max(max, t.length), 0);
}

/**
 * [from, to) のステップで鳴り始める音符（曲の頭から数えた通しのステップ）。トラックは曲の中で繰り返し、曲は終わりなくループする。
 * @param {ParsedTrack} track
 * @param {number} loop 曲 1 周のステップ数（songLength）
 * @param {number} from
 * @param {number} to
 * @returns {Note[]}
 */
export function notesBetween(track, loop, from, to) {
  /** @type {Note[]} */
  const out = [];
  if (track.length <= 0 || loop <= 0 || to <= from) return out;
  const firstLoop = Math.floor(from / loop);
  for (let base = firstLoop * loop; base < to; base += loop) {
    for (let rep = 0; rep * track.length < loop; rep++) {
      for (const n of track.notes) {
        const step = base + rep * track.length + n.step;
        if (rep * track.length + n.step >= loop) continue; // 曲の終わりからはみ出す繰り返しは鳴らさない
        if (step >= from && step < to) out.push({ ...n, step });
      }
    }
  }
  return out.sort((a, b) => a.step - b.step);
}

/**
 * 1 ステップの秒数。
 * @param {number} bpm
 * @param {number} [stepsPerBeat]
 * @returns {number}
 */
export function stepSeconds(bpm, stepsPerBeat = 4) {
  return 60 / bpm / stepsPerBeat;
}
