// 5 階の新しい景色の BGM 2 曲。制作者りゅうの依頼で作った曲（docs/ASSETS.md）。音符は変えない（test/last-floor-themes.test.js が照合する）。
// ほかの通常曲と違い、拍子と楽器を曲ごとに持つ（backing.js の型は使わない）。1 ステップ = 16 分音符。「|」は曲の拍子の小節で、全体の長さは 16 の倍数にそろえる。
import { chordNote } from "./arrange.js";

/** @typedef {import("@kit/sound").Song} Song */

/** 小節ごとの和音に型を当てる。型は "1:4 5:8" の形（r は休符）。和音ごとに patterns の同じ番目を使う @param {readonly string[]} chords @param {readonly string[]} patterns @param {number} oct */
const lay = (chords, patterns, oct) => chords.map((chord, i) => patterns[i].split(" ").map((token) => {
  const [degree, length = "1"] = token.split(":");
  return `${degree === "r" ? "r" : chordNote(chord, Number(degree), oct)}:${length}`;
}).join(" ")).join(" | ");
/** 型を n 小節ずつ並べる @param {...[number, string]} runs */
const runs = (...runs) => runs.flatMap(([n, pattern]) => Array.from({ length: n }, () => pattern));

const STAR = "Dm Dm Bbm Bbm F# F# A A Dm Dm Bbm Bbm F# F# A A Bb F Gm Dm Eb Bb A A Dm Bbm F# A Dm Bbm Eb A".split(" ");
/** 天球の巡り（4 分の 3 拍子。低い弦の独奏で始まり、オルガンと打楽器が重なって大きくなる円舞曲） @type {Song} */
const starwheel = {
  bpm: 138,
  tracks: [
    { wave: "sawtooth", cutoff: 2400, attack: 0.05, decay: 0.3, sustain: 0.8, release: 0.18, vibrato: 9, detune: 6, echo: 0.3, pan: -0.05, volume: 0.4,
      notes: "D4:8 F4:4 | A4:8 G4:4 | F4:8 C#4:4 | Bb3:8 C#4:4 | F#4:8 A#4:4 | C#5:8 A#4:4 | A4:8 E4:4 | C#4:12 | "
        + "D4:4 F4:4 A4:4 | D5:8 C5:4 | Bb4:8 F4:4 | C#5:12 | F#4:4 A#4:4 C#5:4 | F#5:8 C#5:4 | E5:8 C#5:4 | A4:8 r:4 | "
        + "D5:8 F5:4 | C5:8 A4:4 | Bb4:4 D5:4 G5:4 | F5:8 D5:4 | G5:8 Bb5:4 | F5:8 D5:4 | E5:4 C#5:4 A4:4 | E5:12 | "
        + "A5:8 F5:4 | C#6:8 Bb5:4 | A#5:8 F#5:4 | E5:8 C#5:4 | D5:4 F5:4 A5:4 | F5:8 C#5:4 | G5:8 Eb5:4 | A4:8 r:4" },
    { wave: "square", cutoff: 1100, attack: 0.06, decay: 0.2, sustain: 0.9, release: 0.25, echo: 0.3, pan: -0.3, volume: 0.13, notes: lay(STAR, runs([32, "3:12"]), 4) },
    { wave: "square", cutoff: 1100, attack: 0.06, decay: 0.2, sustain: 0.9, release: 0.25, echo: 0.3, pan: 0.3, volume: 0.13, notes: lay(STAR, runs([8, "r:12"], [24, "5:12"]), 3) },
    { wave: "sine", attack: 0.003, decay: 0.45, sustain: 0.08, release: 0.5, echo: 0.5, pan: 0.35, volume: 0.26, notes: lay(STAR, runs([16, "r:4 8:4 12:4"], [8, "8:2 r:2 12:2 r:2 10:2 r:2"], [8, "r:4 8:4 12:4"]), 5) },
    { wave: "triangle", attack: 0.01, decay: 0.5, sustain: 0.7, release: 0.15, volume: 0.8, notes: lay(STAR, runs([16, "1:12"], [16, "1:8 5:4"]), 2) },
    { wave: "drum", volume: 0.5, echo: 0.2, notes: runs([8, "r:12"], [8, "t:12"], [7, "k:4 t:4 t:4"], [1, "t:2 t:2 t:2 t:2 s:2 s:2"], [7, "k:4 s:4 s:2 t:2"], [1, "k:12"]).join(" | ") },
  ],
};

