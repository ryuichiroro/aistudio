// 大ボスの BGM（オリジナル。GD 25 章: ボスごとに専用、マユノヌシは羽化で曲が変わる）。1 ステップ = 16 分音符、1 小節 = 16 ステップ。

/** @typedef {import("@kit/sound").Song} Song */

/** 鉄の主（ハ短調、速い） @type {Song} */
const ironLord = {
  bpm: 150,
  tracks: [
    { wave: "square", volume: 0.5, notes: "C5 C5 r C5 Eb5:2 C5:2 G5:2 F5 Eb5 D5:2 C5:2 | C5 C5 r C5 Eb5:2 F5:2 G5:2 Ab5 G5 F5:2 G5:2 | Ab5:2 G5:2 F5:2 Eb5:2 D5:2 Eb5:2 F5:4 | G5:2 F5:2 Eb5:2 D5:2 B4:4 C5:4" },
    { wave: "triangle", volume: 0.9, notes: "C2 C3 C2 C3 C2 C3 C2 C3 Ab1 Ab2 Ab1 Ab2 Bb1 Bb2 Bb1 Bb2" },
    { wave: "noise", volume: 0.35, notes: "x r x r x x x r" },
  ],
};

/** 最下層の鼓動（ニ調のフリギア、重い） @type {Song} */
const deepPulse = {
  bpm: 140,
  tracks: [
    { wave: "square", volume: 0.5, notes: "D5:2 Eb5:2 D5:2 A4:2 D5:2 F5:2 E5:2 Eb5:2 | D5:2 Eb5:2 D5:2 A4:2 G5:4 F5:4 | Bb5:2 A5:2 G5:2 F5:2 Eb5:2 D5:2 C5:2 Eb5:2 | D5:8 A4:4 D5:4" },
    { wave: "triangle", volume: 0.9, notes: "D2:2 D3:2 D2:2 D3:2 Eb2:2 Eb3:2 D2:2 D3:2" },
    { wave: "noise", volume: 0.35, notes: "x x r x x r x r" },
  ],
};

/** 吹きすさぶ羽（ホ短調、跳ねる 6 連の風） @type {Song} */
const galeSong = {
  bpm: 156,
  tracks: [
    { wave: "square", volume: 0.5, notes: "E5 G5 B5 E6:2 D6 B5:2 A5 G5 F#5:2 E5:2 r:2 | E5 G5 B5 E6:2 F#6 G6:2 F#6 E6 D6:2 B5:2 r:2 | C6:2 B5 A5 G5:2 A5 B5 E5:4 r:4 | C6:2 D6 E6 F#6:2 E6 D6 B5:4 E6:4" },
    { wave: "triangle", volume: 0.9, notes: "E2 E3 E2 E3 E2 E3 E2 E3 C2 C3 C2 C3 D2 D3 B1 B2" },
    { wave: "noise", volume: 0.35, notes: "x r x x r x x r" },
  ],
};

/** 羽ばたく主（ト短調、速く明るい刻み） @type {Song} */
const wingSong = {
  bpm: 168,
  tracks: [
    { wave: "square", volume: 0.5, notes: "G5 Bb5 D6 G6 F6 D6 Bb5 D6 Eb6:2 D6:2 C6:2 Bb5:2 | A5 C6 Eb6 A6 G6 Eb6 C6 Eb6 F6:2 Eb6:2 D6:4 | G6:2 F6 Eb6 D6:2 C6 Bb5 A5:2 Bb5 C6 D6:4 | Eb6:2 D6 C6 Bb5:2 A5 G5 F#5:4 G5:4" },
    { wave: "triangle", volume: 0.9, notes: "G2 G3 G2 G3 Eb2 Eb3 F2 F3 D2 D3 D2 D3 G2 D3 G3 D3" },
    { wave: "noise", volume: 0.35, notes: "x x x r x x x x" },
  ],
};

/** 煤の舞（イ短調、遅く引きずる） @type {Song} */
const sootDance = {
  bpm: 112,
  tracks: [
    { wave: "square", volume: 0.5, notes: "A4:2 r A4 C5 B4:2 G#4:2 A4:4 r:3 | E5:2 r E5 F5 E5:2 D5:2 C5:4 B4:3 | A4:2 r A4 C5 D5:2 F5:2 E5:4 r D5:2 | C5:2 B4:2 A4:2 G#4:2 A4:8" },
    { wave: "triangle", volume: 0.9, notes: "A1:2 A2:2 A1:2 A2:2 F1:2 F2:2 E1:2 E2:2" },
    { wave: "noise", volume: 0.35, notes: "x:2 r:2 r x r:2 x:2 r:4 x r" },
  ],
};

