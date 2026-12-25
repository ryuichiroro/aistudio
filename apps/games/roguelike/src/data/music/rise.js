// 進化した大ボスの専用曲（オリジナル。GD 271 章）。進化前の曲（boss.js）の旋律も伴奏も引き継がず、伴奏の型（backing.js）も使わない。boss.js の一覧に入る。
// 1 ステップ = 16 分音符。「|」は曲の拍子の小節。太鼓の m は金属の打撃、z は雷。
import { lay, runs } from "./arrange.js";

/** @typedef {import("@kit/sound").Song} Song */

const IRON = "Bbm Bbm Bbm Gb Bbm Ebm B F Ebm Bbm Gb F Ebm Db B F Bbm B Db D Ebm Gb B F".split(" ");
/** 鉄の主（進化）（4 分の 4 拍子、変ロ短調。金属を 3 回打って止まり、間のあとに低い金管が押し寄せる。3 打と金管の応酬 8・行進 8・半音ずつ迫り上がる 3 打 4・総攻撃 4 小節） @type {Song} */
export const ironLordRise = {
  bpm: 144,
  tracks: [
    { wave: "sawtooth", cutoff: 2300, attack: 0.03, decay: 0.35, sustain: 0.75, release: 0.1, vibrato: 5, detune: 10, echo: 0.08, pan: -0.05, volume: 0.5,
      notes: "r:12 Bb2:2 C3:2 | Db3:6 C3:2 Bb2:4 F3:4 | r:12 Bb2:2 C3:2 | Db3:4 Eb3:2 F3:2 Gb3:8 | r:12 Db3:2 Eb3:2 | Gb3:6 F3:2 Eb3:4 Bb3:4 | r:12 B2:2 Db3:2 | F3:6 Gb3:2 A3:4 C4:4 | "
        + "Bb3:6 Gb3:2 Eb4:8 | Db4:6 C4:2 Bb3:4 F3:4 | Bb3:4 Db4:4 Gb4:6 F4:2 | F4:4 Eb4:4 C4:4 r:4 | Gb4:6 F4:2 Eb4:4 Bb3:4 | F4:4 Ab4:4 F4:2 Eb4:2 Db4:4 | Eb4:4 Db4:2 B3:2 Gb3:4 B3:4 | C4:4 Eb4:4 A3:6 r:2 | "
        + "r:10 Bb3:2 Db4:2 F4:2 | r:10 B3:2 Eb4:2 Gb4:2 | r:10 Db4:2 F4:2 Ab4:2 | r:8 D4:2 F#4:2 A4:2 D5:2 | "
        + "Eb5:6 D5:2 Bb4:4 Gb4:4 | Db5:6 B4:2 Bb4:4 Gb4:4 | Eb5:4 Db5:2 B4:2 Gb4:4 Eb4:4 | F4:4 A4:4 C5:4 r:4" },
    { wave: "drum", volume: 0.62, echo: 0.06, pan: -0.12, notes: [
      ...Array(4).fill(["m:3 m:3 m:10", "r:4 m:4 r:4 m:4"]).flat(), ...runs([7, "m:3 m:3 m:6 m:4"], [1, "m:3 m:3 m:2 m:4 m:4"], [3, "m:3 m:3 m:10"], [1, "m:3 m:3 m:2 m:2 m:2 m:2 m:2"], [3, "m:3 m:3 m:2 m:3 m:3 m:2"], [1, "m:4 m:4 m:4 r:4"])].join(" | ") },
    { wave: "drum", volume: 0.6, notes: [
      ...Array(4).fill(["k:3 k:3 k:10", "k:4 s:4 k:3 k s:4"]).flat(), ...runs([7, "k:3 k:3 s:4 k:2 s:4"], [1, "k:3 k:3 s:2 t t t t s s s s"], [3, "k:3 k:3 k:10"], [1, "k:3 k:3 k:2 s s s s t t t t"], [3, "k:3 k:3 s:2 k:3 k:3 s:2"], [1, "k:4 k:4 k:2 t t r:4"])].join(" | ") },
    { wave: "drum", volume: 0.3, pan: 0.2, notes: [
      ...Array(4).fill(["r:16", "o:4 h:2 h:2 o:4 h:2 h:2"]).flat(), ...runs([8, "o:6 h:2 h:4 h:4"], [4, "r:16"], [3, "o:4 o:4 o:4 o:4"], [1, "o:16"])].join(" | ") },
    { wave: "sawtooth", cutoff: 900, attack: 0.003, decay: 0.16, sustain: 0.5, release: 0.04, volume: 0.7, notes: lay(IRON, [
      ...Array(4).fill(["1:3 1:3 1:2 r:8", "1:2 1 1 1:2 1 1 5:2 1 1 8:2 5:2"]).flat(), ...runs([8, "1:3 1:3 1:2 8:2 1:2 5:2 8:2"], [3, "1:3 1:3 1:2 r:8"], [1, "1:3 1:3 1:2 1 1 1 1 1 1 1 1"], [3, "1:3 1:3 8:2 1:3 1:3 5:2"], [1, "1:4 1:4 1:4 r:4"])], 2) },
    { wave: "triangle", attack: 0.004, decay: 0.25, sustain: 0.6, release: 0.05, volume: 0.6, notes: lay(IRON, [
      ...Array(4).fill(["1:3 1:3 1:2 r:8", "1:8 1:6 5:2"]).flat(), ...runs([8, "1:8 1:4 1:4"], [3, "1:3 1:3 1:2 r:8"], [1, "1:3 1:3 1:10"], [3, "1:8 1:6 1:2"], [1, "1:12 r:4"])], 1) },
    { wave: "sawtooth", cutoff: 1400, attack: 0.06, decay: 0.4, sustain: 0.75, release: 0.12, detune: 13, echo: 0.08, pan: 0.32, volume: 0.24, notes: lay(IRON, [
      ...Array(4).fill(["r:12 5:4", "5:10 3:6"]).flat(), ...runs([8, "3:10 5:6"], [3, "r:10 5:6"], [1, "r:8 5:4 8:4"], [3, "8:6 5:6 3:4"], [1, "5:12 r:4"])], 3) },
    { wave: "square", cutoff: 5200, attack: 0.001, decay: 0.12, sustain: 0.02, release: 0.08, echo: 0.06, pan: -0.38, volume: 0.24, notes: lay(IRON, [
      ...Array(4).fill(["8:3 8:3 8:10", "r:4 5:4 r:4 5:4"]).flat(), ...runs([8, "8:2 r 8:2 r 12:2 8:2 r:2 10:2 r:2"], [3, "8:3 10:3 12:10"], [1, "8:3 10:3 12:2 8 10 12 10 8 10 12 10"], [3, "8 12 10 8 12 10 8 12 10 8 12 10 8 12 10 8"], [1, "8:4 10:4 12:4 r:4"])], 4) },
  ],
};

