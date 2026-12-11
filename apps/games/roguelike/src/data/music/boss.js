// 大ボスの BGM（オリジナル。GD 25 章: ボスごとに専用、マユノヌシは羽化で曲が変わる）。1 ステップ = 16 分音符、1 小節 = 16 ステップ。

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

/** 吹きすさぶ羽（ホ短調、跳ねる 6 連の風） @type {Song} */
const galeSong = {
  bpm: 156,
  tracks: [
    { wave: "square", volume: 0.5, notes: "E5 G5 B5 E6:2 D6 B5:2 A5 G5 F#5:2 E5:2 r:2 | E5 G5 B5 E6:2 F#6 G6:2 F#6 E6 D6:2 B5:2 r:2 | C6:2 B5 A5 G5:2 A5 B5 E5:4 r:4 | C6:2 D6 E6 F#6:2 E6 D6 B5:4 E6:4" },
    { wave: "triangle", volume: 0.9, notes: "E2 E3 E2 E3 E2 E3 E2 E3 C2 C3 C2 C3 D2 D3 B1 B2" },
    { wave: "noise", volume: 0.35, notes: "x r x x r x x r" },
  ],
};

/** 羽ばたく主（ト短調、速く明るい刻み） @type {Song} */
const wingSong = {
  bpm: 168,
  tracks: [
    { wave: "square", volume: 0.5, notes: "G5 Bb5 D6 G6 F6 D6 Bb5 D6 Eb6:2 D6:2 C6:2 Bb5:2 | A5 C6 Eb6 A6 G6 Eb6 C6 Eb6 F6:2 Eb6:2 D6:4 | G6:2 F6 Eb6 D6:2 C6 Bb5 A5:2 Bb5 C6 D6:4 | Eb6:2 D6 C6 Bb5:2 A5 G5 F#5:4 G5:4" },
    { wave: "triangle", volume: 0.9, notes: "G2 G3 G2 G3 Eb2 Eb3 F2 F3 D2 D3 D2 D3 G2 D3 G3 D3" },
    { wave: "noise", volume: 0.35, notes: "x x x r x x x x" },
  ],
};

/** 煤の舞（イ短調、遅く引きずる） @type {Song} */
const sootDance = {
  bpm: 112,
  tracks: [
    { wave: "square", volume: 0.5, notes: "A4:2 r A4 C5 B4:2 G#4:2 A4:4 r:3 | E5:2 r E5 F5 E5:2 D5:2 C5:4 B4:3 | A4:2 r A4 C5 D5:2 F5:2 E5:4 r D5:2 | C5:2 B4:2 A4:2 G#4:2 A4:8" },
    { wave: "triangle", volume: 0.9, notes: "A1:2 A2:2 A1:2 A2:2 F1:2 F2:2 E1:2 E2:2" },
    { wave: "noise", volume: 0.35, notes: "x:2 r:2 r x r:2 x:2 r:4 x r" },
  ],
};

/** 大物の影（イ短調、速く鳴りやまない警報。ぬしがいる階で流す。GD 32 章） @type {Song} */
const nushiAlarm = {
  bpm: 176,
  tracks: [
    { wave: "square", volume: 0.5, notes: "A5 r A5 r Bb5 r A5 r A5 r A5 r C6 B5 Bb5 A5 | A5 r A5 r Bb5 r A5 r E6:2 D#6:2 D6:2 C#6:2 | F5 A5 C6 F6 E6 C6 A5 E5 F5 A5 C6 F6 G6:4 | E6 D6 C6 B5 Bb5 A5 G#5 G5 F5:2 E5:2 G#5:2 B5:2" },
    { wave: "triangle", volume: 0.9, notes: "A1 A2 A1 A2 A1 A2 A1 A2 A1 A2 A1 A2 Bb1 Bb2 Bb1 Bb2" },
    { wave: "noise", volume: 0.35, notes: "x x r x x x r x" },
  ],
};

/** 大ボスの曲（data/bosses.js の song から引く）と、ぬしの緊急曲（data/nushi.js の NUSHI_SONG） @type {Readonly<Record<string, Song>>} */
export const BOSS_SONGS = Object.freeze({ ironLord, deepPulse, galeSong, wingSong, sootDance, nushiAlarm });
