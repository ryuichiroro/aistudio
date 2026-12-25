// つかんで見渡す操作: 2 本指でなぞるか、右ボタンを押したまま動かす。同じ要素のタップ・スワイプ・長押しとは同時に働かない。

/** @typedef {Pick<EventTarget, "addEventListener" | "removeEventListener">} Listenable */

/**
 * @typedef {object} PanOptions
 * @property {() => void} [onStart] 見渡し始めた
 * @property {(dx: number, dy: number) => void} onMove つかんだ所からの移動量（CSS px）
 * @property {() => void} onEnd 離した・取り消された・許されなくなった
 * @property {() => boolean} [allowed] ずらしてよいか。始めるときと check のたびに呼ぶ。既定は常に true
 * @property {(e: PointerEvent) => boolean} [ignore] 見渡す操作に数えず、そのまま届ける押し方か（target の中に重ねた、二本指を自分で使う部品など）
 * @property {number} [threshold=6] 右ボタンで、これだけ動くまで始めない（px）
 * @property {Listenable} [window] 要素の外で動いた・離したことを知るため。既定は globalThis.window
 */

/**
 * target の上の 2 本指か右ドラッグを、見渡す動きとして通知する。指が 1 本でも離れるか、右ボタンを離すと終わる。
 * 2 本目の指が触れるか、右ボタンで threshold 以上動くと（allowed が false でも）、target へ pointercancel を送って途中の操作を取り消し、
 * 全部の指かボタンを離すまで、その操作の pointer・click・contextmenu を target に届けない。
 * target には CSS の touch-action: none を付けておく。
 * @param {EventTarget & { setPointerCapture?: (id: number) => void }} target
 * @param {PanOptions} options
 * @returns {{ active: () => boolean, check: () => void, dispose: () => void }} check は、見渡している間に allowed が false になっていれば終わらせる
 * @example
 * createPan(board, { onMove: (dx, dy) => shift(dx, dy), onEnd: () => shift(0, 0) });
 */
export function createPan(target, { onStart, onMove, onEnd, allowed = () => true, ignore, threshold = 6, window: win = globalThis.window }) {
  /** target の上で触れている指 @type {Map<number, { x: number, y: number }>} */
  const fingers = new Map();
  /** 押している右ボタン @type {{ id: number, x: number, y: number } | null} */
  let right = null;
  /** 今の操作を target に届けないか。次に初めから押すまで続く（離したあとに click と contextmenu が来る） */
  let blocked = false;
  /** 見渡しているときの、つかんだ所 @type {{ x: number, y: number } | null} */
  let grip = null;

  /** 指の真ん中か、マウスの位置 @param {PointerEvent} e */
  const place = (e) => {
    if (right) return { x: e.clientX, y: e.clientY };
    const points = [...fingers.values()];
    return { x: points.reduce((sum, p) => sum + p.x, 0) / points.length, y: points.reduce((sum, p) => sum + p.y, 0) / points.length };
  };
  const end = () => {
    if (!grip) return;
    grip = null;
    onEnd();
  };
  /** @param {{ x: number, y: number }} at */
  const begin = (at) => {
    target.dispatchEvent(new Event("pointercancel")); // 途中のタップ・スワイプ・長押しを取り消す
    blocked = true;
    if (!allowed()) return;
    grip = at;
    onStart?.();
  };

  /** @param {Event} event */
  const onDown = (event) => {
    const e = /** @type {PointerEvent} */ (event);
    if (ignore?.(e)) { end(); fingers.clear(); right = null; blocked = false; return; }
    if (e.pointerType === "mouse") {
      end();
      blocked = false;
      right = e.button === 2 ? { id: e.pointerId, x: e.clientX, y: e.clientY } : null;
      return;
    }
    if (e.isPrimary) { end(); fingers.clear(); } // 離したことを受け取れなかった指を忘れる
    right = null;
    if (fingers.size === 0) blocked = false;
    fingers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (fingers.size === 2 && !blocked) begin(place(e));
  };
  /** @param {Event} event */
  const onPointerMove = (event) => {
    const e = /** @type {PointerEvent} */ (event);
    if (right?.id === e.pointerId) {
      if ((e.buttons & 2) === 0) { right = null; end(); return; } // ほかのボタンを押したまま離した・窓の外で離した
      if (!blocked && Math.hypot(e.clientX - right.x, e.clientY - right.y) >= threshold) {
        begin({ x: right.x, y: right.y });
        if (grip) target.setPointerCapture?.(e.pointerId); // 窓の外で離しても分かるように
      }
    } else if (fingers.has(e.pointerId)) fingers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    else return;
    if (!grip) return;
    const at = place(e);
    onMove(at.x - grip.x, at.y - grip.y);
  };
  /** @param {Event} event */
  const onRelease = (event) => {
    const e = /** @type {PointerEvent} */ (event);
    if (right?.id === e.pointerId) right = null;
    else if (!fingers.delete(e.pointerId)) return;
    end();
  };
  const onBlur = () => { right = null; end(); };
  /** @param {Event} event */
  const shield = (event) => {
    if (event.type === "pointermove" ? !grip : !blocked) return;
    if (event.type === "click" && /** @type {MouseEvent} */ (event).detail === 0) return; // キーボードで押したボタン
    event.stopImmediatePropagation();
  };
  /** 盤の外で離すと、メニューは target の外に出る @param {Event} event */
  const onMenu = (event) => {
    if (!blocked) return;
    event.preventDefault();
    event.stopImmediatePropagation();
  };
  /** iOS Safari のつまむ拡大 @param {Event} event */
  const onGesture = (event) => event.preventDefault();

  const shielded = ["pointerdown", "pointermove", "pointerup", "pointercancel", "click", "auxclick"];
  const released = ["pointerup", "pointercancel"];
  target.addEventListener("pointerdown", onDown, true);
  for (const type of shielded) target.addEventListener(type, shield, true);
  target.addEventListener("gesturestart", onGesture);
  win.addEventListener("pointermove", onPointerMove, true);
  for (const type of released) win.addEventListener(type, onRelease, true);
  win.addEventListener("contextmenu", onMenu, true);
  win.addEventListener("blur", onBlur);
  return {
    active: () => grip !== null,
    check() { if (grip && !allowed()) end(); },
    dispose() {
      end();
      target.removeEventListener("pointerdown", onDown, true);
      for (const type of shielded) target.removeEventListener(type, shield, true);
      target.removeEventListener("gesturestart", onGesture);
      win.removeEventListener("pointermove", onPointerMove, true);
      for (const type of released) win.removeEventListener(type, onRelease, true);
      win.removeEventListener("contextmenu", onMenu, true);
      win.removeEventListener("blur", onBlur);
    },
  };
}