/** 満ちる潮（嬰ヘ短調、うねる低音と寄せては返す旋律） @type {Song} */
const abyssTide = {
  bpm: 132,
  tracks: [
    { wave: "square", volume: 0.48, notes: "F#4:2 A4 C#5 F#5:4 E5:2 C#5:2 D5:4 | B4:2 D5 F#5 B5:4 A5:2 F#5:2 G#5:4 | A5:2 G#5 F#5 E5:2 C#5:2 D5:2 E5:2 F#5:4 | D5:2 C#5 B4 A4:2 G#4:2 F#4:8" },
    { wave: "triangle", volume: 0.9, notes: "F#1:2 F#2 C#2 F#2:2 C#2:2 D2:2 D3 A2 E2:2 E3:2" },
    { wave: "noise", volume: 0.32, notes: "x:3 r x:2 r:2 x:3 r x x x:2" },
  ],
};

/** 大物の影（イ短調、速く鳴りやまない警報。ぬしがいる階で流す。GD 32 章） @type {Song} */
const nushiAlarm = {
  bpm: 176,
  tracks: [
    { wave: "square", volume: 0.5, notes: "A5 r A5 r Bb5 r A5 r A5 r A5 r C6 B5 Bb5 A5 | A5 r A5 r Bb5 r A5 r E6:2 D#6:2 D6:2 C#6:2 | F5 A5 C6 F6 E6 C6 A5 E5 F5 A5 C6 F6 G6:4 | E6 D6 C6 B5 Bb5 A5 G#5 G5 F5:2 E5:2 G#5:2 B5:2" },
    { wave: "triangle", volume: 0.9, notes: "A1 A2 A1 A2 A1 A2 A1 A2 A1 A2 A1 A2 Bb1 Bb2 Bb1 Bb2" },
    { wave: "noise", volume: 0.35, notes: "x x r x x x r x" },
  ],
};

