// 効果音の合成パラメータ・設定の既定値・音の設定画面の文言（GD 14 章）。時間はミリ秒、周波数は Hz。
// Tone: { wave, freq, freqEnd?, at?, duration, volume? }（@kit/sound）。ファミコン風に矩形波・三角波・ノイズだけを使う
import { SAVE_KEYS } from "./save-keys.js";
import { ART_SFX } from "./art-sound.js";

/** @typedef {import("@kit/sound").Tone} Tone */

/** @type {(tones: Tone[]) => readonly Tone[]} */
const sfx = (tones) => Object.freeze(tones.map((t) => Object.freeze(t)));

/** 効果音の一覧 */
export const SFX = Object.freeze({
  ...ART_SFX, // 大技（GD 249.7）
  step: sfx([{ wave: "triangle", freq: 140, freqEnd: 90, duration: 40, volume: 0.35 }]),
  swing: sfx([{ wave: "noise", freq: 3000, freqEnd: 900, duration: 60, volume: 0.25 }]),
  hit: sfx([{ wave: "square", freq: 320, freqEnd: 110, duration: 80, volume: 0.6 }, { wave: "noise", freq: 2500, duration: 60, volume: 0.5 }]),
  miss: sfx([{ wave: "triangle", freq: 600, freqEnd: 900, duration: 70, volume: 0.4 }]),
  hurt: sfx([{ wave: "square", freq: 180, freqEnd: 70, duration: 140, volume: 0.7 }, { wave: "noise", freq: 1200, duration: 100, volume: 0.5 }]),
  defeat: sfx([{ wave: "noise", freq: 4000, freqEnd: 200, duration: 260, volume: 0.6 }, { wave: "square", freq: 440, freqEnd: 110, duration: 200, volume: 0.35 }]),
  levelUp: sfx([
    { wave: "square", freq: 523, duration: 80, volume: 0.45 }, { wave: "square", freq: 659, at: 80, duration: 80, volume: 0.45 },
    { wave: "square", freq: 784, at: 160, duration: 80, volume: 0.45 }, { wave: "square", freq: 1047, at: 240, duration: 220, volume: 0.45 },
  ]),
  pickup: sfx([{ wave: "square", freq: 988, duration: 50, volume: 0.35 }, { wave: "square", freq: 1319, at: 50, duration: 90, volume: 0.35 }]),
  use: sfx([{ wave: "triangle", freq: 440, freqEnd: 880, duration: 160, volume: 0.55 }]),
  heal: sfx([{ wave: "triangle", freq: 660, duration: 90, volume: 0.5 }, { wave: "triangle", freq: 880, at: 90, duration: 160, volume: 0.5 }]),
  blast: sfx([{ wave: "noise", freq: 6000, freqEnd: 120, duration: 420, volume: 0.9 }]),
  equip: sfx([{ wave: "square", freq: 220, duration: 40, volume: 0.45 }, { wave: "noise", freq: 5000, at: 40, duration: 50, volume: 0.4 }, { wave: "square", freq: 330, at: 70, duration: 70, volume: 0.4 }]),
  join: sfx([
    { wave: "square", freq: 784, duration: 90, volume: 0.4 }, { wave: "square", freq: 988, at: 90, duration: 90, volume: 0.4 },
    { wave: "square", freq: 1175, at: 180, duration: 240, volume: 0.4 },
  ]),
  farewell: sfx([{ wave: "triangle", freq: 659, duration: 140, volume: 0.45 }, { wave: "triangle", freq: 494, at: 140, duration: 260, volume: 0.45 }]),
  epicHit: sfx([{ wave: "noise", freq: 2600, freqEnd: 180, duration: 260, volume: 0.5 }, { wave: "square", freq: 220, freqEnd: 55, duration: 240, volume: 0.3 }, { wave: "triangle", freq: 880, freqEnd: 440, at: 70, duration: 260, volume: 0.35 }]), // エピックの武器の一撃
  hunger: sfx([{ wave: "triangle", freq: 130, duration: 160, volume: 0.6 }, { wave: "triangle", freq: 98, at: 150, duration: 140, volume: 0.6 }, { wave: "triangle", freq: 123, at: 290, duration: 120, volume: 0.55 }, { wave: "triangle", freq: 82, at: 400, duration: 320, volume: 0.6 }]), // お腹が鳴る
  heartbeat: sfx([{ wave: "triangle", freq: 62, freqEnd: 44, duration: 110, volume: 0.5 }, { wave: "triangle", freq: 54, freqEnd: 38, at: 210, duration: 150, volume: 0.36 }]), // 空腹の限界の心音（1 回分。GD 236 章）
  allyDown: sfx([ // 仲間が倒れた: 短調でゆっくり下り、最後は低く長く沈む
    { wave: "triangle", freq: 587, duration: 240, volume: 0.6 }, { wave: "triangle", freq: 523, at: 240, duration: 240, volume: 0.6 },
    { wave: "triangle", freq: 440, at: 480, duration: 300, volume: 0.6 }, { wave: "triangle", freq: 349, at: 780, duration: 300, volume: 0.6 },
    { wave: "triangle", freq: 294, freqEnd: 277, at: 1080, duration: 800, volume: 0.6 }, { wave: "square", freq: 175, at: 1080, duration: 700, volume: 0.15 },
  ]),
  eat: sfx([ // 仲間を食べた: 噛み砕く音 3 回と、飲み込む低い音
    { wave: "noise", freq: 1400, freqEnd: 300, duration: 110, volume: 0.6 }, { wave: "square", freq: 130, freqEnd: 70, duration: 100, volume: 0.35 },
    { wave: "noise", freq: 1100, freqEnd: 250, at: 260, duration: 110, volume: 0.6 }, { wave: "square", freq: 120, freqEnd: 62, at: 260, duration: 100, volume: 0.35 },
    { wave: "noise", freq: 1500, freqEnd: 220, at: 520, duration: 140, volume: 0.6 }, { wave: "triangle", freq: 180, freqEnd: 48, at: 820, duration: 380, volume: 0.8 },
  ]),
  stairs: sfx([
    { wave: "triangle", freq: 523, duration: 90, volume: 0.5 }, { wave: "triangle", freq: 392, at: 90, duration: 90, volume: 0.5 },
    { wave: "triangle", freq: 262, at: 180, duration: 200, volume: 0.5 },
  ]),
  skill: sfx([{ wave: "square", freq: 660, freqEnd: 1320, duration: 120, volume: 0.4 }, { wave: "triangle", freq: 990, at: 90, duration: 120, volume: 0.4 }]),
  learn: sfx([ // スキルを覚えた: 駆け上がって光る
    { wave: "square", freq: 587, duration: 60, volume: 0.4 }, { wave: "square", freq: 880, at: 60, duration: 60, volume: 0.4 },
    { wave: "square", freq: 1175, at: 120, duration: 60, volume: 0.4 }, { wave: "square", freq: 1760, freqEnd: 1780, at: 180, duration: 240, volume: 0.35 },
    { wave: "noise", freq: 7000, freqEnd: 3000, at: 180, duration: 160, volume: 0.15 },
  ]),
  passive: sfx([ // パッシブが身についた: 低く力がこもり、和音が残る
    { wave: "triangle", freq: 131, freqEnd: 262, duration: 220, volume: 0.7 }, { wave: "square", freq: 392, at: 180, duration: 320, volume: 0.28 },
    { wave: "square", freq: 494, at: 220, duration: 280, volume: 0.28 }, { wave: "square", freq: 587, at: 260, duration: 300, volume: 0.28 },
  ]),
  menu: sfx([{ wave: "square", freq: 1200, duration: 30, volume: 0.25 }]),
  confirm: sfx([{ wave: "triangle", freq: 740, freqEnd: 1109, duration: 70, volume: 0.36 }]),
  classPick: sfx([ // クラスを決めた: 低い一打に続いて、力強い和音が立ち上がる
    { wave: "triangle", freq: 196, freqEnd: 65, duration: 170, volume: 0.85 }, { wave: "noise", freq: 5000, freqEnd: 700, duration: 90, volume: 0.4 },
    { wave: "square", freq: 392, at: 60, duration: 80, volume: 0.42 }, { wave: "square", freq: 587, at: 140, duration: 80, volume: 0.42 },
    { wave: "square", freq: 784, at: 220, duration: 300, volume: 0.4 }, { wave: "square", freq: 988, at: 220, duration: 300, volume: 0.24 }, { wave: "triangle", freq: 196, at: 220, duration: 320, volume: 0.65 },
  ]),
  cancel: sfx([{ wave: "triangle", freq: 740, freqEnd: 370, duration: 72, volume: 0.33 }]),
  blocked: sfx([{ wave: "square", freq: 220, freqEnd: 147, duration: 85, volume: 0.24 }]),
  bossAppear: sfx([{ wave: "square", freq: 110, freqEnd: 55, duration: 700, volume: 0.6 }, { wave: "noise", freq: 400, duration: 600, volume: 0.5 }]),
  evolve: sfx([ // 大ボスの進化: 地鳴りから駆け上がって、はじける
    { wave: "noise", freq: 200, freqEnd: 900, duration: 420, volume: 0.6 }, { wave: "square", freq: 82, freqEnd: 660, duration: 420, volume: 0.4 },
    { wave: "noise", freq: 7000, freqEnd: 150, at: 420, duration: 600, volume: 0.8 }, { wave: "square", freq: 440, at: 420, duration: 420, volume: 0.35 },
    { wave: "square", freq: 659, at: 420, duration: 420, volume: 0.3 }, { wave: "triangle", freq: 110, freqEnd: 55, at: 420, duration: 700, volume: 0.8 },
  ]),
  unseal: sfx([
    { wave: "square", freq: 392, duration: 100, volume: 0.45 }, { wave: "square", freq: 523, at: 100, duration: 100, volume: 0.45 },
    { wave: "square", freq: 659, at: 200, duration: 100, volume: 0.45 }, { wave: "triangle", freq: 1047, at: 300, duration: 360, volume: 0.5 },
  ]),
  achievement: sfx([ // 実績達成: 短い連打から駆け上がり、明るい和音が長く残る
    { wave: "square", freq: 784, duration: 70, volume: 0.45 }, { wave: "square", freq: 784, at: 100, duration: 70, volume: 0.45 }, { wave: "square", freq: 784, at: 200, duration: 70, volume: 0.45 },
    { wave: "square", freq: 1047, at: 300, duration: 200, volume: 0.45 }, { wave: "square", freq: 932, at: 510, duration: 130, volume: 0.45 }, { wave: "square", freq: 1175, at: 650, duration: 130, volume: 0.45 },
    { wave: "square", freq: 1319, at: 790, duration: 800, volume: 0.4 }, { wave: "square", freq: 1047, at: 790, duration: 800, volume: 0.25 }, { wave: "square", freq: 784, at: 790, duration: 800, volume: 0.25 },
    { wave: "triangle", freq: 262, at: 300, duration: 480, volume: 0.6 }, { wave: "triangle", freq: 131, at: 790, duration: 900, volume: 0.7 }, { wave: "noise", freq: 7000, freqEnd: 2500, at: 790, duration: 500, volume: 0.25 },
  ]),
  gameOver: sfx([
    { wave: "triangle", freq: 392, duration: 220, volume: 0.6 }, { wave: "triangle", freq: 330, at: 220, duration: 220, volume: 0.6 },
    { wave: "triangle", freq: 262, at: 440, duration: 220, volume: 0.6 }, { wave: "triangle", freq: 196, at: 660, duration: 600, volume: 0.6 },
  ]),
  clear: sfx([
    { wave: "square", freq: 523, duration: 120, volume: 0.45 }, { wave: "square", freq: 659, at: 120, duration: 120, volume: 0.45 },
    { wave: "square", freq: 784, at: 240, duration: 120, volume: 0.45 }, { wave: "square", freq: 1047, at: 360, duration: 500, volume: 0.45 },
    { wave: "triangle", freq: 262, at: 360, duration: 500, volume: 0.6 },
  ]),
});

