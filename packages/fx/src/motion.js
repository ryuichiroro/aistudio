// 「動きを減らす」設定（prefers-reduced-motion）での弱め方。

/**
 * @typedef {object} MotionSpec 演出 1 つの強さと時間
 * @property {number} duration 長さ
 * @property {number} [amplitude] 揺れ・踏み込みの大きさ
 * @property {number} [peak] フラッシュの濃さ（0〜1）
 * @property {number} [times] 点滅の回数
 */

/**
 * reduced が true なら弱めた複製を返す: amplitude と peak に strength、duration に durationScale を掛け、times は 1 回にする。false ならそのままの複製。
 * @template {MotionSpec} S
 * @param {S} spec
 * @param {boolean} reduced
 * @param {{ strength: number, durationScale: number }} factors
 * @returns {S}
 */
export function reduceMotion(spec, reduced, factors) {
  const out = { ...spec };
  if (!reduced) return out;
  out.duration = spec.duration * factors.durationScale;
  if (spec.amplitude !== undefined) out.amplitude = spec.amplitude * factors.strength;
  if (spec.peak !== undefined) out.peak = spec.peak * factors.strength;
  if (spec.times !== undefined) out.times = Math.min(1, spec.times);
  return out;
}
