// 仲間になった音（GD 274 章）: 相手の格ごとの 6 種類のファンファーレと、色違いが重なったときに続けるきらめき。どの相手にどれを鳴らすかは ui/join-sound.js。
// 種類ごとに旋律・楽器・組み立てを変える（音量や高さだけの違いにしない）。BGM と効果音が 100% でも割れない決まりは test/join-sound.test.js。
import { effectMs } from "@kit/sound";

/** @typedef {import("@kit/sound").Tone} Tone */
/** @typedef {"normal" | "nushi" | "shiny" | "midboss" | "lord" | "boss"} JoinRank */

/** 音量をまとめて gain 倍にする（6 種類の聞こえる大きさをそろえる） @type {(tones: Tone[], gain?: number) => readonly Tone[]} */
const sfx = (tones, gain = 1) => Object.freeze(tones.map((t) => Object.freeze({ ...t, volume: Math.round((t.volume ?? 1) * gain * 1000) / 1000 })));

/** 弾く音: 三角波の芯に、矩形波を薄く重ねる @param {number} freq @param {number} at @param {number} duration @param {number} volume @returns {Tone[]} */
const pluck = (freq, at, duration, volume) => [
  { wave: "triangle", freq, at, duration, volume, decay: true }, { wave: "square", freq, at, duration, volume: volume * 0.55, decay: true, cutoff: 3200 },
];
/** 太鼓: 低い胴と、小さいスピーカーでも聞こえる中域の胴と、皮の一打 @param {number} at @param {number} power @returns {Tone[]} */
const drum = (at, power) => [
  { wave: "triangle", freq: 170, freqEnd: 60, at, duration: 240, volume: 0.34 * power, decay: true },
  { wave: "triangle", freq: 420, freqEnd: 190, at, duration: 130, volume: 0.3 * power, decay: true },
  { wave: "noise", freq: 1900, freqEnd: 500, at, duration: 110, volume: 0.18 * power, decay: true },
];
/** きらめく鈴: 正弦波と、薄い 1 オクターブ上 @param {number} freq @param {number} at @param {number} duration @param {number} volume @returns {Tone[]} */
const bell = (freq, at, duration, volume) => [
  { wave: "sine", freq, at, duration, volume, decay: true }, { wave: "triangle", freq: freq / 2, at, duration: duration * 0.6, volume: volume * 0.4, decay: true },
];
/** 金管: のこぎり波を丸め、わずかにずらした 2 本で厚くする @param {number} freq @param {number} at @param {number} duration @param {number} volume @param {boolean} [decay] @returns {Tone[]} */
const brass = (freq, at, duration, volume, decay = false) => [
  { wave: "sawtooth", freq, at, duration, volume: volume * 0.6, attack: 22, cutoff: 2100, decay },
  { wave: "sawtooth", freq: freq * 1.004, at, duration, volume: volume * 0.4, attack: 34, cutoff: 1500, decay },
];
/** うなる響き: 少しだけ高さの違う正弦波 2 本が、ゆっくり揺れる @param {number} freq @param {number} at @param {number} duration @param {number} volume @returns {Tone[]} */
const haze = (freq, at, duration, volume) => [
  { wave: "sine", freq, at, duration, volume, attack: 110, decay: true }, { wave: "sine", freq: freq + 5, at, duration, volume: volume * 0.8, attack: 110, decay: true },
];

