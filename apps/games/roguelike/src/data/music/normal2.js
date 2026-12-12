// あとから足した通常の BGM 5 曲（オリジナル。GD 55 章）。広いマップで繰り返しが耳につかないよう、1 周を 25〜33 秒にした。1 ステップ = 16 分音符、1 小節（| の間）= 16 ステップ。一覧 NORMAL_SONGS は normal.js。

/** @typedef {import("@kit/sound").Song} Song */

/** 根の鼓動（イ短調、木をたたくような弾み。根の張る洞） @type {Song} */
const rootbeat = {
  bpm: 96,
  tracks: [
    { wave: "square", volume: 0.4, notes: "A4:3 C5 E5:4 D5:2 C5:2 A4:4 | B4:3 D5 E5:4 G5:2 E5:2 B4:4 | A4:3 C5 F5:4 E5:2 C5:2 A4:4 | B4:4 D5:4 G4:4 r:4 | A4:3 C5 E5:4 A5:2 G5:2 E5:4 | G5:3 E5 B4:4 D5:2 E5:2 G5:4 | F5:2 E5:2 C5:4 E5:2 D5:2 B4:4 | A4:8 r:4 E5:2 G5:2 | G5:4 E5:4 C5:4 E5:4 | D5:4 B4:4 G4:4 B4:4 | C5:2 D5:2 F5:4 A5:4 F5:4 | E5:4 G#4:4 B4:4 r:4" },
    { wave: "triangle", volume: 0.8, notes: "A2:3 A2 E3:4 A2:4 E3:4 | E2:3 E2 B2:4 E2:4 B2:4 | F2:3 F2 C3:4 F2:4 C3:4 | G2:3 G2 D3:4 G2:4 D3:4 | A2:3 A2 E3:4 A2:4 E3:4 | E2:3 E2 B2:4 E2:4 B2:4 | F2:3 F2 E2:4 F2:4 E2:4 | A2:3 A2 E3:4 A2:4 E3:4 | C3:3 C3 G3:4 C3:4 G3:4 | G2:3 G2 D3:4 G2:4 D3:4 | F2:3 F2 C3:4 F2:4 C3:4 | E2:3 E2 B2:4 E2:4 B2:4" },
    { wave: "noise", volume: 0.2, notes: "x r r x r r x r" },
  ],
};

/** 茸のともしび（ヘ長調、とぼけた足どり。茸の灯る窟） @type {Song} */
const lantern = {
  bpm: 104,
  tracks: [
    { wave: "square", volume: 0.4, notes: "C5 r A4 r C5:2 F5:2 E5:2 C5:2 A4:4 | D5 r B4 r D5:2 G5:2 F5:2 D5:2 B4:4 | C5 r A4 r C5:2 F5:2 A5:2 G5:2 F5:4 | E5:4 G5:2 E5:2 C5:4 r:4 | C5 r A4 r C5:2 F5:2 E5:2 F5:2 A5:4 | B5:2 A5:2 G5:2 D5:2 B4:2 D5:2 G5:4 | A5:2 r E5 C5:2 E5:2 A4:4 r:4 | G4:2 C5:2 E5:2 G5:2 C5:4 r:4 | F5:3 E5 D5:4 A4:4 D5:4 | D5:3 F5 Bb5:4 A5:2 G5:2 F5:4 | G5 r G5 r F5 r D5 r B4:4 D5:4 | C5:4 E5:2 G5:2 Bb5:4 r:4" },
    { wave: "triangle", volume: 0.8, notes: "F2:2 r:2 C3:2 r:2 F2:2 r:2 C3:2 r:2 | G2:2 r:2 D3:2 r:2 G2:2 r:2 D3:2 r:2 | F2:2 r:2 C3:2 r:2 F2:2 r:2 C3:2 r:2 | C3:2 r:2 G2:2 r:2 C3:2 r:2 G2:2 r:2 | F2:2 r:2 C3:2 r:2 F2:2 r:2 C3:2 r:2 | G2:2 r:2 D3:2 r:2 G2:2 r:2 D3:2 r:2 | A2:2 r:2 E3:2 r:2 A2:2 r:2 E3:2 r:2 | C3:2 r:2 G2:2 r:2 C3:2 r:2 G2:2 r:2 | D3:2 r:2 A2:2 r:2 D3:2 r:2 A2:2 r:2 | Bb2:2 r:2 F3:2 r:2 Bb2:2 r:2 F3:2 r:2 | G2:2 r:2 D3:2 r:2 G2:2 r:2 D3:2 r:2 | C3:2 r:2 G2:2 r:2 C3:2 r:2 G2:2 r:2" },
    { wave: "noise", volume: 0.18, notes: "r:2 x r r:2 x x" },
  ],
};

