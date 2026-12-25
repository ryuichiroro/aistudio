// あとから足した通常の BGM 5 曲（オリジナル。GD 55 章）。王道 RPG や狩りのゲームの作風（古典ふうの対旋律・分散和音・太鼓の刻み）を参考にした。旋律は書き下ろしで、既存の曲の引用はしない。
// 1 周は 25〜33 秒。1 ステップ = 16 分音符、1 小節（| の間）= 16 ステップ。一覧 NORMAL_SONGS は normal.js。楽器の形は dress で前から順に当てる（GD 168 章）。

import { dress } from "./arrange.js";

/** @typedef {import("@kit/sound").Song} Song */

/** 根の鼓動（根の張る洞。イ短調。弾んで下がる低音の上で 2 つの声が追いかけ合い、9 小節目から長調に開ける迷宮曲。GD 266 章） @type {Song} */
const rootbeat = dress({
  bpm: 134,
  tracks: [
    { wave: "square", volume: 0.5, notes: "A4 r C5 r E5:2 D5 C5 E5:2 A5:4 r:2 | B4 r D5 r G5:2 F5 D5 G5:2 B5:4 r:2 | C5 r F5 r A5:2 G5 F5 A5:2 C6:4 B5:2 | B5:2 G#5:2 E5:2 F5 E5 D5:2 B4:2 E5:4 | "
      + "A4 r C5 r E5:2 D5 C5 A5:2 G5 E5 C6:4 | B5 r G5 r D5:2 E5 F5 G5:2 A5 B5 D6:4 | C6 r A5 r F5:2 G5 A5 C6:2 B5 C6 A5:4 | G#5:2 B5:2 E5:4 E5 r D5 r B4:2 r:2 | "
      + "G5:4 E5:2 G5:2 C6:6 B5:2 | D6:4 B5:2 G5:2 B5:6 A5:2 | A5:4 F5:2 A5:2 C6:4 A5:4 | G5:2 E5:2 C5:2 E5:2 G5:4 r:4 | "
      + "D5 r F5 r A5:2 G5 F5 D5:2 F5:2 A5:4 | C6:4 B5:2 A5:2 E5:2 C5:2 E5:4 | A5 r F5 r C5:2 D5 E5 F5:2 A5:2 B5:4 | G#5:4 E5:2 D5:2 B4:2 G#4:2 r:4" },
    { wave: "triangle", volume: 0.4, notes: "r:2 C4:2 r:2 E4:2 A3 r C4 r E4:2 D4 C4 | r:2 B3:2 r:2 D4:2 B3 r D4 r G4:2 F4 D4 | r:2 A3:2 r:2 C4:2 C4 r F4 r A4:2 G4 F4 | r:2 G#3:2 r:2 B3:2 G#4:2 E4:2 D4:2 B3:2 | "
      + "r:2 C4:2 r:2 E4:2 A3 r C4 r E4:2 D4 C4 | r:2 B3:2 r:2 D4:2 B4 r G4 r D4:2 E4 F4 | r:2 A3:2 r:2 C4:2 C5 r A4 r F4:2 G4 A4 | r:2 G#3:2 r:2 B3:2 G#4:2 B4:2 E4:4 | "
      + "r:2 E4:2 r:2 G4:2 G4:4 E4:2 G4:2 | r:2 D4:2 r:2 G4:2 D5:4 B4:2 G4:2 | r:2 C4:2 r:2 F4:2 A4:4 F4:2 A4:2 | r:2 E4:2 r:2 G4:2 G4:2 E4:2 C4:2 E4:2 | "
      + "r:2 F4:2 r:2 A4:2 D4 r F4 r A4:2 G4 F4 | r:2 C4:2 r:2 E4:2 C5:4 B4:2 A4:2 | r:2 A3:2 r:2 C4:2 F4:2 D4:2 B3:2 D4:2 | r:2 G#3:2 r:2 B3:2 r:2 D4:2 E4:2 G#4:2" },
    { wave: "triangle", volume: 0.86, notes: "A2:2 r A2 E3:2 r:2 C3:2 r C3 A2:2 r:2 | G2:2 r G2 D3:2 r:2 B2:2 r B2 G2:2 r:2 | F2:2 r F2 C3:2 r:2 A2:2 r A2 F2:2 r:2 | E2:2 r E2 B2:2 r:2 G#2:2 r G#2 E2:2 r:2 | "
      + "A2:2 r A2 C3:2 r:2 E3:2 r E3 A2:2 r:2 | G2:2 r G2 B2:2 r:2 D3:2 r D3 G2:2 r:2 | F2:2 r F2 A2:2 r:2 C3:2 r C3 F2:2 r:2 | E2:2 r E2 G#2:2 r:2 B2:2 r B2 E2:2 r:2 | "
      + "C3:2 r C3 E3:2 r:2 G2:2 r G2 C3:2 r:2 | G2:2 r G2 B2:2 r:2 D3:2 r D3 G2:2 r:2 | F2:2 r F2 A2:2 r:2 C3:2 r C3 F2:2 r:2 | C3:2 r C3 G2:2 r:2 E2:2 r E2 C2:2 r:2 | "
      + "D3:2 r D3 A2:2 r:2 F2:2 r F2 D2:2 r:2 | A2:2 r A2 E3:2 r:2 C3:2 r C3 A2:2 r:2 | F2:2 r F2 A2:2 r:2 B2:2 r B2 D3:2 r:2 | E2:2 r E2 B2:2 r:2 G#2:2 r G#2 E2:2 r:2" },
    { wave: "drum", volume: 0.5, notes: "k:2 h:2 s:2 h:2 k:2 h k s:2 h:2 | k:2 h:2 s:2 h:2 k:2 h k s:2 h:2 | k:2 h:2 s:2 h:2 k:2 h k s:2 h:2 | k:2 h:2 s:2 h:2 k:2 h k s:2 h:2 | "
      + "k:2 h k s:2 h:2 k:2 h k s:2 h h | k:2 h k s:2 h:2 k:2 h k s:2 h h | k:2 h k s:2 h:2 k:2 h k s:2 h h | k:2 h:2 s:2 h:2 t:2 t:2 s s s:2 | "
      + "k:2 h:2 s:2 k:2 h:2 k:2 s:2 h h | k:2 h:2 s:2 k:2 h:2 k:2 s:2 h h | k:2 h:2 s:2 k:2 h:2 k:2 s:2 h h | k:2 h:2 s:2 k:2 h:2 k:2 s:2 h h | "
      + "k:2 h k s:2 t:2 k:2 h k s:2 t t | k:2 h k s:2 t:2 k:2 h k s:2 t t | k:2 h k s:2 t:2 k:2 h k s:2 t t | k:2 h:2 s:2 h:2 t:2 t:2 s s s:2" },
  ],
}, ["reed", "harp", "bass", "kit"]);

