// 探索中に長く流れる 3 曲（オリジナル。GD 270 章）。拍子・主役の楽器・組み立てを曲ごとに変え、伴奏の型（backing.js）は使わない。
// 1 ステップ = 16 分音符。「|」は曲の拍子の小節。太鼓の c は手拍子、p は手太鼓の高い音、b は心音。灼ける裂け目は normal.js、砂の蜃気楼は normal2.js、大物の影は boss.js の一覧に入る。
import { lay, runs } from "./arrange.js";

/** @typedef {import("@kit/sound").Song} Song */

const RIFT = "C#m C#m C#m C#m C#m C#m Bm C#m A C#m Bm G# C#m C#m C#m C#m A D E D A Bm F#m G# C#m D C#m D".split(" ");
/** 灼ける裂け目（8 分の 7 拍子を 2・2・3 で刻む。嬰ハ調のフリギア。太鼓が主役で、左右に火の粉がはじける。太鼓だけ 4・短い呼び声 8・太鼓の掛け合い 4・山場 8・余熱 4 小節） @type {Song} */
export const ember = {
  bpm: 160,
  tracks: [
    { wave: "sawtooth", cutoff: 3200, attack: 0.01, decay: 0.25, sustain: 0.65, release: 0.1, vibrato: 7, detune: 7, echo: 0.2, pan: -0.05, volume: 0.37,
      notes: "r:14 | r:14 | r:14 | r:14 | C#5:4 D5:4 G#5:6 | r:14 | C#5:4 D5:4 E5:2 D5:2 B4:2 | C#5:8 r:6 | "
        + "E5:4 F#5:4 A5:6 | G#5:4 E5:4 F#5:2 E5:2 D5:2 | F#5:4 D5:4 C#5:2 D5:2 B4:2 | G#4:8 r:6 | r:14 | r:14 | r:14 | r:14 | "
        + "G#5:4 A5:4 C#6:6 | B5:4 A5:4 G#5:2 A5:2 F#5:2 | G#5:4 E5:4 B5:6 | A5:4 F#5:4 D5:2 E5:2 F#5:2 | C#6:4 D6:4 E6:6 | D6:4 B5:4 F#5:2 B5:2 D6:2 | C#6:4 A5:4 G#5:2 F#5:2 E5:2 | D#6:4 C6:4 G#5:6 | "
        + "C#5:4 D5:4 C#5:6 | r:14 | C#5:4 D5:4 B4:6 | r:14" },
    { wave: "drum", volume: 0.76, echo: 0.1, notes: [
      ...runs([3, "k:4 t:4 k:2 t t t:2"], [1, "k:4 t:4 t t t t t:2"], [3, "k:2 t t t:4 k:2 t:2 t:2"], [1, "k:4 k:4 t t t t k:2"], [3, "k:2 t t t:4 k:2 t:2 s:2"], [1, "k:2 t t k:2 t t s s t t k:2"]),
      "k:2 k:2 r:10", "r:8 t t t t k:2", "k:2 k:2 r:4 k:2 k:2 k:2", "s s t t s s t t s s t t k:2",
      ...runs([3, "k:2 t t k:2 t t s:2 t t t t"], [1, "k:2 t t s:2 t t k:2 s s s s"], [3, "k:2 t t k:2 t t s:2 t t t t"], [1, "k:4 k:4 s s t t t t"], [3, "k:4 t:4 k:6"], [1, "k:4 t:4 t t t t t t"])].join(" | ") },
    { wave: "drum", volume: 0.51, echo: 0.15, pan: 0.32, notes: [
      ...runs([4, "r:2 p:2 r:2 p:2 r:2 p:4"], [8, "r:2 p p r:2 p p r:2 p p p:2"]),
      "r:4 p p p p p p p p p:2", "p p p p p p p:2 r:6", "r:4 p p p p r:6", "p:2 p:2 p:2 p:2 p p p p p:2",
      ...runs([8, "p p:2 p p p:2 p p p p:2 p p"], [4, "r:6 p:2 r:4 p:2"])].join(" | ") },
    { wave: "drum", volume: 0.37, pan: -0.2, notes: runs([4, "r:8 o:6"], [8, "h:2 h:2 h:2 h:2 o:6"], [4, "o:14"], [8, "h h h:2 h h h:2 o:2 h:2 h:2"], [4, "r:8 o:6"]).join(" | ") },
    { wave: "triangle", attack: 0.001, decay: 0.07, sustain: 0.03, release: 0.12, echo: 0.4, pan: 0.6, volume: 0.29, notes: [
      ...runs([4, "r:3 C#7 G#6 r:5 D7 r:3"]), ...Array(4).fill(["r G#6 C#7 E7 r:4 B6 r C#7 D7 r:2", "C#7 r E7 D7 C#7 r:3 G#6 B6 C#7 r:3"]).flat(),
      ...runs([4, "G#6 r A6 r B6 C#7 r D7 r E7 F#7 E7 D7 C#7"]), ...Array(4).fill(["C#7 r E7 D7 C#7 r:3 G#6 B6 C#7 r:3", "r A6 D7 F#7 r D7 A6 r:3 B6 D7 F#7 r"]).flat(), ...runs([4, "r:3 C#7 G#6 r:5 D7 r:3"])].join(" | ") },
    { wave: "triangle", attack: 0.001, decay: 0.09, sustain: 0.03, release: 0.14, echo: 0.4, pan: -0.6, volume: 0.32, notes: [
      ...runs([4, "r:6 G#5 C#6 r:2 E6 r:3"]), ...Array(4).fill(["r:2 C#6 r:3 G#6 E6 r:4 D6 r", "E6 r C#6 r:5 B5 D6 r:4"]).flat(),
      ...runs([4, "r E6 r D6 r:2 C#6 r B5 r:2 C#6 D6 E6"]), ...Array(4).fill(["r E6 C#6 r:3 G#6 E6 C#6 r:3 D6 E6", "D6 r:3 F#6 D6 r:2 A6 F#6 r:3 D6"]).flat(), ...runs([4, "r:6 G#5 C#6 r:2 E6 r:3"])].join(" | ") },
    { wave: "sawtooth", cutoff: 850, attack: 0.003, decay: 0.16, sustain: 0.5, release: 0.04, volume: 0.81, notes: lay(RIFT, runs([4, "r:14"], [8, "1:2 1 1 1:2 5 8 1:2 1:2 8:2"], [4, "r:14"], [8, "1 1 8 1 1 1 8 1 1:2 8:2 5:2"], [4, "1:14"]), 2) },
    { wave: "sawtooth", cutoff: 1500, attack: 0.05, decay: 0.4, sustain: 0.7, release: 0.2, detune: 10, echo: 0.2, pan: 0.2, volume: 0.16, notes: lay(RIFT, runs([4, "r:14"], [8, "5:14"], [4, "1:14"], [8, "8:8 5:6"], [4, "5:14"]), 3) },
  ],
};