/** 砂の蜃気楼（ニ調の異国風の音階、ゆらめく。砂の神殿） @type {Song} */
const mirage = {
  bpm: 108,
  tracks: [
    { wave: "square", volume: 0.4, notes: "D5:3 Eb5 F#5:4 Eb5:2 D5:2 C5:2 D5:2 | A4:4 D5:2 Eb5:2 D5:8 | F#5:3 G5 A5:4 Bb5:2 A5:2 G5:2 F#5:2 | G5:2 F#5:2 Eb5:4 D5:4 r:4 | A5:3 Bb5 A5:2 G5:2 F#5:2 G5:2 A5:4 | Bb5:2 A5:2 G5:2 F#5:2 Eb5:4 D5:4 | C5:2 D5:2 Eb5:2 F#5:2 G5:4 F#5:2 Eb5:2 | D5:8 r:8 | G5:4 Bb5:4 A5:2 G5:2 D5:4 | Eb5:4 G5:4 F#5:2 Eb5:2 C5:4 | Bb4:2 Eb5:2 G5:4 F#5:2 G5:2 Bb5:4 | A5:4 F#5:2 Eb5:2 D5:8" },
    { wave: "triangle", volume: 0.8, notes: "D2:3 D2 A2:4 D2:4 A2:4 | D2:3 D2 A2:4 D2:4 A2:4 | D2:3 D2 A2:4 D2:4 A2:4 | D2:3 D2 A2:4 D2:4 A2:4 | D2:3 D2 A2:4 D2:4 A2:4 | G2:3 G2 D3:4 G2:4 D3:4 | C3:3 C3 G2:4 C3:4 G2:4 | D2:3 D2 A2:4 D2:4 A2:4 | G2:3 G2 D3:4 G2:4 D3:4 | C3:3 C3 G2:4 C3:4 G2:4 | Eb2:3 Eb2 Bb2:4 Eb2:4 Bb2:4 | D2:3 D2 A2:4 D2:4 A2:4" },
    { wave: "noise", volume: 0.22, notes: "x r r x x r x r" },
  ],
};

/** 骨鳴り（ヘ短調、駆ける不穏な足音。骨の谷） @type {Song} */
const marrow = {
  bpm: 138,
  tracks: [
    { wave: "square", volume: 0.42, notes: "F5:2 r F5 Ab5:2 G5:2 F5:4 C5:4 | F5:2 r F5 C6:2 Bb5:2 Ab5:4 F5:4 | Db5:2 r Db5 F5:2 Ab5:2 G5:2 F5:2 Db5:4 | E5:4 G5:4 C5:4 r:4 | F5:2 r F5 Ab5:2 Bb5:2 C6:4 Ab5:4 | Db6:2 C6:2 Bb5:2 Ab5:2 G5:2 Ab5:2 F5:4 | Bb5:2 r Bb5 Db6:2 C6:2 Bb5:2 Ab5:2 F5:4 | G5:4 E5:4 C5:4 r:4 | C5:4 Eb5:4 Ab5:6 G5:2 | Eb5:4 G5:4 Bb5:6 Ab5:2 | Ab5:4 F5:4 Db5:6 Eb5:2 | E5:4 G5:4 Bb5:4 G5:4 | F5 Ab5 C6 Ab5 F5 Ab5 C6 Ab5 G5:2 Ab5:2 F5:4 | Db5 F5 Ab5 F5 Db5 F5 Ab5 F5 Eb5:2 F5:2 Db5:4 | C5 E5 G5 E5 C5 E5 G5 Bb5 Ab5:2 G5:2 E5:4 | F5:4 C5:4 F4:4 r:4" },
    { wave: "sawtooth", volume: 0.3, notes: "F2:2 F2 F2 F2:2 F2 F2 F2:2 F2 F2 F2:2 F2 F2 | F2:2 F2 F2 F2:2 F2 F2 F2:2 F2 F2 F2:2 F2 F2 | Db2:2 Db2 Db2 Db2:2 Db2 Db2 Db2:2 Db2 Db2 Db2:2 Db2 Db2 | C2:2 C2 C2 C2:2 C2 C2 C2:2 C2 C2 C2:2 C2 C2 | F2:2 F2 F2 F2:2 F2 F2 F2:2 F2 F2 F2:2 F2 F2 | F2:2 F2 F2 F2:2 F2 F2 F2:2 F2 F2 F2:2 F2 F2 | Bb1:2 Bb1 Bb1 Bb1:2 Bb1 Bb1 Bb1:2 Bb1 Bb1 Bb1:2 Bb1 Bb1 | C2:2 C2 C2 C2:2 C2 C2 C2:2 C2 C2 C2:2 C2 C2 | Ab1:2 Ab1 Ab1 Ab1:2 Ab1 Ab1 Ab1:2 Ab1 Ab1 Ab1:2 Ab1 Ab1 | Eb2:2 Eb2 Eb2 Eb2:2 Eb2 Eb2 Eb2:2 Eb2 Eb2 Eb2:2 Eb2 Eb2 | Db2:2 Db2 Db2 Db2:2 Db2 Db2 Db2:2 Db2 Db2 Db2:2 Db2 Db2 | C2:2 C2 C2 C2:2 C2 C2 C2:2 C2 C2 C2:2 C2 C2 | F2:2 F2 F2 F2:2 F2 F2 F2:2 F2 F2 F2:2 F2 F2 | Db2:2 Db2 Db2 Db2:2 Db2 Db2 Db2:2 Db2 Db2 Db2:2 Db2 Db2 | C2:2 C2 C2 C2:2 C2 C2 C2:2 C2 C2 C2:2 C2 C2 | F2:2 F2 F2 F2:2 F2 F2 F2:2 F2 F2 F2:2 F2 F2" },
    { wave: "noise", volume: 0.28, notes: "x r x x r r x r" },
  ],
};

