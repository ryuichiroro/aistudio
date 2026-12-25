// P52（2026-12-18）で直す前の、戦闘とイベントの曲（コミット 9f4288a の 1 つ前）。音符・音量・楽器の形は当時のまま直に書く。今の型や楽器（music/）を参照しない。直さない。

/** @typedef {import("./index.js").OldSong} OldSong */

const LONGER = "1 周が 4 小節と短く、音も鳴りっぱなしだったので、16 小節に伸ばして楽器の音を作り直した（P52）";
const VOICED = "音符はそのままで、鳴りっぱなしだった音色と太鼓を新しくした（P52）";

/** 昔の版（id → 版） @type {Readonly<Record<string, OldSong>>} */
export const P52_BATTLE = Object.freeze({
  ironLordOld1: {
    of: "ironLord", old: 1, made: "2026-12-11", why: LONGER,
    roles: ["主旋律", "低音", "太鼓"],
    song: {
      bpm: 150, tracks: [
        { wave: "square", volume: 0.5, notes: "C5 C5 r C5 Eb5:2 C5:2 G5:2 F5 Eb5 D5:2 C5:2 | C5 C5 r C5 Eb5:2 F5:2 G5:2 Ab5 G5 F5:2 G5:2 | Ab5:2 G5:2 F5:2 Eb5:2 D5:2 Eb5:2 F5:4 | G5:2 F5:2 Eb5:2 D5:2 B4:4 C5:4" },
        { wave: "triangle", volume: 0.9, notes: "C2 C3 C2 C3 C2 C3 C2 C3 Ab1 Ab2 Ab1 Ab2 Bb1 Bb2 Bb1 Bb2" },
        { wave: "noise", volume: 0.35, notes: "x r x r x x x r" },
      ],
    },
  },
  deepPulseOld1: {
    of: "deepPulse", old: 1, made: "2026-12-11", why: LONGER,
    roles: ["主旋律", "低音", "太鼓"],
    song: {
      bpm: 140, tracks: [
        { wave: "square", volume: 0.5, notes: "D5:2 Eb5:2 D5:2 A4:2 D5:2 F5:2 E5:2 Eb5:2 | D5:2 Eb5:2 D5:2 A4:2 G5:4 F5:4 | Bb5:2 A5:2 G5:2 F5:2 Eb5:2 D5:2 C5:2 Eb5:2 | D5:8 A4:4 D5:4" },
        { wave: "triangle", volume: 0.9, notes: "D2:2 D3:2 D2:2 D3:2 Eb2:2 Eb3:2 D2:2 D3:2" },
        { wave: "noise", volume: 0.35, notes: "x x r x x r x r" },
      ],
    },
  },
  galeSongOld1: {
    of: "galeSong", old: 1, made: "2026-12-11", why: LONGER,
    roles: ["主旋律", "低音", "太鼓"],
    song: {
      bpm: 156, tracks: [
        { wave: "square", volume: 0.5, notes: "E5 G5 B5 E6:2 D6 B5:2 A5 G5 F#5:2 E5:2 r:2 | E5 G5 B5 E6:2 F#6 G6:2 F#6 E6 D6:2 B5:2 r:2 | C6:2 B5 A5 G5:2 A5 B5 E5:4 r:4 | C6:2 D6 E6 F#6:2 E6 D6 B5:4 E6:4" },
        { wave: "triangle", volume: 0.9, notes: "E2 E3 E2 E3 E2 E3 E2 E3 C2 C3 C2 C3 D2 D3 B1 B2" },
        { wave: "noise", volume: 0.35, notes: "x r x x r x x r" },
      ],
    },
  },
  wingSongOld1: {
    of: "wingSong", old: 1, made: "2026-12-11", why: LONGER,
    roles: ["主旋律", "低音", "太鼓"],
    song: {
      bpm: 168, tracks: [
        { wave: "square", volume: 0.5, notes: "G5 Bb5 D6 G6 F6 D6 Bb5 D6 Eb6:2 D6:2 C6:2 Bb5:2 | A5 C6 Eb6 A6 G6 Eb6 C6 Eb6 F6:2 Eb6:2 D6:4 | G6:2 F6 Eb6 D6:2 C6 Bb5 A5:2 Bb5 C6 D6:4 | Eb6:2 D6 C6 Bb5:2 A5 G5 F#5:4 G5:4" },
        { wave: "triangle", volume: 0.9, notes: "G2 G3 G2 G3 Eb2 Eb3 F2 F3 D2 D3 D2 D3 G2 D3 G3 D3" },
        { wave: "noise", volume: 0.35, notes: "x x x r x x x x" },
      ],
    },
  },
  sootDanceOld1: {
    of: "sootDance", old: 1, made: "2026-12-11", why: LONGER,
    roles: ["主旋律", "低音", "太鼓"],
    song: {
      bpm: 112, tracks: [
        { wave: "square", volume: 0.5, notes: "A4:2 r A4 C5 B4:2 G#4:2 A4:4 r:3 | E5:2 r E5 F5 E5:2 D5:2 C5:4 B4:3 | A4:2 r A4 C5 D5:2 F5:2 E5:4 r D5:2 | C5:2 B4:2 A4:2 G#4:2 A4:8" },
        { wave: "triangle", volume: 0.9, notes: "A1:2 A2:2 A1:2 A2:2 F1:2 F2:2 E1:2 E2:2" },
        { wave: "noise", volume: 0.35, notes: "x:2 r:2 r x r:2 x:2 r:4 x r" },
      ],
    },
  },
  abyssTideOld1: {
    of: "abyssTide", old: 1, made: "2026-12-18", why: LONGER,
    roles: ["主旋律", "低音", "太鼓"],
    song: {
      bpm: 132, tracks: [
        { wave: "square", volume: 0.48, notes: "F#4:2 A4 C#5 F#5:4 E5:2 C#5:2 D5:4 | B4:2 D5 F#5 B5:4 A5:2 F#5:2 G#5:4 | A5:2 G#5 F#5 E5:2 C#5:2 D5:2 E5:2 F#5:4 | D5:2 C#5 B4 A4:2 G#4:2 F#4:8" },
        { wave: "triangle", volume: 0.9, notes: "F#1:2 F#2 C#2 F#2:2 C#2:2 D2:2 D3 A2 E2:2 E3:2" },
        { wave: "noise", volume: 0.32, notes: "x:3 r x:2 r:2 x:3 r x x x:2" },
      ],
    },
  },
  nushiAlarmOld1: {
    of: "nushiAlarm", old: 1, made: "2026-12-12", why: LONGER,
    roles: ["主旋律", "低音", "太鼓"],
    song: {
      bpm: 176, tracks: [
        { wave: "square", volume: 0.5, notes: "A5 r A5 r Bb5 r A5 r A5 r A5 r C6 B5 Bb5 A5 | A5 r A5 r Bb5 r A5 r E6:2 D#6:2 D6:2 C#6:2 | F5 A5 C6 F6 E6 C6 A5 E5 F5 A5 C6 F6 G6:4 | E6 D6 C6 B5 Bb5 A5 G#5 G5 F5:2 E5:2 G#5:2 B5:2" },
        { wave: "triangle", volume: 0.9, notes: "A1 A2 A1 A2 A1 A2 A1 A2 A1 A2 A1 A2 Bb1 Bb2 Bb1 Bb2" },
        { wave: "noise", volume: 0.35, notes: "x x r x x x r x" },
      ],
    },
  },
  gatekeeperOld1: {
    of: "gatekeeper", old: 1, made: "2026-12-13", why: VOICED,
    roles: ["主旋律", "刻み・伴奏", "低音", "太鼓", "太鼓"],
    song: {
      bpm: 168, tracks: [
        { wave: "square", volume: 0.42, notes: "E5:3 E5:3 E5:2 G5:3 E5:3 D5:2 | E5:3 E5:3 E5:2 B5:4 r:4 | E5:2 G5:2 B5:6 A5:2 G5:2 F#5:2 | G5:6 E5:2 C5:4 E5:4 | F#5:2 A5:2 D6:6 C6:2 B5:2 A5:2 | B5:8 G5:4 E5:4 | E5:2 G5:2 B5:6 C6:2 B5:2 A5:2 | G5:4 C6:4 E6:6 D6:2 | C6:4 A5:4 E5:2 A5:2 C6:4 | B5:6 A5:2 F#5:4 D#5:4 | D5:4 G5:4 B5:8 | A5:6 G5:2 F#5:4 D5:4 | E5:4 G5:4 C6:6 B5:2 | B5:4 A5:2 G5:2 D5:8 | C6:6 B5:2 A5:4 E5:4 | B5:6 A5:2 G5:4 E5:4 | G5:2 A5:2 B5:2 C6:2 D6:2 C6:2 B5:2 A5:2 | F#5:4 A5:4 D6:8 | D#5 F#5 B5 F#5 D#5 F#5 B5 F#5 A5:3 B5:3 C6:2 | B5:3 A5:3 F#5:2 D#5:4 B4:4" },
        { wave: "sawtooth", volume: 0.17, notes: "G4:3 G4:3 G4:2 r:4 G4:4 | G4:3 G4:3 G4:2 r:4 G4:4 | G4:3 G4:3 G4:2 r:4 G4:4 | E4:3 E4:3 E4:2 r:4 E4:4 | F#4:3 F#4:3 F#4:2 r:4 F#4:4 | G4:3 G4:3 G4:2 r:4 G4:4 | G4:3 G4:3 G4:2 r:4 G4:4 | E4:3 E4:3 E4:2 r:4 E4:4 | C5:3 C5:3 C5:2 r:4 C5:4 | D#4:3 D#4:3 D#4:2 r:4 D#4:4 | B4:3 B4:3 B4:2 r:4 B4:4 | F#4:3 F#4:3 F#4:2 r:4 F#4:4 | E4:3 E4:3 E4:2 r:4 E4:4 | B4:3 B4:3 B4:2 r:4 B4:4 | C5:3 C5:3 C5:2 r:4 C5:4 | G4:3 G4:3 G4:2 r:4 G4:4 | E4:3 E4:3 E4:2 r:4 E4:4 | F#4:3 F#4:3 F#4:2 r:4 F#4:4 | D#4:3 D#4:3 D#4:2 r:4 D#4:4 | D#4:3 D#4:3 D#4:2 r:4 D#4:4" },
        { wave: "triangle", volume: 0.85, notes: "E2:2 E2 E3 E2:2 E3:2 E2:2 E2 E3 E2:2 E3:2 | E2:2 E2 E3 E2:2 E3:2 E2:2 E2 E3 E2:2 E3:2 | E2:2 E2 E3 E2:2 E3:2 E2:2 E2 E3 E2:2 E3:2 | C2:2 C2 C3 C2:2 C3:2 C2:2 C2 C3 C2:2 C3:2 | D2:2 D2 D3 D2:2 D3:2 D2:2 D2 D3 D2:2 D3:2 | E2:2 E2 E3 E2:2 E3:2 E2:2 E2 E3 E2:2 E3:2 | E2:2 E2 E3 E2:2 E3:2 E2:2 E2 E3 E2:2 E3:2 | C2:2 C2 C3 C2:2 C3:2 C2:2 C2 C3 C2:2 C3:2 | A1:2 A1 A2 A1:2 A2:2 A1:2 A1 A2 A1:2 A2:2 | B1:2 B1 B2 B1:2 B2:2 B1:2 B1 B2 B1:2 B2:2 | G1:2 G1 G2 G1:2 G2:2 G1:2 G1 G2 G1:2 G2:2 | D2:2 D2 D3 D2:2 D3:2 D2:2 D2 D3 D2:2 D3:2 | C2:2 C2 C3 C2:2 C3:2 C2:2 C2 C3 C2:2 C3:2 | G1:2 G1 G2 G1:2 G2:2 G1:2 G1 G2 G1:2 G2:2 | A1:2 A1 A2 A1:2 A2:2 A1:2 A1 A2 A1:2 A2:2 | E2:2 E2 E3 E2:2 E3:2 E2:2 E2 E3 E2:2 E3:2 | C2:2 C2 C3 C2:2 C3:2 C2:2 C2 C3 C2:2 C3:2 | D2:2 D2 D3 D2:2 D3:2 D2:2 D2 D3 D2:2 D3:2 | B1:2 B1 B2 B1:2 B2:2 B1:2 B1 B2 B1:2 B2:2 | B1:2 B1 B2 B1:2 B2:2 B1:2 B1 B2 B1:2 B2:2" },
        { wave: "sine", volume: 0.4, notes: "E2 r r E2 r r E2 r" },
        { wave: "noise", volume: 0.3, notes: "x r x r x x x r" },
      ],
    },
  },
  ironLordRiseOld1: {
    of: "ironLordRise", old: 1, made: "2026-12-13", why: LONGER,
    roles: ["主旋律", "低音", "太鼓", "旋律の重ね"],
    song: {
      bpm: 171, tracks: [
        { wave: "square", volume: 0.5, notes: "C5 C5 r C5 Eb5:2 C5:2 G5:2 F5 Eb5 D5:2 C5:2 | C5 C5 r C5 Eb5:2 F5:2 G5:2 Ab5 G5 F5:2 G5:2 | Ab5:2 G5:2 F5:2 Eb5:2 D5:2 Eb5:2 F5:4 | G5:2 F5:2 Eb5:2 D5:2 B4:4 C5:4" },
        { wave: "triangle", volume: 0.9, notes: "C2 C3 C2 C3 C2 C3 C2 C3 Ab1 Ab2 Ab1 Ab2 Bb1 Bb2 Bb1 Bb2" },
        { wave: "noise", volume: 0.35, notes: "x r x r x x x r" },
        { wave: "triangle", volume: 0.25, notes: "C6 C6 r C6 Eb6:2 C6:2 G6:2 F6 Eb6 D6:2 C6:2 | C6 C6 r C6 Eb6:2 F6:2 G6:2 Ab6 G6 F6:2 G6:2 | Ab6:2 G6:2 F6:2 Eb6:2 D6:2 Eb6:2 F6:4 | G6:2 F6:2 Eb6:2 D6:2 B5:4 C6:4" },
      ],
    },
  },
  galeSongRiseOld1: {
    of: "galeSongRise", old: 1, made: "2026-12-13", why: LONGER,
    roles: ["主旋律", "低音", "太鼓", "旋律の重ね"],
    song: {
      bpm: 181, tracks: [
        { wave: "square", volume: 0.5, notes: "E5 G5 B5 E6:2 D6 B5:2 A5 G5 F#5:2 E5:2 r:2 | E5 G5 B5 E6:2 F#6 G6:2 F#6 E6 D6:2 B5:2 r:2 | C6:2 B5 A5 G5:2 A5 B5 E5:4 r:4 | C6:2 D6 E6 F#6:2 E6 D6 B5:4 E6:4" },
        { wave: "triangle", volume: 0.9, notes: "E2 E3 E2 E3 E2 E3 E2 E3 C2 C3 C2 C3 D2 D3 B1 B2" },
        { wave: "noise", volume: 0.35, notes: "x r x x r x x r" },
        { wave: "triangle", volume: 0.25, notes: "E6 G6 B6 E7:2 D7 B6:2 A6 G6 F#6:2 E6:2 r:2 | E6 G6 B6 E7:2 F#7 G7:2 F#7 E7 D7:2 B6:2 r:2 | C7:2 B6 A6 G6:2 A6 B6 E6:4 r:4 | C7:2 D7 E7 F#7:2 E7 D7 B6:4 E7:4" },
      ],
    },
  },
  wingSongRiseOld1: {
    of: "wingSongRise", old: 1, made: "2026-12-13", why: LONGER,
    roles: ["主旋律", "低音", "太鼓", "旋律の重ね"],
    song: {
      bpm: 185, tracks: [
        { wave: "square", volume: 0.5, notes: "G5 Bb5 D6 G6 F6 D6 Bb5 D6 Eb6:2 D6:2 C6:2 Bb5:2 | A5 C6 Eb6 A6 G6 Eb6 C6 Eb6 F6:2 Eb6:2 D6:4 | G6:2 F6 Eb6 D6:2 C6 Bb5 A5:2 Bb5 C6 D6:4 | Eb6:2 D6 C6 Bb5:2 A5 G5 F#5:4 G5:4" },
        { wave: "triangle", volume: 0.9, notes: "G2 G3 G2 G3 Eb2 Eb3 F2 F3 D2 D3 D2 D3 G2 D3 G3 D3" },
        { wave: "noise", volume: 0.35, notes: "x x x r x x x x" },
        { wave: "triangle", volume: 0.25, notes: "G6 Bb6 D7 G7 F7 D7 Bb6 D7 Eb7:2 D7:2 C7:2 Bb6:2 | A6 C7 Eb7 A7 G7 Eb7 C7 Eb7 F7:2 Eb7:2 D7:4 | G7:2 F7 Eb7 D7:2 C7 Bb6 A6:2 Bb6 C7 D7:4 | Eb7:2 D7 C7 Bb6:2 A6 G6 F#6:4 G6:4" },
      ],
    },
  },
  sootDanceRiseOld1: {
    of: "sootDanceRise", old: 1, made: "2026-12-13", why: LONGER,
    roles: ["主旋律", "低音", "太鼓", "旋律の重ね"],
    song: {
      bpm: 130, tracks: [
        { wave: "square", volume: 0.5, notes: "A4:2 r A4 C5 B4:2 G#4:2 A4:4 r:3 | E5:2 r E5 F5 E5:2 D5:2 C5:4 B4:3 | A4:2 r A4 C5 D5:2 F5:2 E5:4 r D5:2 | C5:2 B4:2 A4:2 G#4:2 A4:8" },
        { wave: "triangle", volume: 0.9, notes: "A1:2 A2:2 A1:2 A2:2 F1:2 F2:2 E1:2 E2:2" },
        { wave: "noise", volume: 0.35, notes: "x:2 r:2 r x r:2 x:2 r:4 x r" },
        { wave: "triangle", volume: 0.25, notes: "A5:2 r A5 C6 B5:2 G#5:2 A5:4 r:3 | E6:2 r E6 F6 E6:2 D6:2 C6:4 B5:3 | A5:2 r A5 C6 D6:2 F6:2 E6:4 r D6:2 | C6:2 B5:2 A5:2 G#5:2 A5:8" },
      ],
    },
  },
  abyssTideRiseOld1: {
    of: "abyssTideRise", old: 1, made: "2026-12-18", why: LONGER,
    roles: ["主旋律", "低音", "太鼓", "旋律の重ね"],
    song: {
      bpm: 152, tracks: [
        { wave: "square", volume: 0.48, notes: "F#4:2 A4 C#5 F#5:4 E5:2 C#5:2 D5:4 | B4:2 D5 F#5 B5:4 A5:2 F#5:2 G#5:4 | A5:2 G#5 F#5 E5:2 C#5:2 D5:2 E5:2 F#5:4 | D5:2 C#5 B4 A4:2 G#4:2 F#4:8" },
        { wave: "triangle", volume: 0.9, notes: "F#1:2 F#2 C#2 F#2:2 C#2:2 D2:2 D3 A2 E2:2 E3:2" },
        { wave: "noise", volume: 0.32, notes: "x:3 r x:2 r:2 x:3 r x x x:2" },
        { wave: "triangle", volume: 0.24, notes: "F#5:2 A5 C#6 F#6:4 E6:2 C#6:2 D6:4 | B5:2 D6 F#6 B6:4 A6:2 F#6:2 G#6:4 | A6:2 G#6 F#6 E6:2 C#6:2 D6:2 E6:2 F#6:4 | D6:2 C#6 B5 A5:2 G#5:2 F#5:8" },
      ],
    },
  },
  darkMealOld1: {
    of: "darkMeal", old: 1, made: "2026-12-12", why: VOICED,
    roles: ["主旋律", "対旋律・持続音", "低音", "太鼓"],
    song: {
      bpm: 72, tracks: [
        { wave: "square", volume: 0.3, notes: "r:4 E5:2 F5:2 B4:6 r:2 | E5:2 Eb5:2 Bb4:4 A4:6 r:2 | r:2 C5 B4 F5:4 E5:2 Bb5:6 | A5:2 G#5:2 D5:4 C#5:6 r:2" },
        { wave: "triangle", volume: 0.35, notes: "r:8 B5:4 C6:4 | r:8 Bb5:4 B5:4" },
        { wave: "triangle", volume: 0.9, notes: "E2:8 F2:8 | E2:8 Bb1:8" },
        { wave: "noise", volume: 0.3, notes: "x:2 x:6 r:8" },
      ],
    },
  },
});
