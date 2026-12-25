// 演出の時間・強さ・色（GD 13 章）。時間はミリ秒、大きさはマス単位。色は @kit/styles のトークンだけ。
import { COLOR } from "@kit/styles";
import { BURN_TEXT } from "./burn.js";

export const FX = Object.freeze({
  /** 攻撃する側の踏み込み */
  lunge: Object.freeze({ duration: 140, amplitude: 0.3 }),
  /** 仲間の援護（GD 223 章）: 前の味方の横まで大きく踏み込み、体が光る。長さは普通の踏み込みと同じで、あとの出来事を待たせない */
  support: Object.freeze({ lunge: Object.freeze({ duration: 140, amplitude: 0.7 }), glow: 420, popup: 900 }),
  /** 斬撃（プレイヤー・仲間の命中）と衝撃（敵の命中） */
  strike: Object.freeze({ duration: 180 }),
  /** 同じ相手への 2 発目（追い風の双剣。GD 80 章）: 1 発目から待つ時間と、数字を横へずらす幅（マス） */
  again: Object.freeze({ delay: 170, shift: 0.4 }),
  /** 毒のダメージ（GD 121 章）: ほかの演出のあとに待つ時間、光る時間、数字の出ている時間、毒の数字から炎上の数字までの間（GD 262 章） */
  venom: Object.freeze({ delay: 260, glow: 420, popup: 800, burnAfter: 420 }),
  /** 受けた側の白い点滅 */
  blink: Object.freeze({ duration: 200, times: 2 }),
  /** 数字と文字のポップアップ（マス）。from は出る高さ（マスの中心から下へ）、rise は浮かぶ高さ。頭上の効果の印と、足元の HP バーの間だけを動く（GD 238 章） */
  popup: Object.freeze({ duration: 520, from: 0.12, rise: 0.07, fontCells: 0.42 }),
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
  /** ぬし専用モンスターの住みかに近づいた警告: 2 回のフラッシュ（every ミリ秒ごと）と揺れ、文字（GD 91 章） */
  danger: Object.freeze({ flash: Object.freeze({ duration: 420, peak: 0.45 }), every: 480, shake: Object.freeze({ duration: 420, amplitude: 0.14 }), banner: 2600 }),
  /** 大ボスのギミックのヒントの大きな文字（GD 102 章） */
  hint: Object.freeze({ banner: 2600 }),
  /** 大ボスが予告したマスの赤い明滅（GD 25 章） */
  omen: Object.freeze({ periodMs: 520, minAlpha: 0.18, maxAlpha: 0.5 }),
  /** 落ちてくる岩の予告（GD 115 章）: 影と、その上でゆれる岩（大きさ・高さ・ゆれ幅はマスに対する割合） */
  rockOmen: Object.freeze({ periodMs: 700, size: 0.34, top: 0.16, sway: 0.1, shadow: Object.freeze({ w: 0.6, h: 0.22, y: 0.78, alpha: 0.55 }) }),
  /** 大ボスの形態変化（揺れ・フラッシュ・名前の表示） */
  phase: Object.freeze({ shake: Object.freeze({ duration: 500, amplitude: 0.2 }), flash: Object.freeze({ duration: 360, peak: 0.7 }), banner: 1600 }),
  /** 大ボスの進化（GD 57 章）: phase より強い揺れとフラッシュ、属性の波（waves 回、every ミリ秒ごと、radius マス）、名前の表示 */
  evolve: Object.freeze({ shake: Object.freeze({ duration: 900, amplitude: 0.3 }), flash: Object.freeze({ duration: 600, peak: 0.9 }), banner: 2200, waves: 3, every: 180, radius: 4 }),
  /** 轟きの札の揺れとフラッシュ */
  blast: Object.freeze({ shake: Object.freeze({ duration: 260, amplitude: 0.12 }), flash: Object.freeze({ duration: 200, peak: 0.45 }) }),
  /** 同じ入力がこの間隔より早く続いたら（押しっぱなし）speed 倍で早送り */
  fastForward: Object.freeze({ speed: 3, repeatWindowMs: 260 }),
  /** 「動きを減らす」設定での弱め方（揺れ・フラッシュ・踏み込みの強さ、長さ） */
  reduced: Object.freeze({ strength: 0.35, durationScale: 0.6 }),
});

/**
 * 景色の舞う粒（GD 22.2）: 景色の count は perCells マスあたりの数。「動きを減らす」では数を reducedCount 倍・速さを reducedSpeed 倍。
 * alpha 濃さ、twinkleSpeed 明滅の速さ（1 秒あたりのラジアン）、frameMs 盤面を描き直す間隔（粒を動かすため）
 */
export const AMBIENT = Object.freeze({ perCells: 221, reducedCount: 0.4, reducedSpeed: 0.3, alpha: 0.7, twinkleSpeed: 2.5, frameMs: 50 });

