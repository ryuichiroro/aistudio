import { compose, VOICES } from "./arrange.js";
import { TITLE_CHORDS, TITLE_MELODY } from "./title.js";

const rest = "r:16";

/** 最終決戦用のアレンジ。25 小節目でタイトルの主題を一節そのまま鳴らす。 */
const battle = compose({
  bpm: 168,
  chords: [
    "Dm", "Dm", "Bb", "A7", "Dm", "Bb", "Gm", "A7",
    "Dm", "C", "Bb", "A7", "Gm", "Dm", "Bb", "A7",
    "Dm", "Bb", "Gm", "A7", "Bb", "C", "Gm", "A7",
    ...TITLE_CHORDS, "D", "G", "Em7 A7", "D A7",
  ].join(" | "),
  lead: { voice: "brass", volume: 0.43, notes: [
    "D4:2 E4:2 A4:6 r:6", rest, "D4:2 E4:2 A4:6 G4:2 E4:4", "C#4:4 E4:4 G4:4 A4:4",
    "D5:2 E5:2 A5:4 r:2 F5:2 E5:4", "F5:4 D5:2 F5:2 Bb5:4 A5:2 F5:2", "G5:3 F5:3 D5:2 G5:4 Bb5:4", "A5:4 G5:2 E5:2 C#5:4 r:4",
    TITLE_MELODY[0], "G5:2 E5:2 C6:4 B5:2 G5:2 E5:4", "F5:2 D5:2 Bb5:4 A5:2 F5:2 D5:4", "E5:3 G5:3 A5:2 C#6:4 A5:4",
    "Bb5:4 G5:4 D5:2 F5:2 G5:4", "A5:4 F5:4 D5:2 E5:2 F5:4", "Bb5:4 A5:2 F5:2 D5:4 F5:4", "G5:3 E5:3 C#5:2 A4:4 r:4",
    "A4:2 D5:2 F5:4 E5:2 D5:2 A4:4", "Bb4:2 D5:2 F5:4 G5:2 F5:2 D5:4", "G4:2 Bb4:2 D5:4 F5:2 G5:2 Bb5:4", "A5:6 G5:2 E5:4 C#5:4",
    "F5:2 A5:2 Bb5:4 D6:4 C6:2 Bb5:2", "G5:2 B5:2 C6:4 E6:4 D6:2 C6:2", "Bb5:4 A5:2 G5:2 D6:4 G5:4", "E5:2 G5:2 A5:4 C#6:4 r:4",
    ...TITLE_MELODY,
    TITLE_MELODY[0], "G5:4 B5:2 D6:2 G6:4 F#6:2 D6:2", "E6:4 D6:4 C#6:4 A5:4", "D6:8 A5:4 r:4",
  ].join(" | ") },
  parts: [
    { voice: "bass", volume: 0.55, oct: 1, patterns: ["1:16", "1:8 1:8", "1:8 5:8", "1:4 1:4 5:4 8:4"] },
    { voice: "drive", volume: 0.52, oct: 2, patterns: ["1:4 r:2 1:2 1:4 5:4", "1:2 1:2 8:2 1:2 5:2 1:2 8:2 1:2", "1:3 8:3 5:2 1:3 8:3 5:2", "1:2 1 8 1:2 8:2 1:2 1 8 5:2 8:2", "1:4 8:2 1:2 5:4 8:4", "1:2 1:2 8:2 1:2 5:2 1:2 8:2 1:2", "1:2 1 8 1:2 8:2 1:2 1 8 5:2 8:2"] },
    { voice: "strings", volume: 0.24, oct: 3, patterns: ["5:16", "r:2 8:2 10:2 12:2 r:2 8:2 10:2 12:2", "8:2 10:2 12:2 10:2 8:2 10:2 12:2 10:2", "5:8 8:8", "5:16", "8:2 10:2 12:2 10:2 8:2 10:2 12:2 10:2", "5:4 8:4 10:4 12:4"] },
    { voice: "pluck", volume: 0.19, oct: 3, patterns: ["r:16", "r:6 12:2 r:6 10:2", "8 10 12 10 8 10 12 10 r:4 10:2 12:2", "r:2 10:2 12:2 10:2 r:2 10:2 12:2 10:2", "r:16", "8 10 12 10 8 10 12 10 8 10 12 10 8 10 12 10"] },
  ],
  kit: { volume: 0.58, patterns: ["k:4 r:2 t:2 k:4 t:4", "k:3 k:3 s:2 k:2 t:2 s:4", "k:2 k:2 s:4 k:2 k:2 s:4", "k:3 k s:4 k:3 k s:4", "k:4 r:2 t:2 k:4 t:4", "k:2 k:2 s:4 k:2 k:2 s:4", "k:3 k s:4 k:2 k:2 s:4"], fill: "k:4 s:4 t:2 t:2 s s s s" },
  hat: { volume: 0.26, patterns: ["r:12 o:4", "r:2 h:2", "h:2", "h:2 h h", "r:2 h:2", "h:2 h h", "o:2 h:2"] },
});

const counterMelody = { ...VOICES.flute, volume: 0.23, notes: [
  ...Array(24).fill(rest),
  "r:4 F#6:4 E6:4 D6:4", "B5:4 D6:4 B5:4 G5:4", "A5:4 B5:4 D6:8", "C#6:4 B5:4 A5:8",
  "F#6:4 A6:4 G6:4 E6:4", "D6:4 G6:4 B6:4 A6:4", "G6:4 E6:4 E6:4 F#6:4", "A6:8 E6:4 r:4",
].join(" | ") };

export const FINAL_BATTLE_SONG = { ...battle, tracks: [...battle.tracks, counterMelody] };