/** 茸のともしび（茸の灯る窟。ヘ長調。分散和音の伴奏にのる、宮廷の舞曲ふうの軽い足どり） @type {Song} */
const lantern = dress({
  bpm: 130,
  tracks: [
    { wave: "square", volume: 0.46, notes: "C5:2 F5:2 A5:2 G5 F5 G5:2 E5:2 C5:4 | D5:2 F5:2 A5:2 F5 D5 G5:4 D5:4 | Bb5:2 A5:2 G5:2 F5:2 A5:2 F5:2 C5:4 | E5:2 G5:2 C6:2 Bb5 A5 G5:4 r:4 | C5:2 F5:2 A5:2 G5 F5 C6:2 G5:2 E5:4 | D5:2 F5:2 A5:2 D6:2 C#6:4 A5:4 | Bb5:2 D6:2 C6:2 Bb5:2 A5:2 G5:2 E5:4 | F5:4 A5:2 C6:2 F5:4 r:4 | F5 r F5 r A5:4 D5 r D5 r F5:4 | G5 r G5 r Bb5:4 D5 r D5 r G5:4 | E5:2 F5:2 G5:2 Bb5:2 A5:2 G5:2 F5:2 E5:2 | G5:4 E5:4 C5:4 r:4" },
    { wave: "square", volume: 0.17, notes: "A3:2 F4:2 C4:2 F4:2 G3:2 E4:2 C4:2 E4:2 | A3:2 F4:2 D4:2 F4:2 G3:2 D4:2 Bb3:2 D4:2 | F3:2 D4:2 Bb3:2 D4:2 A3:2 F4:2 C4:2 F4:2 | G3:2 E4:2 C4:2 E4:2 G3:2 E4:2 C4:2 E4:2 | A3:2 F4:2 C4:2 F4:2 G3:2 E4:2 C4:2 E4:2 | A3:2 F4:2 D4:2 F4:2 A3:2 E4:2 C#4:2 E4:2 | F3:2 D4:2 Bb3:2 D4:2 G3:2 E4:2 C4:2 E4:2 | A3:2 F4:2 C4:2 F4:2 A3:2 F4:2 C4:2 F4:2 | A3:2 F4:2 D4:2 F4:2 A3:2 F4:2 D4:2 F4:2 | G3:2 D4:2 Bb3:2 D4:2 G3:2 D4:2 Bb3:2 D4:2 | G3:2 E4:2 C4:2 E4:2 G3:2 E4:2 C4:2 E4:2 | G3:2 E4:2 C4:2 E4:2 G3:2 E4:2 C4:2 E4:2" },
    { wave: "triangle", volume: 0.8, notes: "F2:2 r:2 F2:2 r:2 C2:2 r:2 C2:2 r:2 | D2:2 r:2 D2:2 r:2 G2:2 r:2 G2:2 r:2 | Bb1:2 r:2 Bb1:2 r:2 F2:2 r:2 F2:2 r:2 | C2:2 r:2 C2:2 r:2 C2:2 r:2 C2:2 r:2 | F2:2 r:2 F2:2 r:2 C2:2 r:2 C2:2 r:2 | D2:2 r:2 D2:2 r:2 A1:2 r:2 A1:2 r:2 | Bb1:2 r:2 Bb1:2 r:2 C2:2 r:2 C2:2 r:2 | F2:2 r:2 F2:2 r:2 F2:2 r:2 F2:2 r:2 | D2:2 r:2 D2:2 r:2 D2:2 r:2 D2:2 r:2 | G2:2 r:2 G2:2 r:2 G2:2 r:2 G2:2 r:2 | C2:2 r:2 C2:2 r:2 C2:2 r:2 C2:2 r:2 | C2:2 r:2 C2:2 r:2 C2:2 r:2 C2:2 r:2" },
    { wave: "drum", volume: 0.44, notes: "k:2 h:2 s:2 h h k h h:2 s:2 h h" },
  ],
}, ["reed", "harp", "bass", "hat"]);