/** 大物の影（4 分の 4 拍子、とても遅い。旋律はほとんどなく、心音と長い間、近づいてくる足音だけ。イの低い音を土台に、変ロと変ホがにごる。ニ短調の「牙の間合い」で一気に解ける） @type {Song} */
export const nushiAlarm = {
  bpm: 64,
  tracks: [
    { wave: "sawtooth", cutoff: 900, attack: 0.35, decay: 0.8, sustain: 0.6, release: 0.7, vibrato: 14, detune: 6, echo: 0.45, pan: 0.15, volume: 0.45,
      notes: "r:16 | r:16 | r:16 | r:4 A3:5 Bb3:7 | r:16 | r:16 | r:16 | r:4 Eb4:9 r:3 | r:16 | r:16 | r:2 Bb3:6 A3:8 | r:16" },
    { wave: "drum", volume: 0.66, notes: "b:2 b:14 | b:2 b:6 b:2 b:6 | b:2 b:14 | b:2 b:6 b:2 b:6 | b:2 b:14 | b:2 b:6 b:2 b:6 | b:2 b:6 b:2 b:6 | b:2 b:14 | "
      + "b:2 b:6 b:2 b:6 | b:2 b:4 b:2 b:4 b:2 b:2 | b:2 b:4 b:2 b:4 b:2 b:2 | b:16" },
    { wave: "drum", volume: 0.25, echo: 0.6, pan: -0.45, notes: "r:16 | r:12 t:4 | r:16 | r:16 | r:12 t:4 | r:16 | r:4 t:8 t:4 | r:16 | r:12 t:4 | r:4 t:8 t:4 | r:4 t:6 t:6 | r:16" },
    { wave: "sawtooth", cutoff: 420, attack: 0.9, decay: 1.5, sustain: 0.75, release: 0.9, detune: 8, volume: 0.66,
      notes: "A1:10 r:6 | A1:12 r:4 | A1:10 r:6 | A1:12 r:4 | Bb1:10 r:6 | Bb1:12 r:4 | A1:10 r:6 | A1:12 r:4 | A1:16 | Bb1:16 | Bb1:8 A1:8 | A1:10 r:6" },
    { wave: "sawtooth", cutoff: 750, attack: 1.2, decay: 1.5, sustain: 0.7, release: 1, detune: 13, echo: 0.3, pan: -0.3, volume: 0.25,
      notes: "r:16 | E3:14 r:2 | r:16 | Eb3:14 r:2 | r:16 | F3:14 r:2 | E3:14 r:2 | r:16 | Eb3:16 | E3:16 | F3:8 E3:8 | r:16" },
    { wave: "sine", attack: 0.01, decay: 0.7, sustain: 0.05, release: 0.8, echo: 0.7, pan: 0.5, volume: 0.14,
      notes: "r:10 E5:6 | r:16 | r:6 Bb5:10 | r:16 | r:10 F5:6 | r:16 | r:16 | r:12 A5:4 | r:16 | r:6 Bb5:10 | r:16 | r:10 Eb5:6" },
  ],
};