/** @typedef {keyof typeof SFX} SfxName */
export const SELECTION_SFX = Object.freeze({ cursor: "menu", confirm: "confirm", classPick: "classPick", cancel: "cancel", blocked: "blocked" });
/** @typedef {keyof typeof SELECTION_SFX} SelectionSound */

/** 効果音の鳴らし方: 同じ名前は 1 回の更新で max 回まで（大勢が動いても割れない） */
export const SFX_LIMIT = Object.freeze({ maxSame: 2 });

/** 曲を切り替えるとき、前の曲をフェードアウトしつつ次の曲をフェードインする長さ（ミリ秒。GD 23 章） */
export const MUSIC_FADE_MS = 700;

/** 音の設定: 保存先のキー・形の版・既定値・音量の刻み */
export const SOUND_SETTINGS = Object.freeze({
  storeKey: SAVE_KEYS.sound,
  version: 1,
  defaults: Object.freeze({ bgm: Object.freeze({ volume: 0.5, muted: false }), se: Object.freeze({ volume: 0.7, muted: false }), pauseOnBlur: true }),
  step: 0.1,
});

/** 音の確認用の表示（?audiodebug）: URL の名前、書き直す間隔（ミリ秒）、ない値、本文 */
export const AUDIO_DEBUG = Object.freeze({
  param: "audiodebug", intervalMs: 250, none: "なし",
  /** @param {{ state: string, time: number, session: string, song: string, volume: number, fade: number, recreated: number }} s */
  text: (s) => `state ${s.state}\ntime ${s.time.toFixed(2)}\nsession ${s.session}\n曲 ${s.song}\n音量 ${s.volume.toFixed(2)} × フェード ${s.fade.toFixed(2)}\n作り直し ${s.recreated}`,
});

/** 音の設定画面の文言 */
export const SOUND_TEXT = Object.freeze({
  title: "設定",
  bgm: "BGM",
  se: "効果音",
  down: "−",
  up: "＋",
  mute: "消音",
  unmute: "消音中",
  pauseOnBlur: "ほかのウィンドウを操作中は止める",
  on: "ON",
  off: "OFF",
  /** @param {number} v 0〜1 */
  percent: (v) => `${Math.round(v * 100)}%`,
});

/** 開発用ページの試聴（GD 23 章） */
export const MUSIC_SHEET = Object.freeze({
  title: "曲の試聴",
  stop: "止める",
  /** @param {string} theme 景色の名前 @param {string} song 曲の名前 */
  normal: (theme, song) => `${theme}（${song}）`,
  /** @param {string} boss ボスの名前 @param {string} song 曲の名前 */
  boss: (boss, song) => `${boss}（${song}）`,
  midboss: "中ボス戦: gatekeeper",
  nushi: "ぬし: nushiAlarm",
  darkMeal: "仲間を食べたとき（darkMeal）",
});
