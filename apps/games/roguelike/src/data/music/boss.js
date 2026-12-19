import { compose, dress } from "./arrange.js";
import { BACKING } from "./backing.js";

// 大ボスの BGM（オリジナル。GD 25 章: ボスごとに専用、マユノヌシは羽化で曲が変わる）。1 ステップ = 16 分音符、1 小節 = 16 ステップ。組み立て方は normal.js と同じ（GD 168 章）。

/** @typedef {import("@kit/sound").Song} Song */

/** 鉄の主（ハ短調、速い） @type {Song} */
const ironLord = compose({
  bpm: 166,
  chords: "Cm | Cm | Ab Bb | Eb G | Cm | Cm | Ab Bb | G Cm | Ab | Eb | Fm | G | Ab | Bb | Cm | G",
  lead: {
    voice: "brass", volume: 0.42,
    notes: "C5 C5 r C5 Eb5:2 C5:2 G5:2 F5 Eb5 D5:2 C5:2 | C5 C5 r C5 Eb5:2 F5:2 G5:2 Ab5 G5 F5:2 G5:2 | Ab5:2 G5:2 F5:2 Eb5:2 D5:2 Eb5:2 F5:4 | G5:2 F5:2 Eb5:2 D5:2 B4:4 C5:4 | "
      + "C5 C5 r C5 Eb5:2 C5:2 G5:2 F5 Eb5 D5:2 C5:2 | C5 C5 r C5 Eb5:2 F5:2 G5:2 Ab5 G5 F5:2 G5:2 | Ab5:2 G5:2 F5:2 Eb5:2 D5:2 Eb5:2 F5:4 | G5:2 F5:2 D5:2 B4:2 C5:8 | "
      + "C6:3 C6:3 Bb5:2 Ab5:4 Eb5:4 | Bb5:3 Bb5:3 Ab5:2 G5:8 | Ab5:3 Ab5:3 G5:2 F5:4 C5:4 | G5:4 B5:4 D6:8 | "
      + "Eb6:6 D6:2 C6:4 Ab5:4 | D6:6 C6:2 Bb5:4 F5:4 | C6:2 G5:2 Eb5:2 G5:2 C6:2 D6:2 Eb6:4 | D6:4 B5:4 G5:4 G4:4",
  },
  ...BACKING.battle,
});

/** 最下層の鼓動（ニ調のフリギア、重い） @type {Song} */
const deepPulse = compose({
  bpm: 156,
  chords: "Dm | Dm Gm | Gm Cm | Dm | Dm | Dm Gm | Gm Cm | Eb Dm | Eb | Dm | Eb | Dm | Gm | Cm | Bb | A7",
  lead: {
    voice: "brass", volume: 0.42,
    notes: "D5:2 Eb5:2 D5:2 A4:2 D5:2 F5:2 E5:2 Eb5:2 | D5:2 Eb5:2 D5:2 A4:2 G5:4 F5:4 | Bb5:2 A5:2 G5:2 F5:2 Eb5:2 D5:2 C5:2 Eb5:2 | D5:8 A4:4 D5:4 | "
      + "D5:2 Eb5:2 D5:2 A4:2 D5:2 F5:2 E5:2 Eb5:2 | D5:2 Eb5:2 D5:2 A4:2 G5:4 F5:4 | Bb5:2 A5:2 G5:2 F5:2 Eb5:2 D5:2 C5:2 Eb5:2 | Eb5:4 Bb4:4 A4:4 D5:4 | "
      + "G5:6 F5:2 Eb5:4 Bb4:4 | F5:6 Eb5:2 D5:4 A4:4 | Bb5:6 G5:2 Eb5:4 G5:4 | A5:8 F5:4 D5:4 | "
      + "D6:6 C6:2 Bb5:4 G5:4 | C6:6 Bb5:2 G5:4 Eb5:4 | D5:2 F5:2 Bb5:4 F5:2 D5:2 F5:4 | E5:4 G5:4 C#5:6 r:2",
  },
  ...BACKING.heavy,
});

