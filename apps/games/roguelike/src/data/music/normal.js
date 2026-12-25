import { compose } from "./arrange.js";
import { BACKING } from "./backing.js";
import { MORE_NORMAL_SONGS } from "./normal2.js";
import { FIRST_FLOOR_SONGS } from "./normal3.js";
import { LAST_FLOOR_SONGS } from "./normal4.js";

// 通常の BGM（足した 5 曲は normal2.js、1 階の 4 曲は normal3.js）。この 9 曲（オリジナル。P19 で 2 曲を足し、景色ごとに 1 曲を割り当てた。何階も出る 3 景色に 2 曲目を足し、階ごとに交互に流す）。
// 1 ステップ = 16 分音符、1 小節 = 16 ステップ。16 小節 = 主題・主題のくり返し（終わり方を変える）・中間部 8 小節（GD 168 章）。伴奏は和音の進行から作る（arrange.js・backing.js）。

/** @typedef {import("@kit/sound").Song} Song */

/** 石の回廊（イ短調、歩く速さ） @type {Song} */
const corridor = compose({
  bpm: 132,
  chords: "Am G | Am F | C E | Am | Am G | Am F | C E | Am | F | G | C | Am | Dm | Am | Dm E | E",
  lead: {
    voice: "reed", volume: 0.5,
    notes: "A4:2 C5:2 E5:4 D5:2 C5:2 B4:4 | C5:2 E5:2 A5:4 G5:2 E5:2 F5:4 | E5:2 D5:2 C5:4 B4:2 A4:2 G#4:4 | A4:4 E4:4 A4:8 | "
      + "A4:2 C5:2 E5:4 D5:2 C5:2 B4:4 | C5:2 E5:2 A5:4 G5:2 E5:2 F5:4 | E5:2 D5:2 C5:4 B4:2 A4:2 G#4:4 | E5:2 D5:2 C5:2 B4:2 A4:8 | "
      + "A5:6 G5:2 F5:4 C5:4 | B4:2 D5:2 G5:4 F5:2 E5:2 D5:4 | E5:6 F5:2 G5:4 E5:4 | C5:2 B4:2 A4:4 E5:8 | "
      + "F5:6 E5:2 D5:4 A4:4 | C5:2 D5:2 E5:4 C5:4 A4:4 | D5:4 F5:4 E5:4 G#5:4 | B5:4 G#5:2 E5:2 B4:4 r:4",
  },
  ...BACKING.walk,
});

/** 地下の泉（ニ長調。水のような分散和音の上を、明るい旋律が駆け上がる旅立ちの曲。GD 266 章） @type {Song} */
const spring = compose({
  bpm: 138,
  chords: "D | A | Bm | G | D | A | G A | D | Bm | G | D | A | G | A | Bm G | A",
  lead: {
    voice: "reed", volume: 0.46,
    notes: "D5:3 E5 F#5:2 A5:6 G5:2 F#5:2 | E5:3 F#5 E5:2 C#5:2 A4:4 C#5:2 E5:2 | D5:3 E5 F#5:2 B5:6 A5:2 F#5:2 | G5:4 B5:2 D6:6 C#6:2 B5:2 | "
      + "A5:3 B5 A5:2 F#5:2 D6:4 A5:4 | C#6:3 B5 A5:2 E5:2 A5:4 C#6:4 | B5:2 A5:2 G5:2 B5:2 C#6:2 B5:2 A5:2 C#6:2 | D6:6 A5:2 F#5:4 r:4 | "
      + "F#5:6 G5:2 F#5:4 D5:4 | B5:6 A5:2 G5:4 D5:4 | A5:4 F#5:2 A5:2 D6:6 C#6:2 | C#6:4 B5:2 A5:2 E5:8 | "
      + "G5:2 A5:2 B5:4 D6:6 B5:2 | A5:2 B5:2 C#6:4 E6:6 C#6:2 | D6:4 B5:2 F#5:2 G5:2 A5:2 B5:2 D6:2 | C#6:4 A5:2 E5:2 C#5:2 E5:2 A4:4",
  },
  ...BACKING.stream,
});

/** 風の抜け道（ホ短調、軽快） @type {Song} */
const draft = compose({
  bpm: 148,
  chords: "Em C | Em Am | Am D | Em | Em C | Em Am | Am D | Em | C | D | G | Em | C | D | Am | B",
  lead: {
    voice: "reed", volume: 0.46,
    notes: "E5 r E5 G5 r B5:2 A5 G5:2 F#5 E5:3 D5:2 | E5 r E5 G5 r B5:2 D6 C6:2 B5 A5:3 B5:2 | C6:2 B5:2 A5:2 G5:2 F#5:2 G5:2 A5:4 | B5:2 G5:2 E5:4 E5:8 | "
      + "E5 r E5 G5 r B5:2 A5 G5:2 F#5 E5:3 D5:2 | E5 r E5 G5 r B5:2 D6 C6:2 B5 A5:3 B5:2 | C6:2 B5:2 A5:2 G5:2 F#5:2 G5:2 A5:4 | B5:2 D6:2 B5:2 G5:2 E5:4 r:4 | "
      + "G5:6 E5:2 G5:4 C6:4 | A5:6 F#5:2 D5:8 | B5:6 A5:2 G5:4 D5:4 | E5:2 F#5:2 G5:4 B5:8 | "
      + "C6:6 B5:2 A5:2 G5:2 E5:4 | F#5:2 G5:2 A5:4 D6:8 | C6:4 A5:4 E5:4 C5:4 | D#5:4 F#5:4 B5:6 r:2",
  },
  ...BACKING.run,
});

