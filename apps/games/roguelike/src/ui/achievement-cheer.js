// 実績を達成した瞬間のお祝い（GD 197 章）: 画面の上に大きなカード・光・紙吹雪を出す。描画のみで、操作は受け取らず、止めもしない。
import { Z } from "../data/design.js";
import { ACHIEVEMENTS, ACHIEVEMENT_CHEER as C, ACHIEVEMENT_TEXT as T } from "../data/achievements.js";
import { THEME } from "../data/view.js";
import { runAchievementSummary } from "./achievements.js";
import { cellHash } from "./scenery.js";

/** @typedef {import("./achievements.js").RunAchievementRow} Row */

/**
 * お祝いの係を作る。同時に達成したものは 1 件ずつ順に出す。
 * @param {HTMLElement} root
 * @param {object} options
 * @param {() => boolean} options.holding 大ボスを倒した演出などの途中か（終わるまで待つ）
 * @param {() => keyof typeof import("../data/fx.js").QUALITY} options.quality 「戦闘演出」の設定（通常のときだけ光と紙吹雪を出す）
 * @param {() => void} options.play ファンファーレを鳴らす
 * @returns {{ show: (ids: readonly string[]) => void }} show は新しく達成した実績の id を渡す
 */
export function createAchievementCheer(root, { holding, quality, play }) {
  const element = layer({ position: "fixed", inset: "0", overflow: "hidden", zIndex: Z.cheer });
  element.dataset.cheer = "achievement";
  element.setAttribute("role", "status");
  root.append(element);
  /** @type {Row[]} */
  const queue = [];
  let busy = false;

  /** 演出の待ちが明けたら、次の 1 件を出す */
  const next = () => {
    if (holding()) { setTimeout(next, C.pollMs); return; }
    const row = queue.shift();
    if (!row) { busy = false; return; }
    const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const card = cheerCard(row);
    if (!still && quality() === "normal") element.append(...lights(), card, ...confetti());
    else element.append(card);
    enter(card, still);
    play();
    setTimeout(() => { element.replaceChildren(); next(); }, C.showMs);
  };

  return {
    show(ids) {
      const visible = ids.filter((id) => ACHIEVEMENTS.find((a) => a.id === id)?.cheer !== false);
      queue.push(...(runAchievementSummary(visible) ?? []));
      if (busy || queue.length === 0) return;
      busy = true;
      setTimeout(next, C.delayMs); // 達成した行動の演出と音が先
    },
  };
}

/** @param {Row} row @returns {HTMLElement} */
function cheerCard({ name, reward }) {
  const card = layer({
    left: "50%", top: C.top, transform: "translateX(-50%)", boxSizing: "border-box", width: `min(calc(92 * var(--vw, 1vw)), ${C.width}px)`, padding: "14px 18px", textAlign: "center", overflowWrap: "anywhere",
    border: `3px solid ${THEME.accent}`, borderRadius: `${THEME.buttonRadius}px`, background: THEME.panel, color: THEME.text, boxShadow: `0 0 12px ${THEME.accent}, 0 0 48px ${THEME.accent}`,
  });
  card.append(text(T.cheer, THEME.accent, "1.1em"), text(T.achieved(name), THEME.accent, "clamp(24px, calc(7 * var(--vw, 1vw)), 38px)"));
  if (reward) card.append(text(reward, THEME.success, "1em"));
  return card;
}

/** 飛び出して少し縮み、最後に薄れる（動きを減らす設定なら濃さだけ） @param {HTMLElement} card @param {boolean} still */
function enter(card, still) {
  const at = (/** @type {number} */ scale) => `translateX(-50%) scale(${still ? 1 : scale})`;
  const inEnd = C.popMs / C.showMs;
  card.animate([
    { opacity: 0, transform: at(0.2), offset: 0, easing: "ease-out" },
    { opacity: 1, transform: at(1.15), offset: inEnd * 0.6 },
    { opacity: 1, transform: at(1), offset: inEnd },
    { opacity: 1, transform: at(1), offset: 1 - C.fadeMs / C.showMs },
    { opacity: 0, transform: at(0.95), offset: 1 },
  ], { duration: C.showMs, fill: "forwards" });
}

/** 画面が 1 度だけ金色に光り、カードの後ろで光の筋が回る @returns {HTMLElement[]} */
function lights() {
  const flash = layer({ inset: "0", background: THEME.accent, opacity: "0" });
  flash.animate([{ opacity: C.flash.peak }, { opacity: 0 }], { duration: C.flash.ms, easing: "ease-out" });
  const { size, count, alpha, turn } = C.rays;
  const step = 360 / count;
  const mask = "radial-gradient(closest-side, black 20%, transparent)"; // 外側へ薄れる形だけ（色は出ない）
  const rays = layer({
    left: "50%", top: C.top, width: size, height: size, opacity: "0", maskImage: mask,
    background: `repeating-conic-gradient(${THEME.accent} 0deg ${step / 2}deg, transparent ${step / 2}deg ${step}deg)`,
  });
  rays.style.setProperty("-webkit-mask-image", mask);
  const pose = (/** @type {number} */ deg) => `translate(-50%, calc(-50% + ${C.rays.down}px)) rotate(${deg}deg)`;
  rays.animate([
    { opacity: 0, transform: pose(0) }, { opacity: alpha, transform: pose(turn * 0.1), offset: 0.1 },
    { opacity: alpha, transform: pose(turn * 0.8), offset: 0.8 }, { opacity: 0, transform: pose(turn) },
  ], { duration: C.showMs });
  return [flash, rays];
}

/** カードのあたりから弾けて、揺れながら落ちる紙吹雪 @returns {HTMLElement[]} */
function confetti() {
  const { count, colors, size, spread, up, fall, ms } = C.confetti;
  return Array.from({ length: count }, (_, i) => {
    /** 0〜1 のばらつき @param {number} salt */
    const vary = (salt) => (cellHash(i, 0, salt) % 1000) / 1000;
    const bit = layer({ left: "50%", top: `calc(${C.top} + ${C.rays.down}px)`, width: `${size}px`, height: `${size * (i % 2 ? 1 : 2)}px`, background: colors[i % colors.length], opacity: "0" });
    const x = (vary(21) * 2 - 1) * spread;
    const peak = -vary(22) * up;
    const spin = (vary(23) * 2 - 1) * 1080;
    bit.animate([
      { opacity: 1, transform: "translate(0, 0)", easing: "cubic-bezier(0.1, 0.8, 0.4, 1)" },
      { opacity: 1, transform: `translate(${x * 0.8}vw, ${peak}vh) rotate(${spin * 0.4}deg)`, offset: 0.25, easing: "ease-in" },
      { opacity: 0, transform: `translate(${x}vw, ${fall}vh) rotate(${spin}deg)` },
    ], { duration: ms * (0.7 + vary(24) * 0.3) });
    return bit;
  });
}

/** @param {string} content @param {string} color @param {string} fontSize @returns {HTMLElement} */
function text(content, color, fontSize) {
  const el = document.createElement("div");
  el.textContent = content;
  Object.assign(el.style, { color, fontSize, fontWeight: "bold", lineHeight: "1.4" });
  return el;
}

/** 押しても下に届く層 @param {Partial<CSSStyleDeclaration>} style @returns {HTMLElement} */
function layer(style) {
  const el = document.createElement("div");
  Object.assign(el.style, { position: "absolute", pointerEvents: "none" }, style);
  return el;
}
