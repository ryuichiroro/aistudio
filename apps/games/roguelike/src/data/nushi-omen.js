// ぬしがいる階の、画面の縁の演出（GD 272 章）の数値と色。いつどの段階かは ui/nushi-omen.js が決める。時間はミリ秒。
import { COLOR } from "@kit/styles";

/** 段階: none いない（か、姿を隠している）、floor 同じ階、room 同じ部屋 */
export const OMEN_STAGE = Object.freeze({ none: 0, floor: 1, room: 2 });

/**
 * 縁の色。opacity は段階ごとの濃さ、dim は危険の知らせ（HP・空腹）が出ている間に掛ける数、clear は何も乗せない真ん中の広さ（%）。
 * pulseMs は同じ階での脈の周期で、roomRate は同じ部屋で脈と霧を速める倍率。pulseTo は脈で薄くなる割合。fadeMs は段階の切り替わり、clearMs は晴れるまで
 */
export const OMEN_VEIL = Object.freeze({
  opacity: Object.freeze([0, 0.55, 0.85]), dim: 0.5, clear: 52,
  pulseMs: 4000, roomRate: 2, pulseTo: 0.6, fadeMs: 900, clearMs: 600,
  color: `color-mix(in srgb, ${COLOR.blood} 52%, ${COLOR.void})`,
  lordColor: `color-mix(in srgb, color-mix(in srgb, ${COLOR.rare} 45%, #5a1fa8) 50%, ${COLOR.void})`,
});

/** 紫の霧（作り置きの絵を 2 枚、ずらして漂わせる）: size 絵の一辺（px）、puffs 1 枚の霧の数、spread 縁からの広がりと radius 霧の大きさ（絵に対する割合）、over 枠からはみ出させる幅（%）、drift 動く幅（%）、driftMs 往復 */
export const OMEN_MIST = Object.freeze({
  size: 192, puffs: 26, spread: 0.13, radius: 0.11, alpha: 0.34, over: 7, drift: 5, driftMs: Object.freeze([11000, 15000]),
  colors: Object.freeze(["150, 92, 214", "84, 40, 140"]),
});

/** 気づいたとき（階ごとに 1 回）: 一瞬暗くなり、小さく揺れ、縁を光が走る。shakePx は揺れの幅、light は光の大きさ（盤面の短い辺に対する割合） */
export const OMEN_ENTER = Object.freeze({
  ms: 1000, dark: 0.45, shakeMs: 420, shakePx: 4, light: 0.55, lightColor: COLOR.blood, lordLightColor: "#a45cf0",
});
