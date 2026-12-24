// 大技の演出の値（GD 249.7）: 流れの長さ、暗さ、閃光、揺れ、数字、大技ごとの色と見せ場と音の名前。時間はミリ秒、大きさはマス。音の中身は art-sound.js。
import { COLOR } from "@kit/styles";

/** 大技の色: main 光と帯、core 芯、deep 影の側 @typedef {Readonly<{ main: string, core: string, deep: string }>} ArtColors */
/** 見せ場の形（ui/art-show.js） @typedef {"line" | "moon" | "cross" | "bloom" | "beat" | "hunt"} ArtScene */
/** first は最初の一撃（攻撃のない大技なら最初の波）、every は次までの間、pulses は攻撃のない大技の波の数 blow は当たりの光の輪の大きさ（1 が基準。ほかの見せ場が埋もれないように下げる） @typedef {Readonly<{ scene: ArtScene, colors: ArtColors, blow?: number, first: number, every: number, pulses?: number, sfx: Readonly<{ rise: import("./art-sound.js").ArtSfxName, hit?: import("./art-sound.js").ArtSfxName, strike: import("./art-sound.js").ArtSfxName }> }>} ArtLook */

/** 全体の流れ: ため → 決め（最後の一撃）→ 余韻。全体は決めの tail 後までで、min〜max に収める。lastBy は、決めをこれより遅らせない時刻 */
export const ART_TIME = Object.freeze({ charge: 200, tail: 500, min: 900, max: 1200, lastBy: 640 });

export const ART_FX = Object.freeze({
  /** 盤面の暗さと、暗くなるまでの時間 */
  dim: Object.freeze({ peak: 0.68, inMs: 90, color: COLOR.void }),
  /** 決めの閃光（1 回だけ。盤面が見える濃さ）・盤面の停止・揺れ */
  flash: Object.freeze({ duration: 200, peak: 0.42 }),
  stop: 95,
  shake: Object.freeze({ duration: 320, amplitude: 0.3 }),
  /** 決めより前の一撃の揺れ（決めに近いほど強い） */
  lead: Object.freeze({ duration: 120, from: 0.08, to: 0.18 }),
  /** 集まる光の粒 */
  gather: Object.freeze({ count: 34, radius: 3.2, size: 0.14 }),
  /** 決めの光の輪と粒。small は決めより前の一撃の大きさ */
  burst: Object.freeze({ radius: 2.1, count: 44, size: 0.2, rays: 8, duration: 620, small: 0.6 }),
  /** 数字: 会心（1.8 倍）より大きい。lane は重なるときに積む高さ、tight は重なりを見る幅の倍率、sides は同じ相手への続く数字を左右に分ける幅、outward は円月の数字を外へ寄せる幅 */
  popup: Object.freeze({ scale: 2.1, height: 0.6, rise: 0.4, punch: 0.3, outline: 1.4, rim: 2.7, lane: 1, tight: 0.6, sides: Object.freeze([-1.2, 1.2, 0]), outward: 0.85 }),
  /** 銀閃: 盤面を横切る線と、遅れて割れる光 */
  line: Object.freeze({ length: 30, width: 0.42, tilt: -0.22, duration: 480, shatterDelay: 110, shards: 14, shatter: 520 }),
  /** 円月: 刃の半径、一周する時間、輪が広がる先（隣のマスから 2 マス分外） */
  moon: Object.freeze({ radius: 1.45, width: 0.5, lead: 70, duration: 520, ring: 3.5, ringMs: 560 }),
  /** 風の連撃: 斬撃と竜巻 */
  cross: Object.freeze({ length: 5, width: 0.42, tilt: Math.PI / 4, duration: 420, tornado: 540, height: 3.1, radius: 1.25, turns: 2.5, coils: 8, leaves: 20 }),
  /** 若葉の息吹: 波の広さと、光の柱 */
  bloom: Object.freeze({ radius: 7, duration: 640, leaves: 26, pillar: 2.6, width: 0.62, pillarMs: 680 }),
  /** 続く回復のターンの小さな光 */
  heal: Object.freeze({ duration: 480, scale: 0.5 }),
  /** 群れの鼓動: 2 回の輪と、まとう炎。aura は効果中に残る薄い光 */
  beat: Object.freeze({ radius: 5.5, first: 3.4, duration: 460, flame: 500, tongues: 9, height: 1.25, aura: Object.freeze({ alpha: 0.26, radius: 0.66, periodMs: 1100, swing: 0.08 }) }),
  /** 狩りの号令: 集まる輪と、仲間の飛びかかり（残像の数・間・濃さ、相手の手前で止まる距離） */
  hunt: Object.freeze({ radius: 3.6, rings: 3, dash: 200, gap: 0.55, trail: Object.freeze({ count: 4, step: 0.07, alpha: 0.42 }) }),
  /** 動きを減らすときの止まった光: 描く途中の割合と濃さ */
  still: Object.freeze({ t: 0.42, alpha: 0.8 }),
  /** 名前の帯 */
  band: Object.freeze({ top: "7%", widthRatio: 0.115, lineRatio: 0.7, inMs: 90, fadeFrom: 0.72, heightRatio: 0.1, edge: "99", core: "cc" }),
});

/** @param {ArtLook} look */
const look = (look) => Object.freeze(look);
const SILVER = Object.freeze({ main: COLOR.cold, core: COLOR.white, deep: COLOR.text });
const MOON = Object.freeze({ main: COLOR.text, core: COLOR.white, deep: COLOR.cold });
const GALE = Object.freeze({ main: COLOR.success, core: COLOR.white, deep: COLOR.cold });
const LEAF = Object.freeze({ main: COLOR.success, core: COLOR.accent, deep: COLOR.earth });
const PULSE = Object.freeze({ main: COLOR.danger, core: COLOR.accent, deep: COLOR.blood });
const HORN = Object.freeze({ main: COLOR.hot, core: COLOR.accent, deep: COLOR.danger });

/** 若葉の息吹が続くターンの光と、群れの鼓動が続く間の薄い光の色 */
export const ART_LINGER = Object.freeze({ breath: LEAF, beat: PULSE.main });

/** 大技の id → 演出と音 @type {Readonly<Record<string, ArtLook>>} */
export const ART_LOOKS = Object.freeze({
  silverflash: look({ scene: "line", colors: SILVER, first: 200, every: 0, sfx: { rise: "silverflashRise", strike: "silverflashStrike" } }),
  fullmoon: look({ scene: "moon", colors: MOON, blow: 0.5, first: 260, every: 0, sfx: { rise: "fullmoonRise", strike: "fullmoonStrike" } }),
  galechain: look({ scene: "cross", colors: GALE, blow: 0.42, first: 200, every: 160, sfx: { rise: "galechainRise", hit: "galechainHit", strike: "galechainStrike" } }),
  leafbreath: look({ scene: "bloom", colors: LEAF, first: 200, every: 0, pulses: 1, sfx: { rise: "leafbreathRise", strike: "leafbreathStrike" } }),
  packbeat: look({ scene: "beat", colors: PULSE, first: 200, every: 210, pulses: 2, sfx: { rise: "packbeatRise", hit: "packbeatHit", strike: "packbeatStrike" } }),
  huntcall: look({ scene: "hunt", colors: HORN, first: 290, every: 175, sfx: { rise: "huntcallRise", hit: "huntcallHit", strike: "huntcallStrike" } }),
});
