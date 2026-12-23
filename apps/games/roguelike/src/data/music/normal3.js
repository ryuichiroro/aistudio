// 1 階の新しい景色の BGM 4 曲（GD 242 章）。制作者りゅうの依頼で作った曲（docs/ASSETS.md）。音符は変えない（test/first-floor-themes.test.js が照合する）。
// 1 ステップ = 16 分音符、1 小節 = 16 ステップ。一覧 NORMAL_SONGS は normal.js。伴奏は和音の進行から作る（arrange.js・backing.js）。
import { compose } from "./arrange.js";
import { BACKING } from "./backing.js";

/** @typedef {import("@kit/sound").Song} Song */

/** 宝石箱の階段（変ロ長調。気品のある宮廷ふうの探索曲） @type {Song} */
const jewelbox = compose({
  bpm: 118,
  chords: "Bb | Gm | Eb | F7 | Bb | D7 | Gm | Cm F7 | Eb | F | Dm | Gm | Cm | F7 | Eb | F7",
  lead: {
    voice: "flute", volume: 0.48,
    notes: "F5:4 D5:2 Eb5:2 F5:4 Bb5:4 | A5:3 G5 D5:4 G5:6 F5:2 | Eb5:4 G5:2 F5:2 Eb5:4 Bb4:4 | C5:4 Eb5:2 D5:2 C5:4 A4:4 | "
      + "F5:4 D5:2 Eb5:2 F5:4 Bb5:4 | A5:4 F#5:2 G5:2 A5:4 C6:4 | Bb5:6 A5:2 G5:4 D5:4 | Eb5:2 F5:2 G5:4 F5:4 A4:4 | "
      + "G5:6 F5:2 Eb5:4 G5:4 | A5:6 G5:2 F5:4 C6:4 | D6:6 C6:2 A5:4 F5:4 | Bb5:4 A5:2 G5:2 D5:8 | "
      + "Eb5:2 G5:2 C6:4 Bb5:4 G5:4 | A5:6 G5:2 Eb5:4 C5:4 | G5:4 Bb5:4 Eb6:4 D6:4 | C6:6 A5:2 F5:4 r:4",
  },
  ...BACKING.court,
});

/** 黄金の鉱脈（ホ短調。太鼓と低い刻みで進む、狩りと探検の曲） @type {Song} */
const goldvein = compose({
  bpm: 140,
  chords: "Em | Em | C | D | Em | G | Am | B7 | C | D | Em | Em | Am | C | D | B7",
  lead: {
    voice: "brass", volume: 0.42,
    notes: "B4:2 E5:4 D5:2 E5:4 G5:4 | F#5:3 E5:3 D5:2 B4:8 | C5:2 E5:4 G5:2 A5:4 G5:4 | F#5:3 G5:3 A5:2 D5:8 | "
      + "B4:2 E5:4 D5:2 E5:4 G5:4 | D5:3 G5:3 A5:2 B5:8 | C6:2 B5:2 A5:4 E5:4 A5:4 | F#5:4 D#5:4 B4:4 r:4 | "
      + "G5:6 E5:2 C5:4 G5:4 | A5:6 F#5:2 D5:4 A5:4 | B5:6 C6:2 B5:4 G5:4 | E5:4 F#5:4 G5:8 | "
      + "C6:6 B5:2 A5:4 E5:4 | G5:4 A5:4 C6:4 E6:4 | D6:6 C6:2 A5:4 F#5:4 | B5:6 A5:2 F#5:4 D#5:4",
  },
  ...BACKING.hunt,
});

/** ヤシの木かげ（イ長調。弦をはじく伴奏にのって笛が踊る、カントリーふうの曲） @type {Song} */
const palmshade = compose({
  bpm: 122,
  chords: "A | A | D | E | A | F#m | D E | A | D | A | Bm | E | F#m | D | A E | E7",
  lead: {
    voice: "reed", volume: 0.46,
    notes: "E5:2 C#5 D5 E5:2 A5:2 B5 A5 F#5 E5 C#5:4 | E5:2 C#5 D5 E5:2 F#5 E5 D5 C#5 B4:2 A4:4 | F#5:2 D5 E5 F#5:2 A5:2 B5:2 A5 F#5 D5:4 | E5 F#5 G#5:2 B5:2 A5 G#5 F#5:2 G#5:2 E5:4 | "
      + "E5:2 C#5 D5 E5:2 A5:2 B5 A5 F#5 E5 C#5:4 | C#6:2 B5 A5 F#5:2 A5:2 C#5 D5 F#5 A5 F#5:4 | D5 E5 F#5 A5 D6:2 C#6 B5 G#5 A5 B5:2 E5:4 | C#6 B5 A5 F#5 E5:2 C#5:2 A5:8 | "
      + "F#5:3 A5:3 D6:2 C#6:2 B5:2 A5:4 | C#6:3 A5:3 E5:2 C#5:2 D5:2 E5:4 | D5:3 F#5:3 B5:2 A5:2 F#5:2 D5:4 | E5:3 G#5:3 B5:2 E6:8 | "
      + "C#6:3 A5:3 F#5:2 A5:2 B5:2 C#6:4 | D6:3 B5:3 A5:2 F#5:2 A5:2 D5:4 | C#5 E5 A5 C#6 B5:2 A5:2 G#5 A5 B5 C#6 B5:4 | E5 F#5 G#5 B5 D6:2 C#6 B5 G#5:4 r:4",
  },
  ...BACKING.reel,
});

/** 珊瑚のさざ波（ハ長調。3・3・2 のゆれにのる、船出を思わせる明るい曲） @type {Song} */
const coralwave = compose({
  bpm: 112,
  chords: "C | Am | F | G | C | Em | F G | C | Am | Em | F | C | Dm | G | F | G7",
  lead: {
    voice: "flute", volume: 0.5,
    notes: "G4:3 C5:3 E5:2 D5:3 C5:3 G4:2 | A4:3 C5:3 E5:2 A5:8 | A5:3 G5:3 F5:2 C5:4 F5:4 | E5:3 D5:3 B4:2 D5:8 | "
      + "G4:3 C5:3 E5:2 D5:3 C5:3 G4:2 | B4:3 E5:3 G5:2 B5:8 | A5:3 F5:3 A5:2 B5:3 G5:3 D5:2 | E5:3 D5:3 G5:2 C5:8 | "
      + "C6:6 B5:2 A5:4 E5:4 | B5:6 A5:2 G5:4 E5:4 | A5:6 G5:2 F5:4 A5:4 | G5:3 E5:3 C5:2 E5:8 | "
      + "F5:3 A5:3 D6:2 C6:4 A5:4 | B5:3 G5:3 D5:2 G5:8 | A5:3 C6:3 F5:2 A5:4 C6:4 | B5:6 D6:2 G5:4 r:4",
  },
  ...BACKING.island,
});

/** 1 階の新しい景色の曲（名前 → 曲） @type {Readonly<Record<string, Song>>} */
export const FIRST_FLOOR_SONGS = Object.freeze({ jewelbox, goldvein, palmshade, coralwave });
