// SS ランクのオーラを DOM の絵（仲間・ストックのカード、図鑑）に重ねる（GD 191 章）。形は盤面と同じ ss-aura.js。描画のみ。
import { SPRITE_SIZE } from "../data/sprites/index.js";
import { SS_AURA, SS_PARTS } from "../data/ss-aura.js";
import { cellHash } from "./scenery.js";
import { makePixelated } from "./sprite-cache.js";
import { flameCanvas } from "./ss-aura.js";

/** 設定を、開いたままのカードにもすぐ効かせるための CSS 変数 */
const VARS = /** @type {const} */ ({ flame: "--ss-flame", embers: "--ss-embers" });

/**
 * 「戦闘演出」の設定をカードのオーラに伝える（通常は全部、軽量は火の粉なし、OFF は輪だけ）。
 * @param {import("./ss-aura.js").Quality} quality
 */
export function setSsAuraQuality(quality) {
  for (const part of /** @type {const} */ (["flame", "embers"])) document.documentElement.style.setProperty(VARS[part], SS_PARTS[quality][part] ? "block" : "none");
}

/**
 * 絵にオーラを重ねる（kind が null ならそのまま返す）。作り直しても動きが途切れないよう、ページの時刻に合わせる。
 * @param {HTMLCanvasElement} picture rows を描いた絵
 * @param {import("../core/stats.js").AuraKind | null} kind
 * @param {import("@kit/pixel").Pixmap} rows
 * @param {import("@kit/pixel").Palette} palette
 * @returns {HTMLElement}
 */
export function withSsAura(picture, kind, rows, palette) {
  if (!kind) return picture;
  const { flame, ring, embers } = SS_AURA;
  const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const dot = picture.width / [...rows[0]].length; // 絵の 1 ドット
  const unit = dot * Math.max(1, Math.round([...rows[0]].length / SPRITE_SIZE)); // 16 ドットの絵としての 1 ドット（ぬしの余白は数えない）
  const wrap = layer({ position: "relative", display: "inline-flex", flex: "none" });
  wrap.dataset.aura = kind;

  const foot = layer({
    left: "50%", bottom: `${-unit}px`, width: `${ring.card.width * unit}px`, height: `${ring.card.height * unit}px`, transform: "translateX(-50%)",
    boxSizing: "border-box", border: `${ring.width * unit}px solid ${ring.color}`, borderRadius: "50%", opacity: String(ring.alpha),
  });
  const frames = Array.from({ length: still ? 1 : flame.frames }, (_, i) => flameCanvas(rows, palette, i));
  const { side, top, canvas: first } = frames[0];
  const sheet = document.createElement("canvas"); // コマを横に並べ、窓の中で 1 コマずつずらす
  sheet.width = first.width * frames.length;
  sheet.height = first.height;
  const ctx = /** @type {CanvasRenderingContext2D} */ (sheet.getContext("2d"));
  frames.forEach((f, i) => ctx.drawImage(f.canvas, i * first.width, 0));
  Object.assign(sheet.style, { display: "block", width: `${sheet.width * dot}px`, height: `${sheet.height * dot}px`, maxWidth: "none" });
  makePixelated(sheet);
  const fire = layer({ display: `var(${VARS.flame}, block)`, overflow: "hidden", left: `${-side * dot}px`, top: `${-top * dot}px`, width: `${first.width * dot}px`, height: `${first.height * dot}px` });
  fire.append(sheet);
  picture.style.position = "relative"; // 炎と輪の手前に出す
  wrap.append(foot, fire, picture);
  if (still) return wrap;

  loop(sheet, [{ transform: "translateX(0)" }, { transform: "translateX(-100%)" }], flame.frames * flame.frameMs, 0, `steps(${flame.frames})`);
  loop(fire, [{ opacity: flame.pulse.min }, { opacity: flame.pulse.max }, { opacity: flame.pulse.min }], flame.pulse.periodMs, 0, "ease-in-out");
  for (let i = 0; i < embers.count; i++) {
    const spark = layer({
      display: `var(${VARS.embers}, block)`, left: `${10 + (cellHash(i, 0, 13) % 80)}%`, top: `${embers.bottom * 100}%`, opacity: "0",
      width: `${embers.size * unit}px`, height: `${embers.size * unit}px`, background: embers.color,
    });
    wrap.append(spark);
    const rise = `translateY(${-embers.rise * picture.height}px) scale(0.5)`;
    const end = embers.riseMs / embers.cycleMs;
    loop(spark, [{ opacity: 1, transform: "none", offset: 0 }, { opacity: 0, transform: rise, offset: end }, { opacity: 0, transform: rise, offset: 1 }], embers.cycleMs, (i * embers.cycleMs) / embers.count);
  }
  return wrap;
}

/** @param {HTMLElement} el @param {Keyframe[]} frames @param {number} duration @param {number} shift 始まりのずれ（ミリ秒） @param {string} [easing] 1 周の進み方 */
function loop(el, frames, duration, shift, easing = "linear") {
  el.animate(frames, { duration, iterations: Infinity, easing }).currentTime = performance.now() + shift;
}

/** 絵に重ねる、押せない飾り @param {Partial<CSSStyleDeclaration>} style @returns {HTMLElement} */
function layer(style) {
  const el = document.createElement("span");
  Object.assign(el.style, { position: "absolute", pointerEvents: "none" }, style);
  if (style.position) el.style.pointerEvents = "";
  else el.ariaHidden = "true";
  return el;
}
