// ツールチップ: マウスを乗せると出し、指では長押しで出す。中身の文字は使う側が渡す。
import { COLOR, FONT, RADIUS } from "@kit/styles";

/** @typedef {{ left: number, top: number, width: number, height: number }} Rect */
/** @typedef {{ text: string, rect: Rect }} AreaTip 出す中身と、位置決めの基準（画面座標） */

/**
 * 出す位置を決める。基準の上に中央揃えで出し、上に入らなければ下に出す。画面の外へははみ出さない。
 * @param {Rect} anchor 基準の要素の位置（画面座標）
 * @param {{ width: number, height: number }} tip ツールチップの大きさ
 * @param {{ width: number, height: number }} viewport 画面の大きさ
 * @param {number} [gap=6] 基準・画面の端とのすき間（px）
 * @returns {{ left: number, top: number }}
 */
export function placeTooltip(anchor, tip, viewport, gap = 6) {
  const above = anchor.top - gap - tip.height;
  const below = anchor.top + anchor.height + gap;
  const top = above >= gap || below + tip.height > viewport.height - gap ? above : below;
  const left = anchor.left + anchor.width / 2 - tip.width / 2;
  return {
    left: clamp(left, gap, viewport.width - gap - tip.width),
    top: clamp(top, gap, viewport.height - gap - tip.height),
  };
}

/**
 * 基準の横に出す位置を決める。右に出し、入らなければ左。どちらにも入らなければ placeTooltip（上か下）。上端を基準にそろえ、画面の外へははみ出さない。
 * @param {Rect} anchor 基準の位置（画面座標）
 * @param {{ width: number, height: number }} tip ツールチップの大きさ
 * @param {{ width: number, height: number }} viewport 画面の大きさ
 * @param {number} [gap=6] 基準・画面の端とのすき間（px）
 * @returns {{ left: number, top: number }}
 */
export function placeBeside(anchor, tip, viewport, gap = 6) {
  const right = anchor.left + anchor.width + gap;
  const left = anchor.left - gap - tip.width;
  const fits = right + tip.width <= viewport.width - gap ? right : left >= gap ? left : null;
  if (fits === null) return placeTooltip(anchor, tip, viewport, gap);
  return { left: fits, top: clamp(anchor.top, gap, viewport.height - gap - tip.height) };
}

/**
 * @param {number} v
 * @param {number} min
 * @param {number} max min より小さければ min を優先
 * @returns {number}
 */
function clamp(v, min, max) {
  return Math.max(min, Math.min(max, v));
}

/**
 * @typedef {object} Tooltip
 * @property {HTMLElement} element 浮かせて表示する要素（document.body に追加済み）
 * @property {(target: HTMLElement, content: () => string, options?: { beside?: HTMLElement }) => void} attach target に付ける。content は出すたびに呼ぶ（改行で複数行）。
 *   beside を渡すと、上下ではなくその要素の横に出す（縦に並んだ一覧で、ほかの項目を隠さない）
 * @property {(target: HTMLElement, at: (clientX: number, clientY: number) => AreaTip | null) => void} attachArea target の中の場所ごとに中身を変える（盤面のマスなど）。
 *   マウスは動くたびに at を呼び、中身か基準が変われば出し直す（null なら消す）。指では長押しした場所で呼ぶ
 * @property {() => void} hide 消す（中身が変わったときなどに呼ぶ）
 * @property {() => void} dispose 要素を取り除き、文書全体の監視をやめる
 */

/**
 * ツールチップを 1 つ作る。attach した要素の上でマウスを止めるか、指で longPressMs 押し続けると出す。
 * 長押しで出したときは、指を離したときのクリックを target に届けない（「使う」などが誤って動かない）。
 * 長押しの後は、次にどこかを触ると消える。
 * @param {{ longPressMs?: number, moveTolerance?: number, gap?: number, document?: Document }} [options]
 *   longPressMs: 長押しとみなす時間（既定 450）、moveTolerance: 長押し中に動いてよい距離 px（既定 10）、gap: 位置決めのすき間（既定 6）
 * @returns {Tooltip}
 */
