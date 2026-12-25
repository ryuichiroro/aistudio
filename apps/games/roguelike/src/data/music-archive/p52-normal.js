// P52（2026-12-18）で直す前の、景色の曲（コミット 9f4288a の 1 つ前）。音符・音量・楽器の形は当時のまま直に書く。今の型や楽器（music/）を参照しない。直さない。

/** @typedef {import("./index.js").OldSong} OldSong */

const LONGER = "1 周が 4 小節と短く、音も鳴りっぱなしだったので、16 小節に伸ばして楽器の音を作り直した（P52）";
const VOICED = "音符はそのままで、鳴りっぱなしだった音色と太鼓を新しくした（P52）";

/** 昔の版（id → 版） @type {Readonly<Record<string, OldSong>>} */
export const P52_NORMAL = Object.freeze({
  corridorOld1: {
    of: "corridor", old: 1, made: "2026-12-11", why: LONGER,
    roles: ["主旋律", "低音", "太鼓"],
    song: {
      bpm: 110, tracks: [
        { wave: "square", volume: 0.5, notes: "A4:2 C5:2 E5:4 D5:2 C5:2 B4:4 | C5:2 E5:2 A5:4 G5:2 E5:2 F5:4 | E5:2 D5:2 C5:4 B4:2 A4:2 G#4:4 | A4:4 E4:4 A4:8" },
        { wave: "triangle", volume: 0.8, notes: "A2:4 E3:4 A2:4 E3:4 | F2:4 C3:4 F2:4 C3:4 | G2:4 D3:4 E2:4 B2:4 | A2:4 E3:4 A2:8" },
        { wave: "noise", volume: 0.25, notes: "x r r r x r x r" },
      ],
    },
  },
  springOld1: {
    of: "spring", old: 1, made: "2026-12-11", why: LONGER,
    roles: ["主旋律", "低音", "太鼓"],
    song: {
      bpm: 92, tracks: [
        { wave: "square", volume: 0.45, notes: "D5:3 E5 F5:4 A5:4 G5:4 | F5:2 E5:2 D5:4 C5:4 r:4 | D5:3 E5 F5:4 G5:2 A5:2 C6:4 | B5:2 A5:2 G5:4 A5:8" },
        { wave: "triangle", volume: 0.8, notes: "D3:8 C3:8 | G2:8 C3:8 | D3:8 G2:8 | A2:8 D3:8" },
        { wave: "noise", volume: 0.2, notes: "x:4 r:2 x:2" },
      ],
    },
  },
  draftOld1: {
    of: "draft", old: 1, made: "2026-12-11", why: LONGER,
    roles: ["主旋律", "低音", "太鼓"],
    song: {
      bpm: 132, tracks: [
        { wave: "square", volume: 0.45, notes: "E5 r E5 G5 r B5:2 A5 G5:2 F#5 E5:3 D5:2 | E5 r E5 G5 r B5:2 D6 C6:2 B5 A5:3 B5:2 | C6:2 B5:2 A5:2 G5:2 F#5:2 G5:2 A5:4 | B5:2 G5:2 E5:4 E5:8" },
        { wave: "triangle", volume: 0.8, notes: "E2:2 E3:2 E2:2 E3:2 C2:2 C3:2 D2:2 D3:2 | E2:2 E3:2 E2:2 E3:2 C2:2 C3:2 D2:2 D3:2 | A2:2 A3:2 A2:2 A3:2 C3:2 C4:2 D3:2 D4:2 | B2:2 B3:2 B2:2 B3:2 E2:2 E3:2 E2:4" },
        { wave: "noise", volume: 0.25, notes: "x r x x r r x r" },
      ],
    },
  },
  ruinsOld1: {
    of: "ruins", old: 1, made: "2026-12-11", why: LONGER,
    roles: ["主旋律", "低音", "太鼓"],
    song: {
      bpm: 80, tracks: [
        { wave: "triangle", volume: 0.7, notes: "G4:4 Bb4:4 D5:6 C5:2 | Bb4:4 A4:4 G4:8 | Eb5:4 D5:4 C5:4 Bb4:4 | A4:4 F#4:4 G4:8" },
        { wave: "square", volume: 0.25, notes: "G2:8 D2:8 | Eb2:8 D2:8" },
        { wave: "noise", volume: 0.15, notes: "x:8 r:4 x:4" },
      ],
    },
  },
  crystalOld1: {
    of: "crystal", old: 1, made: "2026-12-11", why: LONGER,
    roles: ["主旋律", "対旋律・持続音", "低音"],
    song: {
      bpm: 100, tracks: [
        { wave: "triangle", volume: 0.6, notes: "B4 D5 F#5 B5 A5 F#5 D5 F#5 | G4 B4 D5 G5 F#5 D5 B4 D5 | E4 G4 B4 E5 D5 B4 G4 B4 | F#4 A#4 C#5 F#5 E5 C#5 A#4 C#5" },
        { wave: "sine", volume: 0.5, notes: "F#6:8 r:8 D6:8 r:8 | E6:8 r:8 C#6:12 r:4" },
        { wave: "square", volume: 0.25, notes: "B2:8 G2:8 E2:8 F#2:8" },
      ],
    },
  },
  emberOld1: {
    of: "ember", old: 1, made: "2026-12-11", why: LONGER,
    roles: ["主旋律", "低音", "太鼓"],
    song: {
      bpm: 150, tracks: [
        { wave: "square", volume: 0.45, notes: "C5:2 Eb5 C5 G5:2 F5 Eb5 D5:2 Eb5 F5 G5:4 | Ab5:2 G5 F5 Eb5:2 D5 C5 B4:2 C5 D5 G4:4 | C5:2 Eb5 C5 G5:2 Ab5 G5 F5:2 Eb5 D5 C5:4 | Eb5 D5 C5 B4 C5 D5 Eb5 F5 G5:4 G4:4" },
        { wave: "sawtooth", volume: 0.35, notes: "C2 C2 C3 C2 C2 C3 C2 C3 | Ab1 Ab1 Ab2 Ab1 Ab1 Ab2 Ab1 Ab2 | F1 F1 F2 F1 F1 F2 F1 F2 | G1 G1 G2 G1 G1 G2 B1 D2" },
        { wave: "noise", volume: 0.3, notes: "x r x r x x x r" },
      ],
    },
  },
  groveOld1: {
    of: "grove", old: 1, made: "2026-12-12", why: LONGER,
    roles: ["主旋律", "低音", "太鼓"],
    song: {
      bpm: 100, tracks: [
        { wave: "square", volume: 0.45, notes: "G4:2 B4:2 D5:4 E5:2 D5:2 B4:4 | C5:2 E5:2 G5:4 F#5:2 E5:2 D5:4 | B4:2 D5:2 G5:4 A5:2 G5:2 E5:4 | D5:4 F#5:4 G5:8" },
        { wave: "triangle", volume: 0.8, notes: "G2:4 D3:4 G2:4 D3:4 | C3:4 G3:4 C3:4 G3:4 | E2:4 B2:4 E2:4 B2:4 | D3:4 A2:4 G2:8" },
        { wave: "noise", volume: 0.2, notes: "x r r r r r x r" },
      ],
    },
  },
  tideOld1: {
    of: "tide", old: 1, made: "2026-12-12", why: LONGER,
    roles: ["主旋律", "低音", "分散和音・伴奏"],
    song: {
      bpm: 84, tracks: [
        { wave: "square", volume: 0.4, notes: "E5:4 G5:2 F#5:2 E5:4 B4:4 | C5:4 D5:2 E5:2 D5:4 r:4 | E5:4 G5:2 A5:2 B5:4 A5:2 G5:2 | F#5:4 D#5:4 E5:8" },
        { wave: "triangle", volume: 0.8, notes: "E3:8 C3:8 | A2:8 B2:8 | E3:8 G2:8 | B2:8 E3:8" },
        { wave: "sine", volume: 0.3, notes: "E4 B4 G4 B4" },
      ],
    },
  },
  glimmerOld1: {
    of: "glimmer", old: 1, made: "2026-12-12", why: LONGER,
    roles: ["主旋律", "低音", "太鼓"],
    song: {
      bpm: 120, tracks: [
        { wave: "square", volume: 0.45, notes: "B4 D5 F#5 B5 A5 F#5 D5 F#5 G5:2 F#5:2 E5:2 D5:2 | A4 C#5 E5 A5 G5 E5 C#5 E5 F#5:4 r:4 | G4 B4 D5 G5 F#5 D5 B4 D5 E5:2 D5:2 C#5:2 B4:2 | F#4:2 A#4:2 C#5:2 E5:2 F#5:8" },
        { wave: "triangle", volume: 0.8, notes: "B2:4 F#3:4 B2:4 F#3:4 | A2:4 E3:4 A2:4 E3:4 | G2:4 D3:4 G2:4 D3:4 | F#2:4 C#3:4 F#2:8" },
        { wave: "noise", volume: 0.2, notes: "x r x r" },
      ],
    },
  },
  rootbeatOld1: {
    of: "rootbeat", old: 1, made: "2026-12-13", why: VOICED,
    roles: ["主旋律", "分散和音・伴奏", "低音", "太鼓"],
    song: {
      bpm: 88, tracks: [
        { wave: "square", volume: 0.36, notes: "A4:4 C5:2 B4:2 A4:2 E5:6 | D5:4 B4:2 C5:2 B4:8 | A4:4 C5:2 F5:2 E5:2 D5:2 C5:4 | B4:4 G#4:4 E4:4 r:4 | C5:4 E5:2 D5:2 C5:2 A5:6 | F5:4 A5:2 G5:2 F5:2 E5:2 D5:4 | D5:2 F5:2 G#5:2 F5:2 D5:4 B4:4 | C5:2 B4:2 A4:2 G#4:2 B4:4 r:4 | G5:4 E5:2 F5:2 G5:4 C6:4 | B5:4 G5:2 A5:2 G5:2 D5:6 | F5:2 E5:2 D5:2 C5:2 A4:2 D5:2 F5:4 | E5:6 D5:2 B4:4 G#4:4" },
        { wave: "square", volume: 0.2, notes: "r:4 A3:4 C4:4 E4:4 | r:4 G3:4 B3:4 E4:4 | r:4 F3:4 A3:4 C4:4 | r:4 E3:4 G#3:4 B3:4 | r:4 A3:4 C4:4 E4:4 | r:4 D4:4 F4:4 A4:4 | r:4 B3:4 D4:4 F4:4 | r:4 E3:4 G#3:4 B3:4 | r:4 C4:4 E4:4 G4:4 | r:4 G3:4 B3:4 D4:4 | r:4 D4:4 F4:4 A4:4 | r:4 E3:4 G#3:4 D4:4" },
        { wave: "triangle", volume: 0.8, notes: "A2:4 C3:4 B2:4 A2:4 | G2:4 B2:4 A2:4 G2:4 | F2:4 A2:4 G2:4 F2:4 | E2:4 G#2:4 B2:4 E2:4 | A2:4 C3:4 E3:4 A2:4 | D3:4 F3:4 A2:4 D3:4 | B2:4 D3:4 C3:4 B2:4 | E2:4 B2:4 G#2:4 E2:4 | C3:4 E3:4 D3:4 C3:4 | G2:4 B2:4 A2:4 G2:4 | F2:4 A2:4 D3:4 F2:4 | E2:4 G#2:4 B2:4 E2:4" },
        { wave: "noise", volume: 0.12, notes: "x:4 r:4 x:2 x:2 r:4" },
      ],
    },
  },
  lanternOld1: {
    of: "lantern", old: 1, made: "2026-12-13", why: VOICED,
    roles: ["主旋律", "分散和音・伴奏", "低音", "太鼓"],
    song: {
      bpm: 112, tracks: [
        { wave: "square", volume: 0.36, notes: "C5:2 F5:2 A5:2 G5 F5 G5:2 E5:2 C5:4 | D5:2 F5:2 A5:2 F5 D5 G5:4 D5:4 | Bb5:2 A5:2 G5:2 F5:2 A5:2 F5:2 C5:4 | E5:2 G5:2 C6:2 Bb5 A5 G5:4 r:4 | C5:2 F5:2 A5:2 G5 F5 C6:2 G5:2 E5:4 | D5:2 F5:2 A5:2 D6:2 C#6:4 A5:4 | Bb5:2 D6:2 C6:2 Bb5:2 A5:2 G5:2 E5:4 | F5:4 A5:2 C6:2 F5:4 r:4 | F5 r F5 r A5:4 D5 r D5 r F5:4 | G5 r G5 r Bb5:4 D5 r D5 r G5:4 | E5:2 F5:2 G5:2 Bb5:2 A5:2 G5:2 F5:2 E5:2 | G5:4 E5:4 C5:4 r:4" },
        { wave: "square", volume: 0.17, notes: "A3:2 F4:2 C4:2 F4:2 G3:2 E4:2 C4:2 E4:2 | A3:2 F4:2 D4:2 F4:2 G3:2 D4:2 Bb3:2 D4:2 | F3:2 D4:2 Bb3:2 D4:2 A3:2 F4:2 C4:2 F4:2 | G3:2 E4:2 C4:2 E4:2 G3:2 E4:2 C4:2 E4:2 | A3:2 F4:2 C4:2 F4:2 G3:2 E4:2 C4:2 E4:2 | A3:2 F4:2 D4:2 F4:2 A3:2 E4:2 C#4:2 E4:2 | F3:2 D4:2 Bb3:2 D4:2 G3:2 E4:2 C4:2 E4:2 | A3:2 F4:2 C4:2 F4:2 A3:2 F4:2 C4:2 F4:2 | A3:2 F4:2 D4:2 F4:2 A3:2 F4:2 D4:2 F4:2 | G3:2 D4:2 Bb3:2 D4:2 G3:2 D4:2 Bb3:2 D4:2 | G3:2 E4:2 C4:2 E4:2 G3:2 E4:2 C4:2 E4:2 | G3:2 E4:2 C4:2 E4:2 G3:2 E4:2 C4:2 E4:2" },
        { wave: "triangle", volume: 0.8, notes: "F2:2 r:2 F2:2 r:2 C2:2 r:2 C2:2 r:2 | D2:2 r:2 D2:2 r:2 G2:2 r:2 G2:2 r:2 | Bb1:2 r:2 Bb1:2 r:2 F2:2 r:2 F2:2 r:2 | C2:2 r:2 C2:2 r:2 C2:2 r:2 C2:2 r:2 | F2:2 r:2 F2:2 r:2 C2:2 r:2 C2:2 r:2 | D2:2 r:2 D2:2 r:2 A1:2 r:2 A1:2 r:2 | Bb1:2 r:2 Bb1:2 r:2 C2:2 r:2 C2:2 r:2 | F2:2 r:2 F2:2 r:2 F2:2 r:2 F2:2 r:2 | D2:2 r:2 D2:2 r:2 D2:2 r:2 D2:2 r:2 | G2:2 r:2 G2:2 r:2 G2:2 r:2 G2:2 r:2 | C2:2 r:2 C2:2 r:2 C2:2 r:2 C2:2 r:2 | C2:2 r:2 C2:2 r:2 C2:2 r:2 C2:2 r:2" },
        { wave: "noise", volume: 0.13, notes: "r:4 x:2 r:2" },
      ],
    },
  },
  mirageOld1: {
    of: "mirage", old: 1, made: "2026-12-13", why: VOICED,
    roles: ["主旋律", "分散和音・伴奏", "低音", "太鼓"],
    song: {
      bpm: 112, tracks: [
        { wave: "square", volume: 0.36, notes: "A5:6 Bb5:2 A5:4 F#5:4 | G5:2 F#5:2 Eb5:2 F#5:2 D5:8 | G5:6 F#5:2 G5:2 Bb5:2 A5:2 G5:2 | F#5:4 G5:2 F#5:2 D5:8 | A5:6 Bb5:2 C6:4 A5:4 | D6:4 C6:2 Bb5:2 A5:8 | G5:4 Eb5:2 F#5:2 G5:4 Eb5:4 | D5:12 r:4 | Bb5:6 A5:2 G5:4 D5:4 | C6:6 Bb5:2 A5:4 F5:4 | Bb5:4 G5:2 A5:2 Bb5:2 A5:2 G5:4 | A5:6 F#5:2 Eb5:2 D5:6" },
        { wave: "triangle", volume: 0.35, notes: "D4 A4 D4 Bb4 A4 D4 F#4 A4 D4 A4 D4 Bb4 A4 D4 F#4 A4 | D4 A4 D4 Bb4 A4 D4 F#4 A4 D4 A4 D4 Bb4 A4 D4 F#4 A4 | Eb4 Bb4 Eb4 C5 Bb4 Eb4 G4 Bb4 Eb4 Bb4 Eb4 C5 Bb4 Eb4 G4 Bb4 | D4 A4 D4 Bb4 A4 D4 F#4 A4 D4 A4 D4 Bb4 A4 D4 F#4 A4 | D4 A4 D4 Bb4 A4 D4 F#4 A4 D4 A4 D4 Bb4 A4 D4 F#4 A4 | D4 A4 D4 Bb4 A4 D4 F#4 A4 D4 A4 D4 Bb4 A4 D4 F#4 A4 | C4 G4 C4 A4 G4 C4 Eb4 G4 C4 G4 C4 A4 G4 C4 Eb4 G4 | D4 A4 D4 Bb4 A4 D4 F#4 A4 D4 A4 D4 Bb4 A4 D4 F#4 A4 | G3 D4 G3 Eb4 D4 G3 Bb3 D4 G3 D4 G3 Eb4 D4 G3 Bb3 D4 | F3 C4 F3 D4 C4 F3 A3 C4 F3 C4 F3 D4 C4 F3 A3 C4 | Eb4 Bb4 Eb4 C5 Bb4 Eb4 G4 Bb4 Eb4 Bb4 Eb4 C5 Bb4 Eb4 G4 Bb4 | D4 A4 D4 Bb4 A4 D4 F#4 A4 D4 A4 D4 Bb4 A4 D4 F#4 A4" },
        { wave: "triangle", volume: 0.75, notes: "D2:3 D2:3 D2:2 D2:3 D2:3 D2:2 | D2:3 D2:3 D2:2 D2:3 D2:3 D2:2 | Eb2:3 Eb2:3 Eb2:2 Eb2:3 Eb2:3 Eb2:2 | D2:3 D2:3 D2:2 D2:3 D2:3 D2:2 | D2:3 D2:3 D2:2 D2:3 D2:3 D2:2 | D2:3 D2:3 D2:2 D2:3 D2:3 D2:2 | C2:3 C2:3 C2:2 C2:3 C2:3 C2:2 | D2:3 D2:3 D2:2 D2:3 D2:3 D2:2 | G2:3 G2:3 G2:2 G2:3 G2:3 G2:2 | F2:3 F2:3 F2:2 F2:3 F2:3 F2:2 | Eb2:3 Eb2:3 Eb2:2 Eb2:3 Eb2:3 Eb2:2 | D2:3 D2:3 D2:2 D2:3 D2:3 D2:2" },
        { wave: "noise", volume: 0.2, notes: "x r r x r x x r" },
      ],
    },
  },
  marrowOld1: {
    of: "marrow", old: 1, made: "2026-12-13", why: VOICED,
    roles: ["主旋律", "刻み・伴奏", "低音", "太鼓", "太鼓"],
    song: {
      bpm: 126, tracks: [
        { wave: "sawtooth", volume: 0.3, notes: "D4:3 A4:3 G4:2 A4:8 | D4:3 A4:3 C5:2 Bb4:4 A4:4 | F4:3 Bb4:3 D5:2 C5:4 Bb4:4 | G4:3 C5:3 E5:2 C5:8 | D5:3 A4:3 D5:2 C5:2 F5:6 | F5:3 D5:3 C5:2 A4:8 | Bb4:3 D5:3 G5:2 F5:4 D5:4 | E5:4 C#5:4 A4:4 r:4 | F5:6 E5:2 F5:4 A5:4 | G5:6 F5:2 E5:4 C5:4 | D5:6 Bb4:2 D5:4 G5:4 | F5:4 D5:4 A4:8 | D5:3 F5:3 Bb5:2 F5:4 D5:4 | E5:3 G5:3 C6:2 Bb5:4 G5:4 | A5:6 G5:2 F5:2 E5:2 C#5:4 | E5:4 A4:4 r:8" },
        { wave: "square", volume: 0.15, notes: "F4:3 F4:3 F4:2 F4:8 | F4:3 F4:3 F4:2 F4:8 | D4:3 D4:3 D4:2 D4:8 | E4:3 E4:3 E4:2 E4:8 | F4:3 F4:3 F4:2 F4:8 | F4:3 F4:3 F4:2 F4:8 | Bb3:3 Bb3:3 Bb3:2 Bb3:8 | C#4:3 C#4:3 C#4:2 C#4:8 | A4:3 A4:3 A4:2 A4:8 | E4:3 E4:3 E4:2 E4:8 | Bb3:3 Bb3:3 Bb3:2 Bb3:8 | F4:3 F4:3 F4:2 F4:8 | D4:3 D4:3 D4:2 D4:8 | E4:3 E4:3 E4:2 E4:8 | C#4:3 C#4:3 C#4:2 C#4:8 | C#4:3 C#4:3 C#4:2 C#4:8" },
        { wave: "triangle", volume: 0.8, notes: "D2 D2 r D2 D2 r D2 r D2 D2 r D2 D2 r D2 r | D2 D2 r D2 D2 r D2 r D2 D2 r D2 D2 r D2 r | Bb1 Bb1 r Bb1 Bb1 r Bb1 r Bb1 Bb1 r Bb1 Bb1 r Bb1 r | C2 C2 r C2 C2 r C2 r C2 C2 r C2 C2 r C2 r | D2 D2 r D2 D2 r D2 r D2 D2 r D2 D2 r D2 r | D2 D2 r D2 D2 r D2 r D2 D2 r D2 D2 r D2 r | G1 G1 r G1 G1 r G1 r G1 G1 r G1 G1 r G1 r | A1 A1 r A1 A1 r A1 r A1 A1 r A1 A1 r A1 r | F2 F2 r F2 F2 r F2 r F2 F2 r F2 F2 r F2 r | C2 C2 r C2 C2 r C2 r C2 C2 r C2 C2 r C2 r | G1 G1 r G1 G1 r G1 r G1 G1 r G1 G1 r G1 r | D2 D2 r D2 D2 r D2 r D2 D2 r D2 D2 r D2 r | Bb1 Bb1 r Bb1 Bb1 r Bb1 r Bb1 Bb1 r Bb1 Bb1 r Bb1 r | C2 C2 r C2 C2 r C2 r C2 C2 r C2 C2 r C2 r | A1 A1 r A1 A1 r A1 r A1 A1 r A1 A1 r A1 r | A1 A1 r A1 A1 r A1 r A1 A1 r A1 A1 r A1 r" },
        { wave: "sine", volume: 0.45, notes: "D2 r r D2 r r D2 r D2 r D2 r r D2 D2 D2" },
        { wave: "noise", volume: 0.26, notes: "x r r x r r x r x r x r x x x x" },
      ],
    },
  },
  frostOld1: {
    of: "frost", old: 1, made: "2026-12-13", why: VOICED,
    roles: ["主旋律", "分散和音・伴奏", "低音"],
    song: {
      bpm: 96, tracks: [
        { wave: "triangle", volume: 0.55, notes: "B4:4 D5:4 G5:8 | E5:6 C#5:2 A4:8 | A4:4 C#5:4 F#5:8 | D5:6 C#5:2 B4:8 | B4:4 D5:4 B5:6 A5:2 | A5:4 E5:4 C#5:4 E5:4 | F#5:8 A5:4 F#5:4 | D5:12 r:4 | G5:6 F#5:2 E5:4 B4:4 | A5:6 F#5:2 C#5:8 | B5:6 A5:2 G5:4 D5:4 | E5:8 C#5:4 r:4" },
        { wave: "sine", volume: 0.32, notes: "G3 D4 B3 G4 D4 B4 G4 B3 G3 D4 B3 G4 D4 B4 G4 B3 | A3 E4 C#4 A4 E4 C#5 A4 C#4 A3 E4 C#4 A4 E4 C#5 A4 C#4 | F#3 C#4 A3 F#4 C#4 A4 F#4 A3 F#3 C#4 A3 F#4 C#4 A4 F#4 A3 | B3 F#4 D4 B4 F#4 D5 B4 D4 B3 F#4 D4 B4 F#4 D5 B4 D4 | G3 D4 B3 G4 D4 B4 G4 B3 G3 D4 B3 G4 D4 B4 G4 B3 | A3 E4 C#4 A4 E4 C#5 A4 C#4 A3 E4 C#4 A4 E4 C#5 A4 C#4 | D4 A4 F#4 D5 A4 F#5 D5 F#4 D4 A4 F#4 D5 A4 F#5 D5 F#4 | D4 A4 F#4 D5 A4 F#5 D5 F#4 D4 A4 F#4 D5 A4 F#5 D5 F#4 | E3 B3 G3 E4 B3 G4 E4 G3 E3 B3 G3 E4 B3 G4 E4 G3 | F#3 C#4 A3 F#4 C#4 A4 F#4 A3 F#3 C#4 A3 F#4 C#4 A4 F#4 A3 | G3 D4 B3 G4 D4 B4 G4 B3 G3 D4 B3 G4 D4 B4 G4 B3 | A3 E4 C#4 A4 E4 C#5 A4 C#4 A3 E4 C#4 A4 E4 C#5 A4 C#4" },
        { wave: "square", volume: 0.18, notes: "G2:16 | A2:16 | F#2:16 | B2:16 | G2:16 | A2:16 | D3:16 | D3:16 | E2:16 | F#2:16 | G2:16 | A2:16" },
      ],
    },
  },
});