/** 階に入ったときの景色の名前の表示（ミリ秒） */
export const FLOOR_BANNER = Object.freeze({ duration: 1800 });

/** 満腹度の警告の大きな文字（GD 67 章）: 出ている時間（ms） */
export const HUNGER_BANNER = Object.freeze({ duration: 2000 });

export const QUALITY = Object.freeze({ normal: "通常", light: "軽量", off: "OFF" });
export const COMBAT = Object.freeze({
  setting: "戦闘演出", gold: COLOR.accent, rim: COLOR.cold, white: COLOR.text,
  recoil: { base: 0.08, extra: 0.16, full: 50, duration: 155 },
  sparks: 7, fragments: 40, lightRatio: 0.35,
  lane: 1, pop: 0.2, echo: 0.38,
});

/** 会心の命中後の演出。時間はミリ秒、図形は 16 ドットの 1 マスを基準に指定する。 */
export const CRITICAL_FX = Object.freeze({
  duration: 230, stop: 60, shake: { duration: 90, amplitude: 0.15 },
  particleVelocity: 3,
  reduced: { alpha: 0.45, size: 0.7 },
  core: { duration: 67, hold: 24, size: 7, flare: 11, width: 4, color: COLOR.white, rim: COLOR.accent },
  rays: {
    angles: [-Math.PI / 2, Math.PI / 2, -Math.PI / 4, 3 * Math.PI / 4], lengths: [23, 17, 27, 22],
    width: 4, edgeWidth: 1.5, decay: 1.9, color: COLOR.blood, edge: COLOR.danger,
  },
  band: { back: 17, reach: 34, width: 8, peak: 0.38, decay: 1.65, color: COLOR.blood, edge: COLOR.danger, edgeWidth: 4 },
  sparks: { count: 24, reach: 19, size: 2.1, alpha: 0.95, colors: /** @type {const} */ ([COLOR.accent, COLOR.danger, COLOR.white]) },
  blood: { duration: 210, intensity: 1.35 },
  popup: { scale: 1.8, height: 0.95, rise: 0.42, bounce: 0.23, punch: 0.15, beat: 0.46, outline: 1.45 },
  growth: { headStart: 0.68, speed: 3 },
});

export const FX_COLORS = Object.freeze({
  floorBanner: COLOR.text,
  flash: COLOR.text,
  blink: COLOR.text,
  damage: COLOR.text,
  playerDamage: COLOR.danger,
  heal: COLOR.success,
  miss: COLOR.decor,
  sleep: COLOR.accent,
  skill: COLOR.accent,
  notice: COLOR.danger,
  support: COLOR.success,
  poison: COLOR.rare,
  bind: COLOR.decor,
  enchant: COLOR.rare,
  haze: COLOR.decor,
  burn: COLOR.hot,
  weaken: COLOR.rare,
  slash: COLOR.text,
  impact: COLOR.danger,
  particle: COLOR.text,
  glow: COLOR.accent,
  danger: COLOR.danger,
  hunger: Object.freeze({ hungry: COLOR.hot, famished: COLOR.danger, starving: COLOR.danger }),
  omen: COLOR.danger,
  rock: Object.freeze({ body: COLOR.decor, edge: COLOR.void }),
  banner: COLOR.danger,
  hint: COLOR.accent,
  outline: COLOR.void,
});

export const FX_TEXT = Object.freeze({
  miss: "ミス",
  /** 当たったのにダメージが 0（大ボスの守りが固い間。GD 101 章） */
  blocked: "効かない！",
  sleep: "Zz",
  poison: "毒",
  /** @param {number} n 毒のダメージ */
  venom: (n) => `毒 −${n}`,
  /** @param {number} n 炎上のダメージ */
  burnt: (n) => `炎上 −${n}`,
  bind: "足止め",
  enchant: "魅了",
  haze: "かすみ",
  /** @param {number} [stage] 炎上の段階 */
  burn: (stage) => (stage ? BURN_TEXT.name(stage) : "炎上"),
  weaken: "弱体",
  notice: "！",
  support: "援護！",
  guard: "かばう！",
  counter: "反撃！",
  crash: "激突！",
  /** @param {number} stars ぬし専用モンスターの危険度（5 まで。GD 91 章） */
  danger: (stars) => `⚠ 危険 ${"★".repeat(stars)}${"☆".repeat(5 - stars)}`,
  hunger: Object.freeze({ hungry: "お腹が空いてきた", famished: "空腹で倒れそう！", starving: "空腹で HP が減る！" }),
  /** @param {number} n */
  waypoint: (n) => `道しるべ ${n}`,
  chest: "宝箱",
  /** @param {number} floor @param {string} name 景色の名前 */
  floor: (floor, name) => `${floor}F ${name}`,
  /** @param {string} name スキルの名前 */
  skill: (name) => name,
  /** @param {number} n */
  damage: (n) => String(n),
  /** @param {number} n */
  heal: (n) => `+${n}`,
});