/** 6 種類のファンファーレ @type {Readonly<Record<JoinRank, readonly Tone[]>>} */
export const JOIN_SFX = Object.freeze({
  // 通常（約 1 秒）: 弾む 4 音。跳んで、少し戻って、上で笑う
  normal: sfx([
    ...pluck(587, 0, 150, 0.46), ...pluck(880, 120, 150, 0.42), ...pluck(740, 240, 130, 0.38),
    ...pluck(1175, 350, 650, 0.44), { wave: "triangle", freq: 740, at: 350, duration: 560, volume: 0.2, decay: true },
  ], 1.25),
  // ぬし（約 1.5 秒）: 太鼓の一打。空いた 5 度の角笛が、足を踏みしめて 3 段上がる
  nushi: sfx([
    ...drum(0, 1),
    ...[[330, 220, 110], [330, 360, 110], [392, 500, 170], [440, 690, 150]].flatMap(([f, at, d]) => [
      /** @type {Tone} */ ({ wave: "square", freq: f, at, duration: d, volume: 0.36, cutoff: 1800 }), /** @type {Tone} */ ({ wave: "square", freq: f * 1.5, at, duration: d, volume: 0.3, cutoff: 2400 }),
    ]),
    ...drum(860, 0.9),
    { wave: "square", freq: 494, at: 860, duration: 640, volume: 0.4, decay: true, cutoff: 2400 }, { wave: "square", freq: 740, at: 860, duration: 640, volume: 0.36, decay: true, cutoff: 2600 },
  ], 1.25),
  // 色違い（約 1.5 秒）: 鈴が一気に駆け上がり、上でまたたいて散る
  shiny: sfx([
    ...[831, 988, 1109, 1319, 1480, 1661, 1976].flatMap((f, i) => bell(f, i * 60, 170, 0.36)),
    ...bell(1661, 440, 150, 0.34), ...bell(1976, 550, 150, 0.34), ...bell(1661, 660, 150, 0.32),
    ...bell(2093, 780, 720, 0.36), { wave: "sine", freq: 1319, at: 780, duration: 700, volume: 0.24, decay: true }, { wave: "sine", freq: 1661, at: 860, duration: 600, volume: 0.2, decay: true },
  ], 1.8),
  // 中ボス（約 2 秒）: 金管の付点のリズム。胸を張って上がり、和音で締める
  midboss: sfx([
    ...brass(349, 0, 260, 0.6), ...brass(349, 290, 90, 0.6), ...brass(466, 400, 280, 0.62), ...brass(587, 400, 280, 0.3),
    ...brass(523, 700, 130, 0.62), ...brass(587, 850, 260, 0.64), ...brass(466, 850, 260, 0.32),
    ...brass(698, 1130, 870, 0.5, true), ...brass(587, 1130, 870, 0.32, true), ...brass(466, 1130, 870, 0.32, true),
    { wave: "triangle", freq: 233, freqEnd: 200, at: 1130, duration: 300, volume: 0.24, decay: true },
  ], 1.65),
  // ぬし専用（約 2 秒）: 吸い込まれる笛のあと、揺れる響きが 4 度ずつ重なって浮かび、澄まない鐘が 1 つ
  lord: sfx([
    { wave: "sine", freq: 262, freqEnd: 784, duration: 420, volume: 0.42, attack: 200 }, { wave: "noise", freq: 500, freqEnd: 3200, duration: 420, volume: 0.12, attack: 300 },
    ...haze(392, 400, 1500, 0.2), ...haze(554, 600, 1350, 0.22), ...haze(740, 800, 1200, 0.22), ...haze(1047, 1000, 1000, 0.2),
    { wave: "sine", freq: 1480, at: 1200, duration: 800, volume: 0.24, decay: true }, { wave: "sine", freq: 2003, at: 1200, duration: 420, volume: 0.1, decay: true }, { wave: "triangle", freq: 613, at: 1200, duration: 600, volume: 0.12, decay: true },
  ], 1.6),
  // 大ボス（約 3 秒）: だんだん速くなる太鼓と、せり上がる音で溜める。一瞬止まり、金管と鈴とシンバルが一気に開けて、もう 1 段上がる
  boss: sfx([
    ...[0, 230, 420, 570, 690, 790].flatMap((at, i) => drum(at, 0.5 + i * 0.05)),
    { wave: "sawtooth", freq: 196, freqEnd: 587, duration: 880, volume: 0.36, attack: 420, cutoff: 1600 },
    ...drum(960, 0.7), { wave: "noise", freq: 7000, freqEnd: 2500, at: 960, duration: 700, volume: 0.16, decay: true },
    ...brass(587, 960, 300, 0.5), ...brass(440, 960, 300, 0.24), ...brass(740, 1280, 140, 0.56), ...brass(880, 1440, 260, 0.56), ...brass(587, 1440, 260, 0.26),
    ...brass(988, 1720, 170, 0.56), ...brass(659, 1720, 170, 0.26),
    ...drum(1910, 0.6), { wave: "noise", freq: 7000, freqEnd: 2000, at: 1910, duration: 900, volume: 0.14, decay: true },
    ...brass(1175, 1910, 1090, 0.36, true), ...brass(880, 1910, 1090, 0.24, true), ...brass(740, 1910, 1090, 0.22, true), ...brass(587, 1910, 1090, 0.2, true),
    ...bell(1480, 2080, 260, 0.2), ...bell(1760, 2210, 260, 0.2), ...bell(2349, 2340, 640, 0.2),
  ], 1.85),
});