/** 砂の蜃気楼（砂の神殿。ニ調の異国風の音階。くり返す細かな音型の上を、長い旋律が歌う冒険の旅の曲） @type {Song} */
const mirage = dress({
  bpm: 130,
  tracks: [
    { wave: "square", volume: 0.46, notes: "A5:6 Bb5:2 A5:4 F#5:4 | G5:2 F#5:2 Eb5:2 F#5:2 D5:8 | G5:6 F#5:2 G5:2 Bb5:2 A5:2 G5:2 | F#5:4 G5:2 F#5:2 D5:8 | A5:6 Bb5:2 C6:4 A5:4 | D6:4 C6:2 Bb5:2 A5:8 | G5:4 Eb5:2 F#5:2 G5:4 Eb5:4 | D5:12 r:4 | Bb5:6 A5:2 G5:4 D5:4 | C6:6 Bb5:2 A5:4 F5:4 | Bb5:4 G5:2 A5:2 Bb5:2 A5:2 G5:4 | A5:6 F#5:2 Eb5:2 D5:6" },
    { wave: "triangle", volume: 0.35, notes: "D4 A4 D4 Bb4 A4 D4 F#4 A4 D4 A4 D4 Bb4 A4 D4 F#4 A4 | D4 A4 D4 Bb4 A4 D4 F#4 A4 D4 A4 D4 Bb4 A4 D4 F#4 A4 | Eb4 Bb4 Eb4 C5 Bb4 Eb4 G4 Bb4 Eb4 Bb4 Eb4 C5 Bb4 Eb4 G4 Bb4 | D4 A4 D4 Bb4 A4 D4 F#4 A4 D4 A4 D4 Bb4 A4 D4 F#4 A4 | D4 A4 D4 Bb4 A4 D4 F#4 A4 D4 A4 D4 Bb4 A4 D4 F#4 A4 | D4 A4 D4 Bb4 A4 D4 F#4 A4 D4 A4 D4 Bb4 A4 D4 F#4 A4 | C4 G4 C4 A4 G4 C4 Eb4 G4 C4 G4 C4 A4 G4 C4 Eb4 G4 | D4 A4 D4 Bb4 A4 D4 F#4 A4 D4 A4 D4 Bb4 A4 D4 F#4 A4 | G3 D4 G3 Eb4 D4 G3 Bb3 D4 G3 D4 G3 Eb4 D4 G3 Bb3 D4 | F3 C4 F3 D4 C4 F3 A3 C4 F3 C4 F3 D4 C4 F3 A3 C4 | Eb4 Bb4 Eb4 C5 Bb4 Eb4 G4 Bb4 Eb4 Bb4 Eb4 C5 Bb4 Eb4 G4 Bb4 | D4 A4 D4 Bb4 A4 D4 F#4 A4 D4 A4 D4 Bb4 A4 D4 F#4 A4" },
    { wave: "triangle", volume: 0.75, notes: "D2:3 D2:3 D2:2 D2:3 D2:3 D2:2 | D2:3 D2:3 D2:2 D2:3 D2:3 D2:2 | Eb2:3 Eb2:3 Eb2:2 Eb2:3 Eb2:3 Eb2:2 | D2:3 D2:3 D2:2 D2:3 D2:3 D2:2 | D2:3 D2:3 D2:2 D2:3 D2:3 D2:2 | D2:3 D2:3 D2:2 D2:3 D2:3 D2:2 | C2:3 C2:3 C2:2 C2:3 C2:3 C2:2 | D2:3 D2:3 D2:2 D2:3 D2:3 D2:2 | G2:3 G2:3 G2:2 G2:3 G2:3 G2:2 | F2:3 F2:3 F2:2 F2:3 F2:3 F2:2 | Eb2:3 Eb2:3 Eb2:2 Eb2:3 Eb2:3 Eb2:2 | D2:3 D2:3 D2:2 D2:3 D2:3 D2:2" },
    { wave: "drum", volume: 0.5, notes: "k:2 h t:2 h s:2 k:2 h t s:2 t h" },
  ],
}, ["reed", "harp", "bass", "kit"]);

