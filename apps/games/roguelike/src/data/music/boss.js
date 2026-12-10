// ボス部屋の BGM 2 曲（オリジナル）。1 ステップ = 16 分音符、1 小節 = 16 ステップ。

/** @typedef {import("@kit/sound").Song} Song */

/** 鉄の主（ハ短調、速い） @type {Song} */
const ironLord = {
  bpm: 150,
  tracks: [
    { wave: "square", volume: 0.5, notes: "C5 C5 r C5 Eb5:2 C5:2 G5:2 F5 Eb5 D5:2 C5:2 | C5 C5 r C5 Eb5:2 F5:2 G5:2 Ab5 G5 F5:2 G5:2 | Ab5:2 G5:2 F5:2 Eb5:2 D5:2 Eb5:2 F5:4 | G5:2 F5:2 Eb5:2 D5:2 B4:4 C5:4" },
    { wave: "triangle", volume: 0.9, notes: "C2 C3 C2 C3 C2 C3 C2 C3 Ab1 Ab2 Ab1 Ab2 Bb1 Bb2 Bb1 Bb2" },
    { wave: "noise", volume: 0.35, notes: "x r x r x x x r" },
  ],
};

/** 最下層の鼓動（ニ調のフリギア、重い） @type {Song} */
const deepPulse = {
  bpm: 140,
  tracks: [
    { wave: "square", volume: 0.5, notes: "D5:2 Eb5:2 D5:2 A4:2 D5:2 F5:2 E5:2 Eb5:2 | D5:2 Eb5:2 D5:2 A4:2 G5:4 F5:4 | Bb5:2 A5:2 G5:2 F5:2 Eb5:2 D5:2 C5:2 Eb5:2 | D5:8 A4:4 D5:4" },
    { wave: "triangle", volume: 0.9, notes: "D2:2 D3:2 D2:2 D3:2 Eb2:2 Eb3:2 D2:2 D3:2" },
    { wave: "noise", volume: 0.35, notes: "x x r x x r x r" },
  ],
};

/** ボス部屋の曲 @type {readonly Song[]} */
export const BOSS_SONGS = Object.freeze([ironLord, deepPulse]);