/** 色違いが重なったとき、格の音のあとに続けるきらめき（約 0.6 秒。色違いの音の駆け上がりを短くしたもの） */
export const JOIN_SPARKLE = sfx([
  ...bell(1319, 0, 150, 0.36), ...bell(1661, 60, 150, 0.36), ...bell(1976, 120, 150, 0.36), ...bell(1661, 210, 130, 0.3), ...bell(2093, 290, 330, 0.38),
], 1.8);

/** 格の音のうしろに、きらめきをつなぐ @param {readonly Tone[]} base @returns {readonly Tone[]} */
const withSparkle = (base) => {
  const end = effectMs(base);
  return sfx([...base, ...JOIN_SPARKLE.map((t) => ({ ...t, at: (t.at ?? 0) + end }))]);
};

/**
 * 鳴らす音の名前 → 音と、だれが仲間になったとき（試聴の見出し）。通常の色違いは「色違い」、ほかの格の色違いは Shiny の付いた名前。
 * @type {Readonly<Record<"joinNormal" | "joinNushi" | "joinShiny" | "joinMidboss" | "joinLord" | "joinBoss" | "joinNushiShiny" | "joinMidbossShiny" | "joinLordShiny" | "joinBossShiny", Readonly<{ tones: readonly Tone[], use: string }>>>}
 */
export const JOIN_SOUNDS = Object.freeze({
  joinNormal: { tones: JOIN_SFX.normal, use: "通常" },
  joinNushi: { tones: JOIN_SFX.nushi, use: "ぬし" },
  joinShiny: { tones: JOIN_SFX.shiny, use: "色違い" },
  joinMidboss: { tones: JOIN_SFX.midboss, use: "中ボス" },
  joinLord: { tones: JOIN_SFX.lord, use: "ぬし専用" },
  joinBoss: { tones: JOIN_SFX.boss, use: "大ボス" },
  joinNushiShiny: { tones: withSparkle(JOIN_SFX.nushi), use: "ぬし ＋ 色違い" },
  joinMidbossShiny: { tones: withSparkle(JOIN_SFX.midboss), use: "中ボス ＋ 色違い" },
  joinLordShiny: { tones: withSparkle(JOIN_SFX.lord), use: "ぬし専用 ＋ 色違い" },
  joinBossShiny: { tones: withSparkle(JOIN_SFX.boss), use: "大ボス ＋ 色違い" },
});
/** @typedef {keyof typeof JOIN_SOUNDS} JoinSound */

/** 鳴らし方: solo は重ならない組の名前（続けて仲間になったら前を消す）、duck は鳴っている間の BGM の割合、cutMs は次の大事な決定音にゆずって消える長さ（ミリ秒） */
export const JOIN_PLAY = Object.freeze({ solo: "join", duck: 0.5, cutMs: 120 });

/** 試聴ページの「仲間になった音」の欄 */
export const JOIN_SHEET = Object.freeze({
  id: "join", title: "仲間になった音", note: "下の曲を流したまま、押し比べられます。鳴っている間は、ゲームと同じように曲が少し下がります。",
  play: "鳴らす",
});
