// 汎用の演出の計算: 経過の割合 t（0〜1）→ 位置・透明度など。描画先も何の演出かも知らない（DOM なし）。
export { progress, easeOut, shakeOffset, flashAlpha, blinkOn, lungeOffset, popupState, particles, spray, glowState } from "./curves.js";
export { createTimeline } from "./timeline.js";
export { reduceMotion } from "./motion.js";
export { impactOffset, createHitStop, drawTaper, drawSparks } from "./impact.js";