/** 骨鳴り（骨の谷。ニ短調。3・3・2 の太鼓と低い金管ふうの旋律で、大きな獣を追う狩りの曲） @type {Song} */
const marrow = dress({
  bpm: 144,
  tracks: [
    { wave: "sawtooth", volume: 0.38, notes: "D4:3 A4:3 G4:2 A4:8 | D4:3 A4:3 C5:2 Bb4:4 A4:4 | F4:3 Bb4:3 D5:2 C5:4 Bb4:4 | G4:3 C5:3 E5:2 C5:8 | D5:3 A4:3 D5:2 C5:2 F5:6 | F5:3 D5:3 C5:2 A4:8 | Bb4:3 D5:3 G5:2 F5:4 D5:4 | E5:4 C#5:4 A4:4 r:4 | F5:6 E5:2 F5:4 A5:4 | G5:6 F5:2 E5:4 C5:4 | D5:6 Bb4:2 D5:4 G5:4 | F5:4 D5:4 A4:8 | D5:3 F5:3 Bb5:2 F5:4 D5:4 | E5:3 G5:3 C6:2 Bb5:4 G5:4 | A5:6 G5:2 F5:2 E5:2 C#5:4 | E5:4 A4:4 r:8" },
    { wave: "square", volume: 0.15, notes: "F4:3 F4:3 F4:2 F4:8 | F4:3 F4:3 F4:2 F4:8 | D4:3 D4:3 D4:2 D4:8 | E4:3 E4:3 E4:2 E4:8 | F4:3 F4:3 F4:2 F4:8 | F4:3 F4:3 F4:2 F4:8 | Bb3:3 Bb3:3 Bb3:2 Bb3:8 | C#4:3 C#4:3 C#4:2 C#4:8 | A4:3 A4:3 A4:2 A4:8 | E4:3 E4:3 E4:2 E4:8 | Bb3:3 Bb3:3 Bb3:2 Bb3:8 | F4:3 F4:3 F4:2 F4:8 | D4:3 D4:3 D4:2 D4:8 | E4:3 E4:3 E4:2 E4:8 | C#4:3 C#4:3 C#4:2 C#4:8 | C#4:3 C#4:3 C#4:2 C#4:8" },
    { wave: "triangle", volume: 0.8, notes: "D2 D2 r D2 D2 r D2 r D2 D2 r D2 D2 r D2 r | D2 D2 r D2 D2 r D2 r D2 D2 r D2 D2 r D2 r | Bb1 Bb1 r Bb1 Bb1 r Bb1 r Bb1 Bb1 r Bb1 Bb1 r Bb1 r | C2 C2 r C2 C2 r C2 r C2 C2 r C2 C2 r C2 r | D2 D2 r D2 D2 r D2 r D2 D2 r D2 D2 r D2 r | D2 D2 r D2 D2 r D2 r D2 D2 r D2 D2 r D2 r | G1 G1 r G1 G1 r G1 r G1 G1 r G1 G1 r G1 r | A1 A1 r A1 A1 r A1 r A1 A1 r A1 A1 r A1 r | F2 F2 r F2 F2 r F2 r F2 F2 r F2 F2 r F2 r | C2 C2 r C2 C2 r C2 r C2 C2 r C2 C2 r C2 r | G1 G1 r G1 G1 r G1 r G1 G1 r G1 G1 r G1 r | D2 D2 r D2 D2 r D2 r D2 D2 r D2 D2 r D2 r | Bb1 Bb1 r Bb1 Bb1 r Bb1 r Bb1 Bb1 r Bb1 Bb1 r Bb1 r | C2 C2 r C2 C2 r C2 r C2 C2 r C2 C2 r C2 r | A1 A1 r A1 A1 r A1 r A1 A1 r A1 A1 r A1 r | A1 A1 r A1 A1 r A1 r A1 A1 r A1 A1 r A1 r" },
    { wave: "drum", volume: 0.5, notes: "k:3 t:3 k:2 s:2 k:2 t:2 s s" },
    { wave: "drum", volume: 0.3, notes: "h:2 h h" },
  ],
}, ["brass", "pluck", "bass", "kit", "hat"]);

