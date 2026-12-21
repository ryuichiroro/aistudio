import { compose } from "./arrange.js";

export const TITLE_MELODY = Object.freeze([
  "D5:2 E5:2 A5:6 G5:2 E5:4",
  "D5:4 B4:2 D5:2 G5:6 E5:2",
  "F#5:4 D5:2 B4:2 C#5:2 D5:2 F#5:4",
  "E5:4 C#5:4 A4:6 r:2",
]);
export const TITLE_CHORDS = Object.freeze(["D", "G", "Bm", "A7"]);

/** タイトル画面の行進曲。冒頭の 4 小節は最終決戦のアレンジでも使う。 */
export const TITLE_SONG = compose({
  bpm: 112,
  chords: [...TITLE_CHORDS, "D", "Em7", "G A7", "D", "Bm", "G", "Em7", "A7", "D", "G", "Em7 A7", "D A7"].join(" | "),
  lead: { voice: "flute", volume: 0.49, notes: [
    ...TITLE_MELODY,
    TITLE_MELODY[0], "B4:4 E5:4 G5:4 B5:4", "A5:4 G5:4 E5:4 C#5:4", "D5:10 r:6",
    "F#5:6 A5:2 B5:4 A5:4", "G5:6 F#5:2 D5:4 B4:4", "E5:4 G5:4 B5:6 G5:2", "E5:4 C#5:4 A4:4 r:4",
    TITLE_MELODY[0], TITLE_MELODY[1], "B4:2 D5:2 E5:4 C#5:6 A4:2", "D5:8 r:8",
  ].join(" | ") },
  parts: [
    { voice: "bass", volume: 0.62, oct: 2, patterns: ["1:4 r:4 5:4 r:4", "1:4 r:4 5:4 8:4", "1:4 5:4 8:4 5:4", "1:4 r:4 5:4 r:4"] },
    { voice: "harp", volume: 0.28, oct: 3, patterns: ["r:2 5:2 10:2 8:2 r:2 5:2 12:2 8:2", "r:2 5:2 8:2 10:2 12:2 10:2 8:2 5:2", "1:2 5:2 8:2 10:2 12:2 10:2 8:2 5:2", "r:2 5:2 10:2 8:2 r:2 5:2 12:2 8:2"] },
    { voice: "bell", volume: 0.17, oct: 4, patterns: ["r:12 5:4", "r:12 10:4", "r:4 5:4 r:4 10:4", "r:12 5:4"] },
  ],
  kit: { volume: 0.18, patterns: ["r:4 s:4 r:4 s:4", "r:4 s:4 r:4 s:4", "k:4 s:4 r:4 s:4", "r:4 s:4 r:4 s:4"] },
});
