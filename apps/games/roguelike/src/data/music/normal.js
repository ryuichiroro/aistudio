import { MORE_NORMAL_SONGS } from "./normal2.js";

// 通常の BGM（足した 5 曲は normal2.js）。この 9 曲（オリジナル。P19 で 2 曲を足し、景色ごとに 1 曲を割り当てた。何階も出る 3 景色に 2 曲目を足し、階ごとに交互に流す）。1 ステップ = 16 分音符、1 小節 = 16 ステップ。短いトラック（ドラムなど）は曲の中で繰り返す。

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

/** 水晶のきらめき（ロ短調、澄んだ分散和音） @type {Song} */
const crystal = {
  bpm: 100,
  tracks: [
    { wave: "triangle", volume: 0.6, notes: "B4 D5 F#5 B5 A5 F#5 D5 F#5 | G4 B4 D5 G5 F#5 D5 B4 D5 | E4 G4 B4 E5 D5 B4 G4 B4 | F#4 A#4 C#5 F#5 E5 C#5 A#4 C#5" },
    { wave: "sine", volume: 0.5, notes: "F#6:8 r:8 D6:8 r:8 | E6:8 r:8 C#6:12 r:4" },
    { wave: "square", volume: 0.25, notes: "B2:8 G2:8 E2:8 F#2:8" },
  ],
};

/** 灼ける裂け目（ハ短調、速く激しい） @type {Song} */
const ember = {
  bpm: 150,
  tracks: [
    { wave: "square", volume: 0.45, notes: "C5:2 Eb5 C5 G5:2 F5 Eb5 D5:2 Eb5 F5 G5:4 | Ab5:2 G5 F5 Eb5:2 D5 C5 B4:2 C5 D5 G4:4 | C5:2 Eb5 C5 G5:2 Ab5 G5 F5:2 Eb5 D5 C5:4 | Eb5 D5 C5 B4 C5 D5 Eb5 F5 G5:4 G4:4" },
    { wave: "sawtooth", volume: 0.35, notes: "C2 C2 C3 C2 C2 C3 C2 C3 | Ab1 Ab1 Ab2 Ab1 Ab1 Ab2 Ab1 Ab2 | F1 F1 F2 F1 F1 F2 F1 F2 | G1 G1 G2 G1 G1 G2 B1 D2" },
    { wave: "noise", volume: 0.3, notes: "x r x r x x x r" },
  ],
};

/** 木漏れ日の小径（ト長調、明るく歩く。苔むす洞の 2 曲目） @type {Song} */
const grove = {
  bpm: 100,
  tracks: [
    { wave: "square", volume: 0.45, notes: "G4:2 B4:2 D5:4 E5:2 D5:2 B4:4 | C5:2 E5:2 G5:4 F#5:2 E5:2 D5:4 | B4:2 D5:2 G5:4 A5:2 G5:2 E5:4 | D5:4 F#5:4 G5:8" },
    { wave: "triangle", volume: 0.8, notes: "G2:4 D3:4 G2:4 D3:4 | C3:4 G3:4 C3:4 G3:4 | E2:4 B2:4 E2:4 B2:4 | D3:4 A2:4 G2:8" },
    { wave: "noise", volume: 0.2, notes: "x r r r r r x r" },
  ],
};

/** 満ち引きの間（ホ短調、波のようにゆっくり。沈みの遺跡の 2 曲目） @type {Song} */
const tide = {
  bpm: 84,
  tracks: [
    { wave: "square", volume: 0.4, notes: "E5:4 G5:2 F#5:2 E5:4 B4:4 | C5:4 D5:2 E5:2 D5:4 r:4 | E5:4 G5:2 A5:2 B5:4 A5:2 G5:2 | F#5:4 D#5:4 E5:8" },
    { wave: "triangle", volume: 0.8, notes: "E3:8 C3:8 | A2:8 B2:8 | E3:8 G2:8 | B2:8 E3:8" },
    { wave: "sine", volume: 0.3, notes: "E4 B4 G4 B4" },
  ],
};

/** きらめく鉱脈（ロ短調、細かな分散和音。水晶の坑道の 2 曲目） @type {Song} */
const glimmer = {
  bpm: 120,
  tracks: [
    { wave: "square", volume: 0.45, notes: "B4 D5 F#5 B5 A5 F#5 D5 F#5 G5:2 F#5:2 E5:2 D5:2 | A4 C#5 E5 A5 G5 E5 C#5 E5 F#5:4 r:4 | G4 B4 D5 G5 F#5 D5 B4 D5 E5:2 D5:2 C#5:2 B4:2 | F#4:2 A#4:2 C#5:2 E5:2 F#5:8" },
    { wave: "triangle", volume: 0.8, notes: "B2:4 F#3:4 B2:4 F#3:4 | A2:4 E3:4 A2:4 E3:4 | G2:4 D3:4 G2:4 D3:4 | F#2:4 C#3:4 F#2:8" },
    { wave: "noise", volume: 0.2, notes: "x r x r" },
  ],
};

/** 通常の階の曲（名前 → 曲）。どの景色でどれを流すかは景色の song と songs（data/themes） @type {Readonly<Record<string, Song>>} */
export const NORMAL_SONGS = Object.freeze({ corridor, spring, draft, ruins, crystal, ember, grove, tide, glimmer, ...MORE_NORMAL_SONGS });