const DUNE = "E E E E E E F E E Am F E E E E E Am G F E Am F E E E F E E".split(" ");
/** 砂の蜃気楼（8 分の 6 拍子。ホ調の、半音と増 2 度のある旋法。手拍子と手太鼓の輪に、揺れる笛が絡む踊り。輪 4・笛の歌 8・輪と合いの手 4・高い歌を 2 本の笛で 8・ゆらめき 4 小節） @type {Song} */
export const mirage = {
  bpm: 150,
  tracks: [
    { wave: "triangle", cutoff: 5200, attack: 0.025, decay: 0.3, sustain: 0.8, release: 0.12, vibrato: 26, detune: 5, echo: 0.32, pan: -0.08, volume: 0.47,
      notes: "r:12 | r:12 | r:12 | r:10 G#5 A5 | B5:6 C6 B5 A5:4 | G#5:4 A5:2 B5:6 | A5:3 G#5 F5:2 G#5:4 A5:2 | E5:10 r:2 | "
        + "E5:2 G#5:2 A5:2 B5:4 D6:2 | C6:4 B5:2 A5:3 B5 C6:2 | A5:2 B5 A5 G#5:2 F5:4 G#5:2 | E5:8 r:4 | r:12 | r:6 B5 C6 B5 A5 G#5:2 | r:12 | r:6 E6 D6 C6 B5 C6 D6 | "
        + "E6:6 D6:2 C6:2 D6:2 | B5:4 C6:2 D6:6 | C6:2 D6 C6 B5:2 A5:4 C6:2 | B5:4 G#5:2 B5:6 | A5:2 B5:2 C6:2 E6:4 F6:2 | E6:3 F6 E6 D6 C6:4 A5:2 | B5:2 C6 B5 A5:2 G#5:2 F5:2 G#5:2 | E5:8 r:4 | "
        + "B5:12 | A5:4 G#5 A5 F5:4 G#5:2 | E5:12 | r:12" },
    { wave: "sine", attack: 0.04, decay: 0.3, sustain: 0.8, release: 0.15, vibrato: 32, detune: 8, echo: 0.35, pan: 0.4, volume: 0.28,
      notes: runs([12, "r:12"]).join(" | ") + " | E5:12 | r:12 | E5:12 | r:12 | "
        + "C6:6 B5:2 A5:2 B5:2 | G5:4 A5:2 B5:6 | A5:2 B5 A5 G5:2 F5:4 A5:2 | G#5:4 E5:2 G#5:6 | E5:2 G#5:2 A5:2 C6:4 D6:2 | C6:3 D6 C6 B5 A5:4 F5:2 | G#5:2 A5 G#5 F5:2 E5:2 D5:2 E5:2 | B4:8 r:4 | "
        + "r:6 G#5:6 | r:12 | r:6 B5:6 | r:12" },
    { wave: "drum", volume: 0.53, echo: 0.08, notes: runs([3, "k:4 p:2 k:2 p:2 p:2"], [1, "k:2 p p p:2 k:2 p p p p"], [7, "k:4 p:2 k:2 p:2 p p"], [1, "p p p p k:2 p p p p k:2"],
      [1, "k:2 p p p:2 k:2 k:2 p p"], [1, "k:4 k:4 p:2 p:2"], [1, "k:2 p p p:2 k:2 k:2 p p"], [1, "k:4 k:4 p p p p"], [7, "k:2 p p p:2 k:2 k:2 p p"], [1, "p p p p k:2 p p p p k:2"], [3, "k:4 p:2 k:2 p:2 p:2"], [1, "k:2 p p k:2 p p p p p p"]).join(" | ") },
    { wave: "drum", volume: 0.43, echo: 0.1, pan: -0.4, notes: runs([4, "r:4 c:2 r:4 c:2"], [8, "r:4 c:2 r:4 c:2"], [4, "c:4 c:4 c:4"], [8, "r:4 c:2 r:4 c:2"], [4, "r:4 c:2 r:4 c:2"]).join(" | ") },
    { wave: "drum", volume: 0.34, echo: 0.1, pan: 0.45, notes: runs([2, "r:12"], [2, "r:2 c:4 r:2 c:2 c:2"], [8, "r:12"], [4, "r:2 c:4 c:4 c:2"], [8, "r:2 c:4 r:2 c:2 c:2"], [4, "r:12"]).join(" | ") },
    { wave: "drum", volume: 0.19, pan: 0.15, notes: runs([4, "r:12"], [24, "h:2 h h h:2 h:2 h h h:2"]).join(" | ") },
    { wave: "triangle", cutoff: 2800, attack: 0.002, decay: 0.22, sustain: 0.12, release: 0.12, echo: 0.2, pan: 0.28, volume: 0.39, notes: lay(DUNE, runs([4, "r:12"], [8, "1:4 5:2 8:2 5:2 5:2"], [4, "1:2 8 8 5:2 1:2 8 8 5:2"], [8, "1:2 8 5 10:2 8:2 5 8 3:2"], [4, "1:4 5:2 8:6"]), 3) },
    { wave: "triangle", attack: 0.004, decay: 0.25, sustain: 0.5, release: 0.06, volume: 0.75, notes: lay(DUNE, runs([4, "1:12"], [8, "1:6 1:4 5:2"], [4, "1:4 1:4 5:4"], [8, "1:4 5:2 8:2 5:2 1:2"], [4, "1:12"]), 2) },
  ],
};