const GEAR = "Fm Fm C# D# Fm Fm F# C Bbm Bbm Fm Fm C# F# C C".split(" ");
/** 鋼の歯車（4 分の 5 拍子。低い反復句が主役で、金属の音と時計の刻みがかみ合う機械の曲） @type {Song} */
const ironclock = {
  bpm: 150,
  tracks: [
    { wave: "sawtooth", cutoff: 3000, attack: 0.012, decay: 0.2, sustain: 0.7, release: 0.08, detune: 12, echo: 0.2, pan: -0.06, volume: 0.42,
      notes: "r:20 | r:20 | Ab4:6 F4:6 C5:8 | Bb4:6 G4:6 Eb5:8 | F5:6 Eb5:6 C5:4 Ab4:4 | C5:12 r:8 | C#5:6 C5:6 Bb4:4 F#4:4 | C5:6 E5:6 G5:8 | "
        + "C#5:6 F5:6 Bb5:4 Ab5:4 | F5:12 C#5:4 Bb4:4 | C5:6 Ab4:6 F5:4 G5:4 | Ab5:12 G5:4 F5:4 | F5:6 Ab5:6 C#6:8 | Bb5:6 F#5:6 C#5:8 | E5:6 G5:6 C6:8 | Bb5:4 G5:4 E5:4 C5:4 r:4" },
    { wave: "sawtooth", cutoff: 1500, attack: 0.003, decay: 0.13, sustain: 0.45, release: 0.03, volume: 0.85, notes: lay(GEAR, runs([16, "1:2 1 1 5:2 1:2 1 1 8:2 5:2 8:2 3:2 5:2"]), 2) },
    { wave: "square", cutoff: 6000, attack: 0.001, decay: 0.035, sustain: 0.01, release: 0.02, echo: 0.12, pan: 0.4, volume: 0.24, notes: runs([16, "C7:2 G6:2 C7:2 G6:2 C7:2 G6:2 C7:2 G6:2 C7:2 G6:2"]).join(" | ") },
    { wave: "sine", attack: 0.001, decay: 0.28, sustain: 0.03, release: 0.3, echo: 0.4, pan: -0.4, volume: 0.28, notes: lay(GEAR, runs([16, "r:6 8:6 12:4 10:4"]), 5) },
    { wave: "square", cutoff: 1800, attack: 0.003, decay: 0.1, sustain: 0.2, release: 0.05, pan: 0.25, volume: 0.28, notes: lay(GEAR, runs([4, "r:20"], [12, "r:6 8:2 r:4 8:2 r:2 10:2 r:2"]), 3) },
    { wave: "drum", volume: 0.68, notes: runs([1, "k:6 k:6 k:4 k:4"], [6, "k:3 k:3 s:6 k:4 s:4"], [1, "k:3 k:3 s:6 t:2 t:2 s s s s"], [7, "k:3 k:3 s:4 k:2 k:4 s:2 s:2"], [1, "k:3 k:3 s:6 t:2 t:2 s s s s"]).join(" | ") },
    { wave: "drum", volume: 0.35, pan: 0.15, notes: runs([16, "o:6 o:6 h:2 h:2 h:2 h:2"]).join(" | ") },
  ],
};

/** 5 階の新しい景色の曲（名前 → 曲） @type {Readonly<Record<string, Song>>} */
export const LAST_FLOOR_SONGS = Object.freeze({ starwheel, ironclock });