export function createTooltip({ longPressMs = 450, moveTolerance = 10, gap = 6, document: doc = document } = {}) {
  const element = doc.createElement("div");
  element.setAttribute("role", "tooltip");
  Object.assign(element.style, {
    position: "fixed", left: "0", top: "0", display: "none", pointerEvents: "none", zIndex: "1000",
    maxWidth: "min(260px, calc(100vw - 16px))", padding: "6px 8px", boxSizing: "border-box", whiteSpace: "pre-line",
    background: COLOR.surface, color: COLOR.text, border: `1px solid ${COLOR.border}`, borderRadius: `${RADIUS.small}px`,
    fontFamily: FONT.mono, fontSize: "0.9em", lineHeight: "1.4",
  });
  doc.body.append(element);

  /** @param {Rect} anchor @param {string} text @param {typeof placeTooltip} [placer] */
  const show = (anchor, text, placer = placeTooltip) => {
    element.textContent = text;
    element.style.visibility = "hidden";
    element.style.display = "block";
    const tip = element.getBoundingClientRect();
    const view = doc.documentElement;
    const p = placer(anchor, tip, { width: view.clientWidth, height: view.clientHeight }, gap);
    const zoom = Number(element.style.getPropertyValue("zoom")) || 1; // 利用者が element を拡大していれば、left・top もその分大きくなる
    element.style.left = `${p.left / zoom}px`;
    element.style.top = `${p.top / zoom}px`;
    element.style.visibility = "visible";
  };
  const hide = () => { element.style.display = "none"; };
  /** 長押しで出した後、次に触ったら消す */
  let pinned = false;
  const onDocDown = () => { if (pinned) { pinned = false; hide(); } };
  doc.addEventListener("pointerdown", onDocDown, true);
  doc.addEventListener("scroll", hide, true);

  /**
   * 指の長押しで出す（出したら次に触ると消える）。長押しで出したときは、離したときの click を target に届けない。
   * @param {HTMLElement} target
   * @param {(clientX: number, clientY: number) => AreaTip | null} at 押した場所の中身
   * @param {typeof placeTooltip} [placer] 位置の決め方
   */
  const holdToShow = (target, at, placer = placeTooltip) => {
    Object.assign(target.style, { userSelect: "none", webkitUserSelect: "none", webkitTouchCallout: "none" });
    /** @type {ReturnType<typeof setTimeout> | undefined} */
    let timer;
    let start = { x: 0, y: 0 };
    let swallowClick = false;
    const cancel = () => { clearTimeout(timer); timer = undefined; };
    target.addEventListener("pointerdown", (e) => {
      swallowClick = false;
      if (e.pointerType === "mouse") return;
      start = { x: e.clientX, y: e.clientY };
      cancel();
      timer = setTimeout(() => {
        timer = undefined;
        const tip = at(start.x, start.y);
        if (!tip) return;
        swallowClick = true;
        show(tip.rect, tip.text, placer);
        pinned = true;
      }, longPressMs);
    });
    target.addEventListener("pointermove", (e) => {
      if (timer !== undefined && Math.hypot(e.clientX - start.x, e.clientY - start.y) > moveTolerance) cancel();
    });
    target.addEventListener("pointerup", cancel);
    target.addEventListener("pointercancel", cancel);
    target.addEventListener("contextmenu", (e) => e.preventDefault());
    target.addEventListener("click", (e) => {
      if (!swallowClick) return;
      swallowClick = false;
      e.preventDefault();
      e.stopImmediatePropagation();
    }, true);
  };

  return {
    element,
    hide,
    attach(target, content, { beside } = {}) {
      const placer = beside ? placeBeside : placeTooltip;
      const anchor = () => {
        const { left, top, width, height } = target.getBoundingClientRect();
        if (!beside) return { left, top, width, height };
        const host = beside.getBoundingClientRect();
        return { left: host.left, top, width: host.width, height };
      };
      target.addEventListener("pointerenter", (e) => { if (e.pointerType === "mouse") show(anchor(), content(), placer); });
      target.addEventListener("pointerleave", (e) => { if (e.pointerType === "mouse") hide(); });
      holdToShow(target, () => ({ text: content(), rect: anchor() }), placer);
    },
    attachArea(target, at) {
      let shown = "";
      target.addEventListener("pointermove", (e) => {
        if (e.pointerType !== "mouse") return;
        const tip = at(e.clientX, e.clientY);
        const key = tip ? `${tip.text}|${tip.rect.left}|${tip.rect.top}` : "";
        if (key === shown && (key === "" || element.style.display !== "none")) return;
        shown = key;
        if (tip) show(tip.rect, tip.text);
        else hide();
      });
      target.addEventListener("pointerleave", (e) => { if (e.pointerType === "mouse") { shown = ""; hide(); } });
      holdToShow(target, (x, y) => at(x, y));
    },
    dispose() {
      doc.removeEventListener("pointerdown", onDocDown, true);
      doc.removeEventListener("scroll", hide, true);
      element.remove();
    },
  };
}
