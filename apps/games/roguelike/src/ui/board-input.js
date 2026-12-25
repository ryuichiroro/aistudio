// 盤面のスワイプ・クリックと、2 本指か右ドラッグで見渡す操作（GD 17.2・251 章）を受ける。ずらした量は盤面の描画だけが持ち、state は変えない。
import { createPan, createSwipe } from "@kit/input";
import { SWIPE_THRESHOLD } from "../data/keys.js";
import { LOOK, TOUCH } from "../data/view.js";
import { pointIn } from "./ui-scale.js";

/**
 * 盤面の入力をつなぐ。見渡している間は、盤面に付けたほかの操作（長押しの説明など）にも届かない。
 * @param {HTMLElement} root
 * @param {Pick<ReturnType<typeof import("./board.js").createBoard>, "element" | "cellAt" | "touchAt" | "setLook">} board
 * @param {Pick<import("./render-types.js").Handlers, "onInput" | "onBoardClick" | "canLook">} handlers
 * @param {{ ready: () => boolean, redraw: () => void, onLook: () => void }} view ready は盤面を描いたか、redraw は盤面だけの描き直し、onLook は見渡し始めたとき
 * @returns {{ check: () => void }} check は、窓が開いたなどで見渡せなくなっていれば元に戻す
 */
export function bindBoard(root, board, handlers, { ready, redraw, onLook }) {
  const { element } = board;
  /** スワイプの直後に来るクリックは無視する（スワイプを敵のクリックと取り違えない） */
  let swipedAt = -Infinity;
  const pan = createPan(element, {
    threshold: LOOK.threshold,
    allowed: () => ready() && handlers.canLook(),
    ignore: (e) => Boolean(/** @type {Partial<Element> | null} */ (e.target)?.closest?.('[data-map="full"]')), // 大きい地図の二本指は、地図の拡大（map-gesture.js）
    onStart: onLook,
    onMove(x, y) { board.setLook({ x, y }); redraw(); },
    onEnd() { board.setLook(null); redraw(); },
  });
  createSwipe(element, { threshold: SWIPE_THRESHOLD }).subscribe((dir) => {
    swipedAt = performance.now();
    handlers.onInput({ type: "move", dir });
  });
  element.addEventListener("click", (e) => {
    if (!ready()) return;
    e.stopPropagation();
    if (performance.now() - swipedAt < TOUCH.swipeClickGuardMs) return;
    const at = pointIn(root, e.clientX, e.clientY);
    handlers.onBoardClick(board.cellAt(e.clientX, e.clientY), at.x, at.y, board.touchAt(e.clientX, e.clientY));
  });
  return { check: pan.check };
}