/** 眠る遺跡（嬰ヘ調のドリア旋法。古いオルゴールと笛だけで静かに目を覚まし、3・3・2 のリズムにのって大きく開く。GD 268 章） @type {Song} */
const ruins = compose({
  bpm: 120,
  chords: "F#m | B | F#m | E | F#m | B | A E | F#m | D | E | C#m | F#m | D | E | B | C#7",
  lead: {
    voice: "pipe", volume: 0.44,
    notes: "r:2 C#5:2 F#5:3 G#5 A5:4 G#5:2 F#5:2 | D#5:6 F#5:2 B4:8 | r:2 C#5:2 F#5:3 G#5 A5:2 B5:2 C#6:4 | B5:6 G#5:2 E5:8 | "
      + "C#6:3 B5:3 A5:2 F#5:3 A5:3 C#6:2 | D#6:3 C#6:3 B5:2 F#5:8 | E5:3 A5:3 C#6:2 B5:3 G#5:3 E5:2 | F#5:10 r:2 C#5:2 E5:2 | "
      + "F#5:6 A5:2 D6:8 | E6:6 D6:2 B5:4 G#5:4 | C#6:6 B5:2 G#5:4 E5:4 | F#5:3 G#5:3 A5:2 C#6:8 | "
      + "D6:3 C#6:3 A5:2 F#5:3 A5:3 D6:2 | E6:3 D6:3 B5:2 G#5:3 B5:3 E6:2 | D#6:6 C#6:2 B5:4 F#5:4 | C#6:4 B5:2 G#5:2 F5:4 r:4",
  },
  ...BACKING.relic,
});

/** 水晶のきらめき（ロ短調、澄んだ分散和音） @type {Song} */
const crystal = compose({
  bpm: 126,
  chords: "Bm | G | Em | F#7 | Bm | G | Em | F#7 | G | A | Bm | F#m | G | A | Em | F#7",
  lead: {
    voice: "flute", volume: 0.46,
    notes: "F#5:6 E5:2 D5:4 B4:4 | B4:4 D5:4 G5:8 | G5:6 F#5:2 E5:4 B4:4 | C#5:4 E5:4 F#5:8 | "
      + "F#5:6 E5:2 D5:4 B4:4 | B4:4 D5:4 G5:8 | G5:6 F#5:2 E5:4 B4:4 | C#6:6 A#5:2 F#5:8 | "
      + "B5:8 A5:4 G5:4 | A5:6 C#6:2 E5:8 | D6:6 C#6:2 B5:4 F#5:4 | A5:8 C#5:4 F#5:4 | "
      + "G5:4 B5:4 D6:8 | C#6:6 B5:2 A5:4 E5:4 | G5:4 E5:4 B5:6 A5:2 | A#5:6 C#6:2 F#5:4 r:4",
  },
  ...BACKING.glass,
});

/** 灼ける裂け目（ハ短調、速く激しい） @type {Song} */
const ember = compose({
  bpm: 166,
  chords: "Cm G | Fm G | Cm Fm | Cm G | Cm G | Fm G | Cm Fm | G Cm | Ab | Bb | Cm | Cm | Fm | Cm | Ab | G",
  lead: {
    voice: "brass", volume: 0.42,
    notes: "C5:2 Eb5 C5 G5:2 F5 Eb5 D5:2 Eb5 F5 G5:4 | Ab5:2 G5 F5 Eb5:2 D5 C5 B4:2 C5 D5 G4:4 | C5:2 Eb5 C5 G5:2 Ab5 G5 F5:2 Eb5 D5 C5:4 | Eb5 D5 C5 B4 C5 D5 Eb5 F5 G5:4 G4:4 | "
      + "C5:2 Eb5 C5 G5:2 F5 Eb5 D5:2 Eb5 F5 G5:4 | Ab5:2 G5 F5 Eb5:2 D5 C5 B4:2 C5 D5 G4:4 | C5:2 Eb5 C5 G5:2 Ab5 G5 F5:2 Eb5 D5 C5:4 | D5 C5 B4 C5 D5:2 G5:2 C5:4 r:4 | "
      + "C6:6 Bb5:2 Ab5:4 Eb5:4 | D6:6 C6:2 Bb5:4 F5:4 | Eb6:6 D6:2 C6:4 G5:4 | G5:2 Ab5:2 G5:2 F5:2 Eb5:4 C5:4 | "
      + "Ab5:6 G5:2 F5:4 C5:4 | Eb5:2 F5:2 G5:4 C6:8 | C6:2 Bb5:2 Ab5:4 F5:2 Eb5:2 Ab5:4 | B5:4 D6:4 G5:6 r:2",
  },
  ...BACKING.battle,
});