/** 吹きすさぶ羽（ホ短調、跳ねる 6 連の風） @type {Song} */
const galeSong = compose({
  bpm: 168,
  chords: "Em | Em G | C Em | Am Em | Em | Em G | C Em | B Em | C | D | G | Em | Am | Em | C | B",
  lead: {
    voice: "reed", volume: 0.46,
    notes: "E5 G5 B5 E6:2 D6 B5:2 A5 G5 F#5:2 E5:2 r:2 | E5 G5 B5 E6:2 F#6 G6:2 F#6 E6 D6:2 B5:2 r:2 | C6:2 B5 A5 G5:2 A5 B5 E5:4 r:4 | C6:2 D6 E6 F#6:2 E6 D6 B5:4 E6:4 | "
      + "E5 G5 B5 E6:2 D6 B5:2 A5 G5 F#5:2 E5:2 r:2 | E5 G5 B5 E6:2 F#6 G6:2 F#6 E6 D6:2 B5:2 r:2 | C6:2 B5 A5 G5:2 A5 B5 E5:4 r:4 | B5:2 C6 D#6 F#6:2 D#6 B5 E6:4 r:4 | "
      + "G5 C6 E6 G6:3 E6:2 C6:4 E6:4 | F#5 A5 D6 F#6:3 D6:2 A5:4 D6:4 | D6:6 B5:2 G5:4 B5:4 | E6:2 D6:2 B5:4 G5:4 E5:4 | "
      + "E6:6 C6:2 A5:4 E5:4 | B5:2 E6:2 G6:4 E6:8 | E6 D6 C6 B5 G5:4 C6 B5 A5 G5 E5:4 | D#5 F#5 B5 D#6 F#6:4 D#6:4 r:4",
  },
  ...BACKING.rush,
});

/** 羽ばたく主（ト短調、速く明るい刻み） @type {Song} */
const wingSong = compose({
  bpm: 176,
  chords: "Gm Cm | F7 Bb | Eb D7 | Cm D7 | Gm Cm | F7 Bb | Eb D7 | D7 Gm | Eb | F | Bb | Gm | Eb | Cm | Cm | D7",
  lead: {
    voice: "reed", volume: 0.46,
    notes: "G5 Bb5 D6 G6 F6 D6 Bb5 D6 Eb6:2 D6:2 C6:2 Bb5:2 | A5 C6 Eb6 A6 G6 Eb6 C6 Eb6 F6:2 Eb6:2 D6:4 | G6:2 F6 Eb6 D6:2 C6 Bb5 A5:2 Bb5 C6 D6:4 | Eb6:2 D6 C6 Bb5:2 A5 G5 F#5:4 A5:4 | "
      + "G5 Bb5 D6 G6 F6 D6 Bb5 D6 Eb6:2 D6:2 C6:2 Bb5:2 | A5 C6 Eb6 A6 G6 Eb6 C6 Eb6 F6:2 Eb6:2 D6:4 | G6:2 F6 Eb6 D6:2 C6 Bb5 A5:2 Bb5 C6 D6:4 | D6:2 C6 Bb5 A5:2 F#5:2 G5:4 r:4 | "
      + "Bb5:6 G5:2 Eb6:8 | C6:6 A5:2 F6:8 | D6:4 F6:4 Bb5:4 D6:4 | G6:6 F6:2 D6:4 Bb5:4 | "
      + "G5 Bb5 Eb6 G6 F6 Eb6 Bb5 G5 Eb6:4 G6:4 | Eb6:6 D6:2 C6:4 G5:4 | C6 D6 Eb6 G6 Eb6:4 C6:4 G5:4 | F#6:4 D6:4 A5:4 r:4",
  },
  ...BACKING.rush,
});

/** 煤の舞（イ短調、足を引きずる踊り） @type {Song} */
const sootDance = compose({
  bpm: 138,
  chords: "Am | Am | Am | E Am | Am | Am | Am | E Am | F | C | Dm | Am | Bb | Am | Dm | E",
  lead: {
    voice: "reed", volume: 0.48,
    notes: "A4:2 r A4 C5 B4:2 G#4:2 A4:4 r:3 | E5:2 r E5 F5 E5:2 D5:2 C5:4 B4:3 | A4:2 r A4 C5 D5:2 F5:2 E5:4 r D5:2 | C5:2 B4:2 A4:2 G#4:2 A4:8 | "
      + "A4:2 r A4 C5 B4:2 G#4:2 A4:4 r:3 | E5:2 r E5 F5 E5:2 D5:2 C5:4 B4:3 | A4:2 r A4 C5 D5:2 F5:2 E5:4 r D5:2 | E5:2 D5:2 B4:2 G#4:2 A4:8 | "
      + "A5:6 G5:2 F5:4 C5:4 | G5:6 F5:2 E5:8 | F5:4 A5:4 D6:6 C6:2 | C6:4 B5:4 A5:8 | "
      + "Bb5:6 A5:2 F5:4 D5:4 | E5:3 r A5:4 C6:4 A5:4 | A5:2 F5:2 D5:4 F5:4 A5:4 | G#5:6 B5:2 E5:4 r:4",
  },
  ...BACKING.limp,
});

