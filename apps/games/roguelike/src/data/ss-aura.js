// SS ランクのオーラの見た目（GD 191 章）: 体の輪郭から立ちのぼる金色の炎・火の粉・足元の金の輪。色は @kit/styles のトークンだけ。
import { COLOR } from "@kit/styles";

/** 一覧やカードの絵の四辺でオーラに空ける余白（ドット）。 */
export const PORTRAIT_MARGIN = 2;
/** 角や炎が絵の枠の上へはみ出してよい高さの上限（px。カードの内側の余白に収まる大きさ。実際は 1 ドットまで）。 */
export const PORTRAIT_TOP_ROOM = 4;

/** 「戦闘演出」の設定ごとに出すもの（輪はいつも出す） @type {Readonly<Record<keyof typeof import("./fx.js").QUALITY, Readonly<{ flame: boolean, embers: boolean }>>>} */
export const SS_PARTS = Object.freeze({
  normal: Object.freeze({ flame: true, embers: true }),
  light: Object.freeze({ flame: true, embers: false }),
  off: Object.freeze({ flame: false, embers: false }),
});

/**
 * 長さの単位は、とくに書かなければ 16 ドットの絵の 1 ドット。
 * flame 炎: core 体に沿う明るい縁の色と太さ、color・alpha 外側の色と濃さ、width 外側の太さ、tongue 先が伸びる長さ、frames・frameMs コマの数と長さ、pulse 脈打つ周期と濃さ、
 * embers 火の粉: 数、1 つが次に出るまで cycleMs、上がりきるまで riseMs、足元 bottom から rise だけ上がり横へ drift 揺れる（絵に対する割合）、size 大きさ、
 * ring 足元の輪: width 線の太さ、small・medium・large 影（ACTOR_SHADOW）の大きさごとの直径。card は絵のカードでの直径
 */
export const SS_AURA = Object.freeze({
  flame: Object.freeze({
    core: COLOR.white, coreWidth: 1, color: COLOR.accent, alpha: 0.75, width: 1, tongue: 5, frames: 8, frameMs: 130,
    pulse: Object.freeze({ periodMs: 2600, min: 0.6, max: 1 }),
  }),
  embers: Object.freeze({ color: COLOR.accent, count: 4, cycleMs: 3200, riseMs: 1100, bottom: 0.7, rise: 1.2, drift: 0.08, size: 2 }),
  ring: Object.freeze({
    color: COLOR.accent, alpha: 0.95, width: 1,
    small: Object.freeze({ width: 18, height: 8 }), medium: Object.freeze({ width: 18, height: 8 }), large: Object.freeze({ width: 34, height: 12 }),
    card: Object.freeze({ width: 18, height: 6 }),
  }),
});
