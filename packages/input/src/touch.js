// タッチ入力: スワイプ（8 方向）と、画面上のボタン並び（仮想パッド）。抽象入力への割り当ては使う側が決める。
import { DIRECTIONS } from "@kit/grid";

/** @typedef {import("@kit/grid").Dir} Dir */

/**
 * スワイプの移動量から 8 方向を決める（y は下向きが正）。距離が threshold 未満なら null。
 * 方向は 45° ずつの扇形で、真上が "n"。
 * @param {number} dx
 * @param {number} dy
 * @param {number} threshold
 * @returns {Dir | null}
 */
export function swipeDirection(dx, dy, threshold) {
  if (Math.hypot(dx, dy) < threshold) return null;
  const angle = Math.atan2(dx, -dy); // 北 0、時計回りに正
  const sector = Math.round(angle / (Math.PI / 4));
  return DIRECTIONS[(sector + 8) % 8];
}

/**
 * @typedef {object} SwipeOptions
 * @property {number} [threshold=24] スワイプとみなす最小の距離（px）
 */

/**
 * @template T
 * @typedef {object} InputSource
 * @property {(listener: (input: T) => void) => () => void} subscribe 購読する。戻り値を呼ぶと解除
 * @property {() => void} dispose 監視をやめ、全購読を解除する
 */

/**
 * target の上のスワイプ（pointerdown → pointerup）を 8 方向にして通知する。短い動き（タップ）は通知しない。
 * target には CSS の touch-action: none を付けるとスクロールと取り合わない。
 * @param {Pick<EventTarget, "addEventListener" | "removeEventListener">} target
 * @param {SwipeOptions} [options]
 * @returns {InputSource<Dir>}
 * @example
 * const swipe = createSwipe(canvas, { threshold: 30 });
 * swipe.subscribe((dir) => dispatch({ type: "move", dir }));
 */
export function createSwipe(target, options = {}) {
  const threshold = options.threshold ?? 24;
  /** @type {Set<(input: Dir) => void>} */
  const listeners = new Set();
  /** @type {{ id: number, x: number, y: number } | null} */
  let start = null;

  /** @param {Event} event */
  const onDown = (event) => {
    const e = /** @type {PointerEvent} */ (event);
    start = { id: e.pointerId, x: e.clientX, y: e.clientY };
  };
  /** @param {Event} event */
  const onUp = (event) => {
    const e = /** @type {PointerEvent} */ (event);
    if (!start || start.id !== e.pointerId) return;
    const dir = swipeDirection(e.clientX - start.x, e.clientY - start.y, threshold);
    start = null;
    if (dir) for (const listener of [...listeners]) listener(dir);
  };
  const onCancel = () => { start = null; };

  target.addEventListener("pointerdown", onDown);
  target.addEventListener("pointerup", onUp);
  target.addEventListener("pointercancel", onCancel);
  return {
    subscribe(listener) {
      listeners.add(listener);
      return () => { listeners.delete(listener); };
    },
    dispose() {
      target.removeEventListener("pointerdown", onDown);
      target.removeEventListener("pointerup", onUp);
      target.removeEventListener("pointercancel", onCancel);
      listeners.clear();
    },
  };
}

/**
 * @template T
 * @typedef {{ label: string, input: T } | null} PadButton null は空きマス
 */

/**
 * @typedef {object} PadOptions
 * @property {number} [repeatDelay=350] 押しっぱなしで繰り返し始めるまで（ミリ秒）。0 以下なら繰り返さない
 * @property {number} [repeatInterval=140] 繰り返しの間隔（ミリ秒）
 * @property {Document} [document] 既定は globalThis.document
 */

/**
 * ボタンを格子状に並べた要素（仮想パッド）を作る。押した瞬間に通知し、押しっぱなしなら繰り返す。
 * 見た目は最小限（格子とボタン）で、大きさや色は使う側が element やボタンの style で決める。
 * @template T
 * @param {readonly (readonly PadButton<T>[])[]} rows 行ごとのボタン（全行同じ長さ）
 * @param {PadOptions} [options]
 * @returns {InputSource<T> & { element: HTMLElement, buttons: HTMLButtonElement[] }}
 * @example
 * const pad = createPad([[{ label: "↑", input: "up" }], [{ label: "↓", input: "down" }]]);
 * document.body.append(pad.element);
 * pad.subscribe((input) => console.log(input));
 */
export function createPad(rows, options = {}) {
  const doc = options.document ?? globalThis.document;
  const repeatDelay = options.repeatDelay ?? 350;
  const repeatInterval = options.repeatInterval ?? 140;
  /** @type {Set<(input: T) => void>} */
  const listeners = new Set();
  /** @type {ReturnType<typeof setTimeout> | undefined} */
  let timer;
  const stop = () => { clearTimeout(timer); clearInterval(timer); timer = undefined; };
  /** @param {T} input */
  const emit = (input) => { for (const listener of [...listeners]) listener(input); };

  const element = doc.createElement("div");
  element.style.display = "grid";
  element.style.gridTemplateColumns = `repeat(${rows[0]?.length ?? 1}, 1fr)`;
  /** @type {HTMLButtonElement[]} */
  const buttons = [];
  for (const row of rows) {
    for (const cell of row) {
      if (!cell) { element.append(doc.createElement("span")); continue; }
      const b = doc.createElement("button");
      b.type = "button";
      b.textContent = cell.label;
      b.style.touchAction = "manipulation";
      b.addEventListener("pointerdown", (e) => {
        e.preventDefault();
        stop();
        emit(cell.input);
        if (repeatDelay > 0) timer = setTimeout(() => { timer = setInterval(() => emit(cell.input), repeatInterval); }, repeatDelay);
      });
      for (const type of ["pointerup", "pointerleave", "pointercancel"]) b.addEventListener(type, stop);
      b.addEventListener("contextmenu", (e) => e.preventDefault());
      buttons.push(b);
      element.append(b);
    }
  }
  return {
    element,
    buttons,
    subscribe(listener) {
      listeners.add(listener);
      return () => { listeners.delete(listener); };
    },
    dispose() {
      stop();
      listeners.clear();
      element.remove();
    },
  };
}