/** 満ちる潮（嬰ヘ短調、うねる低音と寄せては返す旋律） @type {Song} */
const abyssTide = compose({
  bpm: 152,
  chords: "F#m D | Bm E | A D | Bm F#m | F#m D | Bm E | A D | C#7 F#m | D | E | C#m | F#m | D | E | Bm | C#7",
  lead: {
    voice: "brass", volume: 0.42,
    notes: "F#4:2 A4 C#5 F#5:4 E5:2 C#5:2 D5:4 | B4:2 D5 F#5 B5:4 A5:2 F#5:2 G#5:4 | A5:2 G#5 F#5 E5:2 C#5:2 D5:2 E5:2 F#5:4 | D5:2 C#5 B4 A4:2 G#4:2 F#4:8 | "
      + "F#4:2 A4 C#5 F#5:4 E5:2 C#5:2 D5:4 | B4:2 D5 F#5 B5:4 A5:2 F#5:2 G#5:4 | A5:2 G#5 F#5 E5:2 C#5:2 D5:2 E5:2 F#5:4 | C#5:2 D5 C#5 B4:2 G#4:2 F#4:8 | "
      + "F#5:6 E5:2 D5:4 A5:4 | G#5:6 F#5:2 E5:4 B5:4 | G#5:4 C#6:4 E5:8 | A5:6 G#5:2 F#5:8 | "
      + "A5:4 D6:4 F#6:6 E6:2 | E6:6 D6:2 B5:4 G#5:4 | D6:4 B5:4 F#5:4 D5:4 | F5:6 G#5:2 C#6:4 r:4",
  },
  ...BACKING.wave,
});

/** 大物の影（イ短調、速く鳴りやまない警報。ぬしがいる階で流す。GD 32 章） @type {Song} */
const nushiAlarm = compose({
  bpm: 184,
  chords: "Am | Am | F C | E | Am | Am | F C | E Am | Dm | Am | Bb | E | F | Dm | Bb | E",
  lead: {
    voice: "reed", volume: 0.46,
    notes: "A5 r A5 r Bb5 r A5 r A5 r A5 r C6 B5 Bb5 A5 | A5 r A5 r Bb5 r A5 r E6:2 D#6:2 D6:2 C#6:2 | F5 A5 C6 F6 E6 C6 A5 E5 F5 A5 C6 F6 G6:4 | E6 D6 C6 B5 Bb5 A5 G#5 G5 F5:2 E5:2 G#5:2 B5:2 | "
      + "A5 r A5 r Bb5 r A5 r A5 r A5 r C6 B5 Bb5 A5 | A5 r A5 r Bb5 r A5 r E6:2 D#6:2 D6:2 C#6:2 | F5 A5 C6 F6 E6 C6 A5 E5 F5 A5 C6 F6 G6:4 | E6 D6 C6 B5 A5:2 G#5:2 A5:4 r:4 | "
      + "D6 r D6 r F6:2 E6 D6 A5:4 D6:4 | C6 r C6 r E6:2 D6 C6 A5:4 E6:4 | D6 r D6 r F6:2 D6 Bb5 F5:4 Bb5:4 | B5:2 E6:2 G#6:4 E6:8 | "
      + "A5 C6 F6 C6 A5 C6 F6 C6 A6:4 F6:4 | A5 D6 F6 D6 A5 D6 F6 D6 D6:4 A5:4 | F6:4 D6:4 Bb5:4 D6:4 | G#5 B5 E6 B5 G#5 B5 E6 B5 E6:4 r:4",
  },
  ...BACKING.alarm,
});

