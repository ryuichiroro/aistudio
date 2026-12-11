// 演出の時間・強さ・色（GD 13 章）。時間はミリ秒、大きさはマス単位。色は @kit/styles のトークンだけ。
import { COLOR } from "@kit/styles";

export const FX = Object.freeze({
  /** 攻撃する側の踏み込み */
  lunge: Object.freeze({ duration: 140, amplitude: 0.3 }),
  /** 斬撃（プレイヤー・仲間の命中）と衝撃（敵の命中） */
  strike: Object.freeze({ duration: 180 }),
  /** 受けた側の白い点滅 */
  blink: Object.freeze({ duration: 200, times: 2 }),
  /** 数字のポップアップ（浮かぶ高さはマス） */
  popup: Object.freeze({ duration: 520, rise: 0.6, fontCells: 0.45 }),
  /** 倒したときのパーティクル */
  defeat: Object.freeze({ duration: 380, count: 10, distance: 0.7, sizeCells: 0.12 }),
  /** レベルアップの光 */
  levelUp: Object.freeze({ duration: 520 }),
  /** スキルを使ったときの光 */
  skill: Object.freeze({ glow: 300 }),
  /** 中ボスが気づいたときの頭上の「！」（GD 26.5） */
  notice: Object.freeze({ duration: 900 }),
  /** 同じターンの事実を少しずつずらして見せる間隔 */
  stagger: 70,
  /** ボス部屋に入ったときの揺れと名前の表示 */
  bossEnter: Object.freeze({ shake: Object.freeze({ duration: 420, amplitude: 0.18 }), banner: 1800 }),
  /** ボスを倒したときのフラッシュと、クリア画面を出すまでの間 */
  bossDefeat: Object.freeze({ flash: Object.freeze({ duration: 320, peak: 0.85 }), endDelay: 900 }),
  /** ボスのオーラ（明滅の周期と濃さ）。ボスは通常の bossScale 倍で描く */
  aura: Object.freeze({ periodMs: 1400, minAlpha: 0.12, maxAlpha: 0.32, radius: 1.1 }),
  bossScale: 2,
  /** 轟きの札の揺れとフラッシュ */
  blast: Object.freeze({ shake: Object.freeze({ duration: 260, amplitude: 0.12 }), flash: Object.freeze({ duration: 200, peak: 0.45 }) }),
  /** 同じ入力がこの間隔より早く続いたら（押しっぱなし）speed 倍で早送り */
  fastForward: Object.freeze({ speed: 3, repeatWindowMs: 260 }),
  /** 「動きを減らす」設定での弱め方（揺れ・フラッシュ・踏み込みの強さ、長さ） */
  reduced: Object.freeze({ strength: 0.35, durationScale: 0.6 }),
});

export const FX_COLORS = Object.freeze({
  flash: COLOR.text,
  blink: COLOR.text,
  damage: COLOR.text,
  playerDamage: COLOR.danger,
  heal: COLOR.success,
  miss: COLOR.muted,
  sleep: COLOR.accent,
  skill: COLOR.accent,
  notice: COLOR.danger,
  poison: COLOR.success,
  bind: COLOR.muted,
  slash: COLOR.text,
  impact: COLOR.danger,
  particle: COLOR.text,
  glow: COLOR.accent,
  aura: COLOR.danger,
  banner: COLOR.danger,
  outline: COLOR.void,
});

export const FX_TEXT = Object.freeze({
  miss: "ミス",
  sleep: "Zz",
  poison: "毒",
  bind: "足止め",
  notice: "！",
  /** @param {string} name スキルの名前 */
  skill: (name) => name,
  /** @param {number} n */
  damage: (n) => String(n),
  /** @param {number} n */
  heal: (n) => `+${n}`,
});