/** 霜の子守歌（凍える氷穴の 2 曲目。ニ長調。澄んだ分散和音がきらめき、その上をゆっくりした旋律が流れる幻想曲） @type {Song} */
const frost = dress({
  bpm: 120,
  tracks: [
    { wave: "triangle", volume: 0.55, notes: "B4:4 D5:4 G5:8 | E5:6 C#5:2 A4:8 | A4:4 C#5:4 F#5:8 | D5:6 C#5:2 B4:8 | B4:4 D5:4 B5:6 A5:2 | A5:4 E5:4 C#5:4 E5:4 | F#5:8 A5:4 F#5:4 | D5:12 r:4 | G5:6 F#5:2 E5:4 B4:4 | A5:6 F#5:2 C#5:8 | B5:6 A5:2 G5:4 D5:4 | E5:8 C#5:4 r:4" },
    { wave: "sine", volume: 0.32, notes: "G3 D4 B3 G4 D4 B4 G4 B3 G3 D4 B3 G4 D4 B4 G4 B3 | A3 E4 C#4 A4 E4 C#5 A4 C#4 A3 E4 C#4 A4 E4 C#5 A4 C#4 | F#3 C#4 A3 F#4 C#4 A4 F#4 A3 F#3 C#4 A3 F#4 C#4 A4 F#4 A3 | B3 F#4 D4 B4 F#4 D5 B4 D4 B3 F#4 D4 B4 F#4 D5 B4 D4 | G3 D4 B3 G4 D4 B4 G4 B3 G3 D4 B3 G4 D4 B4 G4 B3 | A3 E4 C#4 A4 E4 C#5 A4 C#4 A3 E4 C#4 A4 E4 C#5 A4 C#4 | D4 A4 F#4 D5 A4 F#5 D5 F#4 D4 A4 F#4 D5 A4 F#5 D5 F#4 | D4 A4 F#4 D5 A4 F#5 D5 F#4 D4 A4 F#4 D5 A4 F#5 D5 F#4 | E3 B3 G3 E4 B3 G4 E4 G3 E3 B3 G3 E4 B3 G4 E4 G3 | F#3 C#4 A3 F#4 C#4 A4 F#4 A3 F#3 C#4 A3 F#4 C#4 A4 F#4 A3 | G3 D4 B3 G4 D4 B4 G4 B3 G3 D4 B3 G4 D4 B4 G4 B3 | A3 E4 C#4 A4 E4 C#5 A4 C#4 A3 E4 C#4 A4 E4 C#5 A4 C#4" },
    { wave: "square", volume: 0.18, notes: "G2:16 | A2:16 | F#2:16 | B2:16 | G2:16 | A2:16 | D3:16 | D3:16 | E2:16 | F#2:16 | G2:16 | A2:16" },
    { wave: "drum", volume: 0.4, notes: "k:2 h:2 s:2 h:2 k h h:2 s:2 h h" },
  ],
}, ["flute", "bell", "strings", "kit"]);

/** 足した通常曲（名前 → 曲） @type {Readonly<Record<string, Song>>} */
export const MORE_NORMAL_SONGS = Object.freeze({ rootbeat, lantern, mirage, marrow, frost });
