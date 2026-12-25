// 曲の組み立て（GD 168 章）: 旋律と和音の進行から、低音・分散和音・対の声・太鼓のトラックを作る。楽器の形（VOICES）もここ。
// 型（bass・arp・counter・kit・hat）は 1 小節 16 ステップで、4 小節ごとに次の型へ移る（足りなければ最後の型を続ける）。音は和音の何番目か: 1 根音・3・5・7、8 は 1 の 1 オクターブ上、10・12 は 3・5 の上。

/** @typedef {import("@kit/sound").Song} Song */
/** @typedef {import("@kit/sound").TrackSpec} TrackSpec */

/** 楽器の形（音量は曲で決める） @type {Readonly<Record<string, Readonly<Omit<TrackSpec, "notes">>>>} */
export const VOICES = Object.freeze({
  reed: Object.freeze({ wave: "square", cutoff: 4800, attack: 0.004, decay: 0.22, sustain: 0.6, release: 0.06, vibrato: 6, echo: 0.16, pan: -0.08 }), // 主旋律。張りのある管
  flute: Object.freeze({ wave: "triangle", cutoff: 7000, attack: 0.008, decay: 0.3, sustain: 0.7, release: 0.1, vibrato: 8, detune: 4, echo: 0.22, pan: -0.08 }), // 澄んだ曲の主旋律
  pipe: Object.freeze({ wave: "square", cutoff: 2200, attack: 0.018, decay: 0.3, sustain: 0.75, release: 0.14, vibrato: 10, echo: 0.3, pan: -0.06 }), // うつろな古い笛
  brass: Object.freeze({ wave: "sawtooth", cutoff: 4200, attack: 0.007, decay: 0.2, sustain: 0.68, release: 0.06, vibrato: 6, detune: 8, echo: 0.12, pan: -0.06 }), // 戦いの主旋律
  bell: Object.freeze({ wave: "sine", attack: 0.004, decay: 0.5, sustain: 0.12, release: 0.5, echo: 0.45, pan: 0.3 }), // 澄んだ分散和音
  harp: Object.freeze({ wave: "triangle", cutoff: 6000, attack: 0.003, decay: 0.2, sustain: 0.15, release: 0.12, echo: 0.18, pan: 0.32 }), // はじく伴奏
  pluck: Object.freeze({ wave: "square", cutoff: 3200, attack: 0.003, decay: 0.11, sustain: 0.22, release: 0.05, echo: 0.1, pan: 0.35 }), // 戦いの刻み
  strings: Object.freeze({ wave: "sawtooth", cutoff: 2000, attack: 0.03, decay: 0.4, sustain: 0.75, release: 0.15, detune: 9, echo: 0.18, pan: -0.35 }), // 広がる対の声
  bass: Object.freeze({ wave: "triangle", attack: 0.004, decay: 0.2, sustain: 0.55, release: 0.04 }),
  drive: Object.freeze({ wave: "sawtooth", cutoff: 1100, attack: 0.003, decay: 0.14, sustain: 0.5, release: 0.03 }), // 唸る低音
  kit: Object.freeze({ wave: "drum" }),
  hat: Object.freeze({ wave: "drum", pan: 0.15 }),
});

const NAMES = Object.freeze(["C", "C#", "D", "D#", "E", "F", "F#", "G", "G#", "A", "A#", "B"]);
const LETTERS = Object.freeze({ C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 });
/** 和音の種類 → 根音から 3・5・7 番目までの半音 @type {Readonly<Record<string, readonly number[]>>} */
const QUALITY = Object.freeze({ "": [4, 7, 12], m: [3, 7, 12], 7: [4, 7, 10], m7: [3, 7, 10] });

/**
 * 和音の音を名前にする。根音は oct オクターブの中に置く。
 * @param {string} chord 例 "Am" "F#7" "Bb"
 * @param {number} degree 1・3・5・7・8・10・12・15
 * @param {number} oct
 * @returns {string}
 */