/** 木漏れ日の小径（ト長調、明るく歩く。苔むす洞の 2 曲目） @type {Song} */
const grove = compose({
  bpm: 126,
  chords: "G | C D | G C | D G | G | C D | G C | D G | Em | Bm | C | G | Em | Am | C | D",
  lead: {
    voice: "reed", volume: 0.48,
    notes: "G4:2 B4:2 D5:4 E5:2 D5:2 B4:4 | C5:2 E5:2 G5:4 F#5:2 E5:2 D5:4 | B4:2 D5:2 G5:4 A5:2 G5:2 E5:4 | D5:4 F#5:4 G5:8 | "
      + "G4:2 B4:2 D5:4 E5:2 D5:2 B4:4 | C5:2 E5:2 G5:4 F#5:2 E5:2 D5:4 | B4:2 D5:2 G5:4 A5:2 G5:2 E5:4 | D5:2 E5:2 F#5:4 G5:8 | "
      + "G5:6 F#5:2 E5:4 B4:4 | D5:4 F#5:4 B5:6 A5:2 | G5:4 E5:4 C5:4 E5:4 | D5:8 B4:4 D5:4 | "
      + "E5:2 F#5:2 G5:4 B5:8 | C6:6 B5:2 A5:4 E5:4 | E5:4 G5:4 C6:4 G5:4 | A5:6 F#5:2 D5:4 r:4",
  },
  ...BACKING.walk,
});

/** 満ち引きの間（ホ短調、寄せては返す波。沈みの遺跡の 2 曲目） @type {Song} */
const tide = compose({
  bpm: 114,
  chords: "Em | C G | Em G | B Em | Em | C G | Em G | B Em | G | D | Am | Em | C | D | Am | B",
  lead: {
    voice: "reed", volume: 0.46,
    notes: "E5:4 G5:2 F#5:2 E5:4 B4:4 | C5:4 D5:2 E5:2 D5:4 r:4 | E5:4 G5:2 A5:2 B5:4 A5:2 G5:2 | F#5:4 D#5:4 E5:8 | "
      + "E5:4 G5:2 F#5:2 E5:4 B4:4 | C5:4 D5:2 E5:2 D5:4 r:4 | E5:4 G5:2 A5:2 B5:4 A5:2 G5:2 | F#5:4 B4:4 E5:8 | "
      + "B5:6 A5:2 G5:4 D5:4 | F#5:6 E5:2 D5:4 A5:4 | C6:6 B5:2 A5:4 E5:4 | G5:4 F#5:4 E5:8 | "
      + "E5:4 G5:4 C6:6 B5:2 | A5:6 G5:2 F#5:4 D5:4 | E5:4 A5:4 C5:4 E5:4 | D#5:6 F#5:2 B4:4 r:4",
  },
  ...BACKING.calm,
});

/** きらめく鉱脈（ロ短調、細かな分散和音。水晶の坑道の 2 曲目） @type {Song} */
const glimmer = compose({
  bpm: 138,
  chords: "Bm G | A F#m | G Em | F#7 | Bm G | A F#m | G Em | F#7 Bm | G | A | F#m | Bm | G | A | Em | F#7",
  lead: {
    voice: "reed", volume: 0.44,
    notes: "B4 D5 F#5 B5 A5 F#5 D5 F#5 G5:2 F#5:2 E5:2 D5:2 | A4 C#5 E5 A5 G5 E5 C#5 E5 F#5:4 r:4 | G4 B4 D5 G5 F#5 D5 B4 D5 E5:2 D5:2 C#5:2 B4:2 | F#4:2 A#4:2 C#5:2 E5:2 F#5:8 | "
      + "B4 D5 F#5 B5 A5 F#5 D5 F#5 G5:2 F#5:2 E5:2 D5:2 | A4 C#5 E5 A5 G5 E5 C#5 E5 F#5:4 r:4 | G4 B4 D5 G5 F#5 D5 B4 D5 E5:2 D5:2 C#5:2 B4:2 | F#5:2 E5:2 C#5:2 A#4:2 B4:8 | "
      + "D6:6 C#6:2 B5:4 G5:4 | C#6:6 B5:2 A5:4 E5:4 | A5:4 F#5:4 C#6:8 | B5:2 C#6:2 D6:4 F#5:8 | "
      + "B4 D5 G5 B5 D6:4 B5:4 G5:4 | A4 C#5 E5 A5 C#6:4 A5:4 E5:4 | G5:4 B5:4 E6:6 D6:2 | C#6:4 A#5:4 F#5:4 r:4",
  },
  ...BACKING.spark,
});

/** 通常の階の曲（名前 → 曲）。どの景色でどれを流すかは景色の song と songs（data/themes） @type {Readonly<Record<string, Song>>} */
export const NORMAL_SONGS = Object.freeze({ corridor, spring, draft, ruins, crystal, ember, grove, tide, glimmer, ...MORE_NORMAL_SONGS, ...FIRST_FLOOR_SONGS, ...LAST_FLOOR_SONGS });