const STORM = "Bm Bm F# Bm G A Em F# Bm G D A Em Bm G F# Em F# F# Bm Bm Bm C C Em Em F# G G A Bm D Em G F# Bm".split(" ");
/** 駆け回る弦が止まる小節（半分で切れて、残りは無音） */
const HALT = "1 3 5 8 5 3 r:6";
/** 吹きすさぶ羽（進化）（速い 4 分の 3 拍子、ロ短調。左右の弦が 16 分音符で駆け回り、急に止まって雷が落ちる。疾走 8・舞い上がる歌 12・低くうなる嵐 8・山場 8 小節。落雷は 4・20・28・36 小節目の頭） @type {Song} */
export const galeSongRise = {
  bpm: 184,
  tracks: [
    { wave: "sawtooth", cutoff: 4000, attack: 0.008, decay: 0.2, sustain: 0.6, release: 0.06, vibrato: 9, detune: 9, echo: 0.08, pan: -0.18, volume: 0.4,
      notes: "B4 C#5 D5 E5 F#5 E5 D5 C#5 D5 F#5 B5 F#5 | D6 C#6 B5 A5 F#5 E5 D5 E5 F#5 A5 B5 C#6 | F#6 E6 C#6 A#5 F#5:2 r:6 | r:9 F#5 A#5 C#6 | "
        + "D6 B5 G5 B5 D6 E6 D6 B5 G5 A5 B5 D6 | C#6 A5 E5 A5 C#6 E6 C#6 A5 E5 F#5 G5 A5 | G5 E5 B4 E5 G5 B5 G5 B5 E6 D6 B5 G5 | F#5 A#5 C#6 E6 C#6 A#5 F#5 G5 A#5 C#6 D6 E6 | "
        + "B5:4 D6:2 F#6:6 | G6:4 F#6:2 D6:6 | F#6:4 E6:2 D6:3 A5:3 | E6:6 C#6:4 A5:2 | B5:4 E6:2 G6:6 | F#6:4 D6:2 B5:6 | D6:3 B5:3 G5:3 B5:3 | C#6:4 E6:2 A#5:6 | "
        + "E6 F#6 G6 F#6 E6 D6 B5 D6 E6 D6 B5 G5 | C#6 D6 E6 D6 C#6 A#5 F#5 A#5 C#6 E6 F#6 G6 | F#6 C#6 A#5 F#5 E5 C#5 r:6 | r:9 F#4 A4 A#4 | "
        + "B4:3 D5:3 F#5:3 B4:3 | r:6 A#4:3 B4:3 | C5:3 E5:3 G5:3 C5:3 | r:6 B4:3 C5:3 | E5:3 G5:3 B5:3 E5:3 | G5:2 F#5:2 G5:2 B5:2 C#6:2 D6:2 | E6 C#6 A#5 C#6 E6 F#6 r:6 | r:6 D5 G5 B5 D6 E6 F#6 | "
        + "G6:6 D6:2 B5:2 D6:2 | A6:6 E6:2 C#6:2 E6:2 | F#6:4 B6:2 A6:2 F#6:2 D6:2 | A6:4 F#6:2 D6:6 | G6 F#6 E6 B5 G5 B5 E6 F#6 G6 F#6 E6 D6 | B5 D6 G6 D6 B5 G5 B5 D6 E6 D6 B5 G5 | A#5 C#6 E6 F#6 G6 F#6 r:6 | r:9 F#4 G4 A#4" },
    { wave: "sawtooth", cutoff: 3000, attack: 0.006, decay: 0.12, sustain: 0.45, release: 0.05, detune: 7, echo: 0.06, pan: 0.42, volume: 0.27, notes: lay(STORM, runs(
      [2, "1 3 5 8 5 3 1 3 5 8 10 8"], [1, HALT], [1, "r:12"], [4, "1 3 5 8 5 3 1 3 5 8 10 8"], [10, "1 5 8 10 8 5 3 5 8 10 12 10"], [1, HALT], [1, "r:12"],
      [6, "1 1 5 1 1 5 1 1 5 1 1 5"], [1, HALT], [1, "r:12"], [6, "8 5 3 5 8 10 12 10 8 5 8 10"], [1, HALT], [1, "r:12"]), 4) },
    { wave: "sawtooth", cutoff: 1900, attack: 0.004, decay: 0.12, sustain: 0.4, release: 0.04, detune: 6, pan: -0.42, volume: 0.32, notes: lay(STORM, runs(
      [2, "1:2 8 8 5:2 8:2 1 1 5:2"], [1, "1 1 8 8 5 5 r:6"], [1, "r:12"], [4, "1:2 8 8 5:2 8:2 1 1 5:2"], [10, "1 1 8 1 1 8 1 1 8 5 5 8"], [1, "1 1 8 8 5 5 r:6"], [1, "r:12"],
      [6, "1:3 r:3 1:3 r:3"], [1, "1 1 8 8 5 5 r:6"], [1, "r:12"], [6, "1 1 8 1 1 8 1 1 8 5 5 8"], [1, "1 1 8 8 5 5 r:6"], [1, "r:12"]), 3) },
    { wave: "triangle", attack: 0.004, decay: 0.2, sustain: 0.55, release: 0.04, volume: 0.82, notes: lay(STORM, runs(
      [2, "1:3 1:3 1:2 1:2 5:2"], [1, "1:4 1:2 r:6"], [1, "1:12"], [14, "1:3 1:3 1:2 1:2 5:2"], [1, "1:4 1:2 r:6"], [1, "1:12"],
      [6, "1:6 1:6"], [1, "1:4 1:2 r:6"], [1, "1:12"], [6, "1:3 1:3 1:2 8:2 5:2"], [1, "1:4 1:2 r:6"], [1, "1:12"]), 2) },
    { wave: "drum", volume: 0.72, echo: 0.12, notes: runs([3, "r:12"], [1, "z:12"], [15, "r:12"], [1, "z:12"], [7, "r:12"], [1, "z:12"], [7, "r:12"], [1, "z:12"]).join(" | ") },
    { wave: "drum", volume: 0.52, notes: runs([2, "k:3 s:3 k:2 k:2 s:2"], [1, "k:2 s s s s r:6"], [1, "k:12"], [14, "k:3 s:3 k:2 k:2 s:2"], [1, "k:2 s s s s r:6"], [1, "k:12"],
      [4, "t:3 t:3 t:3 t t t"], [2, "t:2 t t:2 t s s s s s s"], [1, "k:2 s s s s r:6"], [1, "k:12"], [6, "k:2 k s:3 k:2 s:2 s s"], [1, "k:2 s s s s r:6"], [1, "k:12"]).join(" | ") },
    { wave: "drum", volume: 0.26, pan: 0.15, notes: runs([2, "h:2 h h:2 h h:2 h h:2 h"], [1, "h h h h h h r:6"], [1, "r:12"], [14, "h:2 h h:2 h h:2 h h:2 h"], [1, "h h h h h h r:6"], [1, "r:12"],
      [6, "r:12"], [1, "h h h h h h r:6"], [1, "r:12"], [6, "o:3 h h h h:3 h h h"], [1, "h h h h h h r:6"], [1, "r:12"]).join(" | ") },
    { wave: "sawtooth", cutoff: 1500, attack: 0.01, decay: 0.5, sustain: 0.55, release: 0.12, detune: 12, echo: 0.06, pan: 0.1, volume: 0.24, notes: lay(STORM, runs(
      [3, "r:12"], [1, "1:9 r:3"], [4, "r:12"], [10, "5:12"], [1, "r:12"], [1, "1:9 r:3"], [6, "1:12"], [1, "r:12"], [1, "1:9 r:3"], [6, "5:6 8:6"], [1, "r:12"], [1, "1:9 r:3"]), 3) },
  ],
};