/** 牙の間合い（ニ短調、3・3・2 で踏み込む一騎打ち。ぬしのいる部屋で流す。GD 187 章） @type {Song} */
const nushiDuel = compose({
  bpm: 172,
  chords: "Dm | Dm | Bb C | Dm | Dm | Dm | Bb C | A7 | Bb | C | Am | Dm | Gm | Dm | Bb | A7",
  lead: {
    voice: "brass", volume: 0.42,
    notes: "D5:3 D5:3 F5:2 A5:4 G#5:2 A5:2 | D5:3 D5:3 F5:2 C6:2 A5:2 G5:2 F5:2 | Bb5:3 A5:3 F5:2 G5:3 E5:3 C5:2 | D5:4 A4:2 D5:2 F5:4 E5:2 C#5:2 | "
      + "D5:3 D5:3 F5:2 A5:4 G#5:2 A5:2 | D5:3 D5:3 F5:2 C6:2 A5:2 G5:2 F5:2 | Bb5:3 A5:3 Bb5:2 C6:3 Bb5:3 G5:2 | A5:4 C#6:4 E6:6 r:2 | "
      + "D6:6 C6:2 Bb5:4 F5:4 | E6:6 D6:2 C6:4 G5:4 | C6:3 C6:3 B5:2 A5:4 E5:4 | F5:2 A5:2 D6:4 F6:6 E6:2 | "
      + "D6:3 D6:3 Bb5:2 G5:4 Bb5:4 | A5:3 A5:3 F5:2 D5:4 F5:4 | G5:2 F5:2 Bb5:4 D6:2 C6:2 Bb5:4 | A5 C#6 E6 C#6 A5 C#6 E6 C#6 G6:4 E6:2 C#6:2",
  },
  ...BACKING.battle,
  parts: [BACKING.wave.parts[0], ...BACKING.battle.parts.slice(1)], // 低音だけ 3・3・2 にして旋律とそろえる
});

