// エピックのアイテムと装備の見た目（GD 71 章）: 赤いオーラと、エピックの武器で攻撃したときの派手な演出。色は @kit/styles のトークンだけ。
import { COLOR } from "@kit/styles";
import { MIGHTY_AURA } from "./board-view.js";

const RED = /** @type {const} */ ([COLOR.danger, COLOR.hot]);

/** floorAura 床のアイテムのオーラ、wornAura 着けた主人公・仲間のオーラ（敵の大物より小さく薄い）、iconGlow 持ち物・図鑑の絵の光（CSS の filter） */
export const EPIC_GEAR = Object.freeze({
  floorAura: Object.freeze({ ...MIGHTY_AURA, motes: Object.freeze({ ...MIGHTY_AURA.motes, count: 8 }) }),
  wornAura: Object.freeze({
    ...MIGHTY_AURA,
    glow: Object.freeze({ ...MIGHTY_AURA.glow, minAlpha: 0.4, maxAlpha: 0.7, radius: 0.62 }),
    motes: Object.freeze({ ...MIGHTY_AURA.motes, count: 6 }),
  }),
  iconGlow: `drop-shadow(0 0 2px ${COLOR.danger}) drop-shadow(0 0 4px ${COLOR.danger})`,
});

/** エピックの武器 → 当たりの形（colors と shot は共通） @type {Readonly<Record<string, import("./skill-fx.js").Look["hit"]>>} */
const HITS = Object.freeze({ starsplitter: "smash", galehalberd: "slash", nushiclaw: "slash", nushisting: "shards", nushiscythe: "slash", lordblade: "smash", lordscythe: "slash" });

/**
 * エピックの武器の当たりの演出: size は当たりの大きさ（マス）、echo は遅れて重なる 2 つ目の当たり（ミリ秒後・大きさ）、wave は広がる赤い輪の半径（マス）、揺れとフラッシュ。
 */
export const EPIC_STRIKE = Object.freeze({
  size: 1.9, echo: Object.freeze({ delay: 80, size: 1.3 }), wave: 1.3, duration: 380,
  shake: Object.freeze({ duration: 200, amplitude: 0.1 }), flash: Object.freeze({ duration: 140, peak: 0.16 }),
});

/**
 * エピックの武器の当たりの見た目。
 * @param {string} weapon 武器の id
 * @returns {import("./skill-fx.js").Look}
 */
export function epicLook(weapon) {
  return { colors: RED, hit: HITS[weapon] ?? "slash", shot: "orb" };
}