/** 霜の子守歌（ロ短調、凍った鈴のように静か。凍える氷穴の 2 曲目） @type {Song} */
const frost = {
  bpm: 88,
  tracks: [
    { wave: "triangle", volume: 0.6, notes: "F#5:6 E5:2 D5:4 B4:4 | D5:6 C#5:2 B4:4 G4:4 | A4:4 D5:4 F#5:4 A5:4 | G5:2 F#5:2 E5:8 r:4 | F#5:6 G5:2 F#5:4 D5:4 | B5:6 A5:2 G5:4 D5:4 | E5:4 G5:4 B5:4 A5:2 G5:2 | F#5:8 C#5:4 r:4 | G5:4 B5:4 D6:6 B5:2 | C#6:4 A5:4 E5:4 A5:4 | B5:6 A5:2 F#5:4 D5:4 | E5:4 C#5:4 A#4:4 r:4" },
    { wave: "sine", volume: 0.3, notes: "B4:2 D5:2 F#5:2 D5:2 B4:2 D5:2 F#5:2 D5:2 | G4:2 B4:2 D5:2 B4:2 G4:2 B4:2 D5:2 B4:2 | A4:2 D5:2 F#5:2 D5:2 A4:2 D5:2 F#5:2 D5:2 | A4:2 C#5:2 E5:2 C#5:2 A4:2 C#5:2 E5:2 C#5:2 | B4:2 D5:2 F#5:2 D5:2 B4:2 D5:2 F#5:2 D5:2 | G4:2 B4:2 D5:2 B4:2 G4:2 B4:2 D5:2 B4:2 | E4:2 G4:2 B4:2 G4:2 E4:2 G4:2 B4:2 G4:2 | F#4:2 A#4:2 C#5:2 A#4:2 F#4:2 A#4:2 C#5:2 A#4:2 | G4:2 B4:2 D5:2 B4:2 G4:2 B4:2 D5:2 B4:2 | A4:2 C#5:2 E5:2 C#5:2 A4:2 C#5:2 E5:2 C#5:2 | B4:2 D5:2 F#5:2 D5:2 B4:2 D5:2 F#5:2 D5:2 | F#4:2 A#4:2 C#5:2 A#4:2 F#4:2 A#4:2 C#5:2 A#4:2" },
    { wave: "square", volume: 0.2, notes: "B2:16 | G2:16 | D3:16 | A2:16 | B2:16 | G2:16 | E2:16 | F#2:16 | G2:16 | A2:16 | B2:16 | F#2:16" },
  ],
};

/** 足した通常曲（名前 → 曲） @type {Readonly<Record<string, Song>>} */
export const MORE_NORMAL_SONGS = Object.freeze({ rootbeat, lantern, mirage, marrow, frost });