/** 門番の足音（中ボスと戦っている間。ホ短調。突き刺す出だし、刻み続ける低音、3・3・2 の太鼓、途中で明るく開ける決戦の曲） @type {Song} */
const gatekeeper = {
  bpm: 168,
  tracks: [
    { wave: "square", volume: 0.42, notes: "E5:3 E5:3 E5:2 G5:3 E5:3 D5:2 | E5:3 E5:3 E5:2 B5:4 r:4 | E5:2 G5:2 B5:6 A5:2 G5:2 F#5:2 | G5:6 E5:2 C5:4 E5:4 | F#5:2 A5:2 D6:6 C6:2 B5:2 A5:2 | B5:8 G5:4 E5:4 | E5:2 G5:2 B5:6 C6:2 B5:2 A5:2 | G5:4 C6:4 E6:6 D6:2 | C6:4 A5:4 E5:2 A5:2 C6:4 | B5:6 A5:2 F#5:4 D#5:4 | D5:4 G5:4 B5:8 | A5:6 G5:2 F#5:4 D5:4 | E5:4 G5:4 C6:6 B5:2 | B5:4 A5:2 G5:2 D5:8 | C6:6 B5:2 A5:4 E5:4 | B5:6 A5:2 G5:4 E5:4 | G5:2 A5:2 B5:2 C6:2 D6:2 C6:2 B5:2 A5:2 | F#5:4 A5:4 D6:8 | D#5 F#5 B5 F#5 D#5 F#5 B5 F#5 A5:3 B5:3 C6:2 | B5:3 A5:3 F#5:2 D#5:4 B4:4" },
    { wave: "sawtooth", volume: 0.17, notes: "G4:3 G4:3 G4:2 r:4 G4:4 | G4:3 G4:3 G4:2 r:4 G4:4 | G4:3 G4:3 G4:2 r:4 G4:4 | E4:3 E4:3 E4:2 r:4 E4:4 | F#4:3 F#4:3 F#4:2 r:4 F#4:4 | G4:3 G4:3 G4:2 r:4 G4:4 | G4:3 G4:3 G4:2 r:4 G4:4 | E4:3 E4:3 E4:2 r:4 E4:4 | C5:3 C5:3 C5:2 r:4 C5:4 | D#4:3 D#4:3 D#4:2 r:4 D#4:4 | B4:3 B4:3 B4:2 r:4 B4:4 | F#4:3 F#4:3 F#4:2 r:4 F#4:4 | E4:3 E4:3 E4:2 r:4 E4:4 | B4:3 B4:3 B4:2 r:4 B4:4 | C5:3 C5:3 C5:2 r:4 C5:4 | G4:3 G4:3 G4:2 r:4 G4:4 | E4:3 E4:3 E4:2 r:4 E4:4 | F#4:3 F#4:3 F#4:2 r:4 F#4:4 | D#4:3 D#4:3 D#4:2 r:4 D#4:4 | D#4:3 D#4:3 D#4:2 r:4 D#4:4" },
    { wave: "triangle", volume: 0.85, notes: "E2:2 E2 E3 E2:2 E3:2 E2:2 E2 E3 E2:2 E3:2 | E2:2 E2 E3 E2:2 E3:2 E2:2 E2 E3 E2:2 E3:2 | E2:2 E2 E3 E2:2 E3:2 E2:2 E2 E3 E2:2 E3:2 | C2:2 C2 C3 C2:2 C3:2 C2:2 C2 C3 C2:2 C3:2 | D2:2 D2 D3 D2:2 D3:2 D2:2 D2 D3 D2:2 D3:2 | E2:2 E2 E3 E2:2 E3:2 E2:2 E2 E3 E2:2 E3:2 | E2:2 E2 E3 E2:2 E3:2 E2:2 E2 E3 E2:2 E3:2 | C2:2 C2 C3 C2:2 C3:2 C2:2 C2 C3 C2:2 C3:2 | A1:2 A1 A2 A1:2 A2:2 A1:2 A1 A2 A1:2 A2:2 | B1:2 B1 B2 B1:2 B2:2 B1:2 B1 B2 B1:2 B2:2 | G1:2 G1 G2 G1:2 G2:2 G1:2 G1 G2 G1:2 G2:2 | D2:2 D2 D3 D2:2 D3:2 D2:2 D2 D3 D2:2 D3:2 | C2:2 C2 C3 C2:2 C3:2 C2:2 C2 C3 C2:2 C3:2 | G1:2 G1 G2 G1:2 G2:2 G1:2 G1 G2 G1:2 G2:2 | A1:2 A1 A2 A1:2 A2:2 A1:2 A1 A2 A1:2 A2:2 | E2:2 E2 E3 E2:2 E3:2 E2:2 E2 E3 E2:2 E3:2 | C2:2 C2 C3 C2:2 C3:2 C2:2 C2 C3 C2:2 C3:2 | D2:2 D2 D3 D2:2 D3:2 D2:2 D2 D3 D2:2 D3:2 | B1:2 B1 B2 B1:2 B2:2 B1:2 B1 B2 B1:2 B2:2 | B1:2 B1 B2 B1:2 B2:2 B1:2 B1 B2 B1:2 B2:2" },
    { wave: "sine", volume: 0.4, notes: "E2 r r E2 r r E2 r" },
    { wave: "noise", volume: 0.3, notes: "x r x r x x x r" },
  ],
};

/** 曲を速くして、高い旋律を重ねたもの（進化したボスの曲。GD 57 章） @param {Song} song @param {number} rate @returns {Song} */
const rise = (song, rate) => {
  const lead = song.tracks[0];
  const higher = lead.notes.replace(/([A-G][#b]?)(\d)/g, (_, n, o) => `${n}${Number(o) + 1}`);
  return { bpm: Math.round(song.bpm * rate), tracks: [...song.tracks, { wave: "triangle", volume: (lead.volume ?? 1) * 0.5, notes: higher }] };
};

/** 大ボスの曲（data/bosses.js の song から引く）と、中ボス戦の曲（data/midbosses.js の MIDBOSS_MUSIC）、ぬしの緊急曲（data/nushi.js の NUSHI_SONG） @type {Readonly<Record<string, Song>>} */
export const BOSS_SONGS = Object.freeze({ ironLord, deepPulse, galeSong, wingSong, sootDance, abyssTide, nushiAlarm, gatekeeper,
  ironLordRise: rise(ironLord, 1.14), galeSongRise: rise(galeSong, 1.16), wingSongRise: rise(wingSong, 1.1), sootDanceRise: rise(sootDance, 1.16), abyssTideRise: rise(abyssTide, 1.15) });