/** 門番の足音（中ボスと戦っている間。ホ短調。突き刺す出だし、刻み続ける低音、3・3・2 の太鼓、途中で明るく開ける決戦の曲） @type {Song} */
const gatekeeper = dress({
  bpm: 176,
  tracks: [
    { wave: "square", volume: 0.42, notes: "E5:3 E5:3 E5:2 G5:3 E5:3 D5:2 | E5:3 E5:3 E5:2 B5:4 r:4 | E5:2 G5:2 B5:6 A5:2 G5:2 F#5:2 | G5:6 E5:2 C5:4 E5:4 | F#5:2 A5:2 D6:6 C6:2 B5:2 A5:2 | B5:8 G5:4 E5:4 | E5:2 G5:2 B5:6 C6:2 B5:2 A5:2 | G5:4 C6:4 E6:6 D6:2 | C6:4 A5:4 E5:2 A5:2 C6:4 | B5:6 A5:2 F#5:4 D#5:4 | D5:4 G5:4 B5:8 | A5:6 G5:2 F#5:4 D5:4 | E5:4 G5:4 C6:6 B5:2 | B5:4 A5:2 G5:2 D5:8 | C6:6 B5:2 A5:4 E5:4 | B5:6 A5:2 G5:4 E5:4 | G5:2 A5:2 B5:2 C6:2 D6:2 C6:2 B5:2 A5:2 | F#5:4 A5:4 D6:8 | D#5 F#5 B5 F#5 D#5 F#5 B5 F#5 A5:3 B5:3 C6:2 | B5:3 A5:3 F#5:2 D#5:4 B4:4" },
    { wave: "sawtooth", volume: 0.17, notes: "G4:3 G4:3 G4:2 r:4 G4:4 | G4:3 G4:3 G4:2 r:4 G4:4 | G4:3 G4:3 G4:2 r:4 G4:4 | E4:3 E4:3 E4:2 r:4 E4:4 | F#4:3 F#4:3 F#4:2 r:4 F#4:4 | G4:3 G4:3 G4:2 r:4 G4:4 | G4:3 G4:3 G4:2 r:4 G4:4 | E4:3 E4:3 E4:2 r:4 E4:4 | C5:3 C5:3 C5:2 r:4 C5:4 | D#4:3 D#4:3 D#4:2 r:4 D#4:4 | B4:3 B4:3 B4:2 r:4 B4:4 | F#4:3 F#4:3 F#4:2 r:4 F#4:4 | E4:3 E4:3 E4:2 r:4 E4:4 | B4:3 B4:3 B4:2 r:4 B4:4 | C5:3 C5:3 C5:2 r:4 C5:4 | G4:3 G4:3 G4:2 r:4 G4:4 | E4:3 E4:3 E4:2 r:4 E4:4 | F#4:3 F#4:3 F#4:2 r:4 F#4:4 | D#4:3 D#4:3 D#4:2 r:4 D#4:4 | D#4:3 D#4:3 D#4:2 r:4 D#4:4" },
    { wave: "triangle", volume: 0.85, notes: "E2:2 E2 E3 E2:2 E3:2 E2:2 E2 E3 E2:2 E3:2 | E2:2 E2 E3 E2:2 E3:2 E2:2 E2 E3 E2:2 E3:2 | E2:2 E2 E3 E2:2 E3:2 E2:2 E2 E3 E2:2 E3:2 | C2:2 C2 C3 C2:2 C3:2 C2:2 C2 C3 C2:2 C3:2 | D2:2 D2 D3 D2:2 D3:2 D2:2 D2 D3 D2:2 D3:2 | E2:2 E2 E3 E2:2 E3:2 E2:2 E2 E3 E2:2 E3:2 | E2:2 E2 E3 E2:2 E3:2 E2:2 E2 E3 E2:2 E3:2 | C2:2 C2 C3 C2:2 C3:2 C2:2 C2 C3 C2:2 C3:2 | A1:2 A1 A2 A1:2 A2:2 A1:2 A1 A2 A1:2 A2:2 | B1:2 B1 B2 B1:2 B2:2 B1:2 B1 B2 B1:2 B2:2 | G1:2 G1 G2 G1:2 G2:2 G1:2 G1 G2 G1:2 G2:2 | D2:2 D2 D3 D2:2 D3:2 D2:2 D2 D3 D2:2 D3:2 | C2:2 C2 C3 C2:2 C3:2 C2:2 C2 C3 C2:2 C3:2 | G1:2 G1 G2 G1:2 G2:2 G1:2 G1 G2 G1:2 G2:2 | A1:2 A1 A2 A1:2 A2:2 A1:2 A1 A2 A1:2 A2:2 | E2:2 E2 E3 E2:2 E3:2 E2:2 E2 E3 E2:2 E3:2 | C2:2 C2 C3 C2:2 C3:2 C2:2 C2 C3 C2:2 C3:2 | D2:2 D2 D3 D2:2 D3:2 D2:2 D2 D3 D2:2 D3:2 | B1:2 B1 B2 B1:2 B2:2 B1:2 B1 B2 B1:2 B2:2 | B1:2 B1 B2 B1:2 B2:2 B1:2 B1 B2 B1:2 B2:2" },
    { wave: "drum", volume: 0.52, notes: "k:2 k s:4 k s:2 k:2 k:2 s:2 | k:2 k s:4 k s:2 k:2 s:2 s s" },
    { wave: "drum", volume: 0.3, notes: "h:2 h:2 h:2 o:2" },
  ],
}, ["brass", "pluck", "bass", "kit", "hat"]);

/** 曲を速くして、高い旋律を重ねたもの（進化したボスの曲。GD 57 章） @param {Song} song @param {number} rate @returns {Song} */
const rise = (song, rate) => {
  const lead = song.tracks[0];
  const higher = lead.notes.replace(/([A-G][#b]?)(\d)/g, (_, n, o) => `${n}${Number(o) + 1}`);
  return { bpm: Math.round(song.bpm * rate), tracks: [...song.tracks, { wave: "triangle", volume: (lead.volume ?? 1) * 0.5, notes: higher }] };
};

/** 大ボスの曲（data/bosses.js の song から引く）と、中ボス戦の曲（data/midbosses.js の MIDBOSS_MUSIC）、ぬしの緊急曲と対決の曲（data/nushi.js） @type {Readonly<Record<string, Song>>} */
export const BOSS_SONGS = Object.freeze({ ironLord, deepPulse, galeSong, wingSong, sootDance, abyssTide, nushiAlarm, nushiDuel, gatekeeper, nushiDuelRise: rise(nushiDuel, 1.08),
  ironLordRise: rise(ironLord, 1.14), galeSongRise: rise(galeSong, 1.16), wingSongRise: rise(wingSong, 1.1), sootDanceRise: rise(sootDance, 1.16), abyssTideRise: rise(abyssTide, 1.15) });