export function chordNote(chord, degree, oct) {
  const m = /^([A-G])([#b]?)(m7|m|7|)$/.exec(chord);
  if (!m) throw new Error(`chordNote: 和音ではありません ${chord}`);
  const root = LETTERS[/** @type {keyof typeof LETTERS} */ (m[1])] + (m[2] === "#" ? 1 : m[2] === "b" ? -1 : 0);
  const step = (degree - 1) % 7;
  const semi = oct * 12 + root + Math.floor((degree - 1) / 7) * 12 + (step === 0 ? 0 : QUALITY[m[3]][step / 2 - 1]);
  return `${NAMES[semi % 12]}${Math.floor(semi / 12)}`;
}

/**
 * 和音の進行に型を当てて、音符の並びにする。
 * @param {readonly string[]} bars 小節ごとの和音（"Am F" なら半分ずつ）
 * @param {readonly string[]} patterns 4 小節ごとの型（"1:2 5:2 …"、r は休符）
 * @param {number} oct
 * @returns {string}
 */
export function follow(bars, patterns, oct) {
  return bars.map((bar, i) => {
    const chords = bar.split(" ");
    let step = 0;
    return patterns[Math.min(Math.floor(i / 4), patterns.length - 1)].split(" ").map((token) => {
      const [degree, length = "1"] = token.split(":");
      const note = (/** @type {number} */ at, /** @type {number} */ n) => `${degree === "r" ? "r" : chordNote(chords[Math.floor((at * chords.length) / 16)], Number(degree), oct)}:${n}`;
      const [from, to] = [step, step + Number(length)];
      step = to;
      return chords.length === 2 && from < 8 && to > 8 ? `${note(from, 8 - from)} ${note(8, to - 8)}` : note(from, to - from); // 和音の変わり目をまたぐ音は、新しい和音で弾き直す
    }).join(" ");
  }).join(" | ");
}

/** 小節ごとの和音に、小節の長さを決めない型を当てる（拍子の違う曲用）。型は "1:4 5:8" の形（r は休符）。和音ごとに patterns の同じ番目を使う @param {readonly string[]} chords @param {readonly string[]} patterns @param {number} oct */
export const lay = (chords, patterns, oct) => chords.map((chord, i) => patterns[i].split(" ").map((token) => {
  const [degree, length = "1"] = token.split(":");
  return `${degree === "r" ? "r" : chordNote(chord, Number(degree), oct)}:${length}`;
}).join(" ")).join(" | ");
/** 型を n 小節ずつ並べる @param {...[number, string]} runs */
export const runs = (...runs) => runs.flatMap(([n, pattern]) => Array.from({ length: n }, () => pattern));

/** 太鼓の型を 16 ステップになるまで繰り返す @param {string} pattern */
const fillBar = (pattern) => {
  const length = pattern.split(" ").reduce((sum, token) => sum + Number(token.split(":")[1] ?? 1), 0);
  return Array.from({ length: 16 / length }, () => pattern).join(" ");
};

/** 太鼓の型を小節の数だけ並べる（4 小節ごとに次の型。fill は 8 小節ごとの最後に入れる） @param {number} count @param {readonly string[]} patterns @param {string} [fill] */
const beats = (count, patterns, fill) => Array.from({ length: count }, (_, i) => fillBar(fill && i % 8 === 7 ? fill : patterns[Math.min(Math.floor(i / 4), patterns.length - 1)])).join(" | ");

/**
 * 伴奏の 1 声: 楽器・音量・型・オクターブ。
 * @typedef {{ voice: keyof typeof VOICES, volume: number, oct: number, patterns: readonly string[] }} Part
 */

/**
 * 旋律と和音の進行から曲を組み立てる。
 * @param {{ bpm: number, chords: string, lead: { voice: string, volume: number, notes: string }, parts: readonly Part[], kit?: { volume: number, patterns: readonly string[], fill?: string }, hat?: { volume: number, patterns: readonly string[] } }} plan chords は " | " 区切り
 * @returns {Song}
 */
export function compose({ bpm, chords, lead, parts, kit, hat }) {
  const bars = chords.split("|").map((c) => c.trim());
  /** @type {TrackSpec[]} */
  const tracks = [{ ...VOICES[lead.voice], volume: lead.volume, notes: lead.notes }];
  for (const p of parts) tracks.push({ ...VOICES[p.voice], volume: p.volume, notes: follow(bars, p.patterns, p.oct) });
  if (kit) tracks.push({ ...VOICES.kit, volume: kit.volume, notes: beats(bars.length, kit.patterns, kit.fill) });
  if (hat) tracks.push({ ...VOICES.hat, volume: hat.volume, notes: beats(bars.length, hat.patterns) });
  return { bpm, tracks };
}

/**
 * 書き下ろしのトラックに、前から順に楽器の形を当てる（音量と音符はそのまま。波形は楽器のもの）。
 * @param {Song} song
 * @param {readonly (keyof typeof VOICES)[]} voices
 * @returns {Song}
 */
export function dress(song, voices) {
  return { ...song, tracks: song.tracks.map((t, i) => ({ ...t, ...VOICES[voices[i]] })) };
}
