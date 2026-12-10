// 通常の BGM 4 曲（オリジナル）。1 ステップ = 16 分音符、1 小節 = 16 ステップ。短いトラック（ドラムなど）は曲の中で繰り返す。

/** @typedef {import("@kit/sound").Song} Song */

/** 石の回廊（イ短調、歩く速さ） @type {Song} */
const corridor = {
  bpm: 110,
  tracks: [
    { wave: "square", volume: 0.5, notes: "A4:2 C5:2 E5:4 D5:2 C5:2 B4:4 | C5:2 E5:2 A5:4 G5:2 E5:2 F5:4 | E5:2 D5:2 C5:4 B4:2 A4:2 G#4:4 | A4:4 E4:4 A4:8" },
    { wave: "triangle", volume: 0.8, notes: "A2:4 E3:4 A2:4 E3:4 | F2:4 C3:4 F2:4 C3:4 | G2:4 D3:4 E2:4 B2:4 | A2:4 E3:4 A2:8" },
    { wave: "noise", volume: 0.25, notes: "x r r r x r x r" },
  ],
};

/** 地下の泉（ニ調のドリア、ゆったり） @type {Song} */
const spring = {
  bpm: 92,
  tracks: [
    { wave: "square", volume: 0.45, notes: "D5:3 E5 F5:4 A5:4 G5:4 | F5:2 E5:2 D5:4 C5:4 r:4 | D5:3 E5 F5:4 G5:2 A5:2 C6:4 | B5:2 A5:2 G5:4 A5:8" },
    { wave: "triangle", volume: 0.8, notes: "D3:8 C3:8 | G2:8 C3:8 | D3:8 G2:8 | A2:8 D3:8" },
    { wave: "noise", volume: 0.2, notes: "x:4 r:2 x:2" },
  ],
};

/** 風の抜け道（ホ短調、軽快） @type {Song} */
const draft = {
  bpm: 132,
  tracks: [
    { wave: "square", volume: 0.45, notes: "E5 r E5 G5 r B5:2 A5 G5:2 F#5 E5:3 D5:2 | E5 r E5 G5 r B5:2 D6 C6:2 B5 A5:3 B5:2 | C6:2 B5:2 A5:2 G5:2 F#5:2 G5:2 A5:4 | B5:2 G5:2 E5:4 E5:8" },
    { wave: "triangle", volume: 0.8, notes: "E2:2 E3:2 E2:2 E3:2 C2:2 C3:2 D2:2 D3:2 | E2:2 E3:2 E2:2 E3:2 C2:2 C3:2 D2:2 D3:2 | A2:2 A3:2 A2:2 A3:2 C3:2 C4:2 D3:2 D4:2 | B2:2 B3:2 B2:2 B3:2 E2:2 E3:2 E2:4" },
    { wave: "noise", volume: 0.25, notes: "x r x x r r x r" },
  ],
};

/** 眠る遺跡（ト短調、静か） @type {Song} */
const ruins = {
  bpm: 80,
  tracks: [
    { wave: "triangle", volume: 0.7, notes: "G4:4 Bb4:4 D5:6 C5:2 | Bb4:4 A4:4 G4:8 | Eb5:4 D5:4 C5:4 Bb4:4 | A4:4 F#4:4 G4:8" },
    { wave: "square", volume: 0.25, notes: "G2:8 D2:8 | Eb2:8 D2:8" },
    { wave: "noise", volume: 0.15, notes: "x:8 r:4 x:4" },
  ],
};

/** 通常の階の曲 @type {readonly Song[]} */
export const NORMAL_SONGS = Object.freeze([corridor, spring, draft, ruins]);
