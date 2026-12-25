// ツールチップ: マウスを乗せると出し、指では長押しで出す。中身の文字は使う側が渡す。
import { COLOR, FONT, RADIUS } from "@kit/styles";

/** @typedef {{ left: number, top: number, width: number, height: number }} Rect */
/** 札の幅の上限 */
const MAX_WIDTH = "min(260px, calc(100vw - 16px))";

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
 * 入れ物（カードなど）の幅の中で、出す位置を決める。基準の上、入らなければ下、それも入れ物に入らなければ基準の右か左。どれも入れ物に入らないときは placeTooltip の高さにして、左右だけ入れ物に収める。
 * @param {Rect} anchor 基準の位置（画面座標）
 * @param {{ width: number, height: number }} tip ツールチップの大きさ（幅は入れ物の幅まで）
 * @param {{ width: number, height: number }} viewport 画面の大きさ
 * @param {Rect} host 入れ物の位置（画面座標）
 * @param {number} [gap=6] 基準・画面の端とのすき間（px）
 * @returns {{ left: number, top: number }}
 */
export function placeWithin(anchor, tip, viewport, host, gap = 6) {
  const right = host.left + host.width;
  const top = Math.max(host.top, gap);
  const bottom = Math.min(host.top + host.height, viewport.height - gap);
  const left = clamp(anchor.left + anchor.width / 2 - tip.width / 2, Math.max(host.left, gap), Math.min(right, viewport.width - gap) - tip.width);
  const above = anchor.top - gap - tip.height;
  const below = anchor.top + anchor.height + gap;
  if (above >= top) return { left, top: above };
  if (below + tip.height <= bottom) return { left, top: below };
  const after = anchor.left + anchor.width + gap;
  const before = anchor.left - gap - tip.width;
  const side = after + tip.width <= right ? after : before >= host.left ? before : null;
  if (side !== null && tip.height <= bottom - top) return { left: side, top: clamp(anchor.top, top, bottom - tip.height) };
  return { left, top: placeTooltip(anchor, tip, viewport, gap).top };
}

/**
 * host（一覧の欄など）の左の外側に出す位置を決める。上端を基準にそろえ、画面の外へははみ出さない。左に入らなければ placeTooltip（上か下）。
 * @param {Rect} anchor 基準の位置（画面座標）
 * @param {{ width: number, height: number }} tip ツールチップの大きさ
 * @param {{ width: number, height: number }} viewport 画面の大きさ
 * @param {Rect} host 隠さない要素の位置（画面座標）
 * @param {number} [gap=6] 基準・画面の端とのすき間（px）
 * @returns {{ left: number, top: number }}
 */
export function placeLeftOf(anchor, tip, viewport, host, gap = 6) {
  const left = host.left - gap - tip.width;
  if (left < gap) return placeTooltip(anchor, tip, viewport, gap);
  return { left, top: clamp(anchor.top, gap, viewport.height - gap - tip.height) };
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
 * @typedef {object} AttachOptions
 * @property {HTMLElement} [beside] 渡すと、上下ではなくその要素の横に出す（縦に並んだ一覧で、ほかの項目を隠さない）
 * @property {HTMLElement} [within] 渡すと、その要素の幅の中に出す（横に並んだカードで、隣のカードを隠さない）。beside とは一緒に使わない
 * @property {() => HTMLElement | null} [leftOf] 出すたびに呼び、返した要素の左の外側に出す（右端の一覧で、一覧を隠さない）。null か、左に入らなければ上か下。beside・within とは一緒に使わない
 * @property {boolean} [press] 押したとき（click）と、キーボードで選んだときにも出す（説明を見るだけの行向け）。指で出したものは、もう一度押すと消える。選択が移ると消える
 * @property {boolean} [focus] キーボードで選んだときにも出す（押すと別のことが起きるボタン向け。押しても出さない）。選択が移ると消える。press なら書かなくてよい
 * @property {boolean} [keepWords] 空白と、content に入れた幅のない空白（U+200B）だけで折り返す（1 語が幅より長いときを除く）
 */

/**
 * @typedef {object} Tooltip
 * @property {HTMLElement} element 浮かせて表示する要素（document.body に追加済み）
 * @property {(target: HTMLElement, content: () => string, options?: AttachOptions) => void} attach target に付ける。content は出すたびに呼ぶ（改行で複数行）。
 * @property {(target: HTMLElement, at: (clientX: number, clientY: number) => AreaTip | null, options?: Pick<AttachOptions, "keepWords">) => void} attachArea target の中の場所ごとに中身を変える（盤面のマスなど）。
 *   マウスは動くたびに at を呼び、中身か基準が変われば出し直す（null なら消す）。指では長押しした場所で呼ぶ
 * @property {() => void} hide 消す（中身が変わったときなどに呼ぶ）
 * @property {() => void} dispose 要素を取り除き、文書全体の監視をやめる
 */

/**
 * ツールチップを 1 つ作る。attach した要素の上でマウスを止めるか、指で longPressMs 押し続けると出す。
 * 長押しで出したときは、指を離したときのクリックを target に届けない（「使う」などが誤って動かない）。
 * 長押しの後は、次にどこかを触ると消える。
 * @param {{ longPressMs?: number, moveTolerance?: number, gap?: number, document?: Document, onHold?: () => void }} [options]
 *   longPressMs: 長押しとみなす時間（既定 450）、moveTolerance: 長押し中に動いてよい距離 px（既定 10）、gap: 位置決めのすき間（既定 6）、onHold: 指の長押しで説明を出すたびに呼ぶ
 * @returns {Tooltip}
 */
export function createTooltip({ longPressMs = 450, moveTolerance = 10, gap = 6, document: doc = document, onHold } = {}) {
  const element = doc.createElement("div");
  element.setAttribute("role", "tooltip");
  Object.assign(element.style, {
    position: "fixed", left: "0", top: "0", display: "none", pointerEvents: "none", zIndex: "1000",
    maxWidth: MAX_WIDTH, padding: "6px 8px", boxSizing: "border-box", whiteSpace: "pre-line",
    background: COLOR.surface, color: COLOR.text, border: `1px solid ${COLOR.border}`, borderRadius: `${RADIUS.small}px`,
    fontFamily: FONT.mono, fontSize: "0.9em", lineHeight: "1.4",
  });
  doc.body.append(element);

  /** @param {Rect} anchor @param {string} text @param {typeof placeTooltip} [placer] @param {boolean} [keepWords] @param {HTMLElement} [within] */
  const show = (anchor, text, placer = placeTooltip, keepWords = false, within) => {
    const host = within?.getBoundingClientRect();
    const zoom = Number(element.style.getPropertyValue("zoom")) || 1; // 利用者が element を拡大していれば、left・top もその分大きくなる
    element.style.maxWidth = host ? `min(260px, ${host.width / zoom}px)` : MAX_WIDTH;
    element.style.wordBreak = keepWords ? "keep-all" : "";
    element.style.overflowWrap = keepWords ? "break-word" : "";
    follow = null;
    element.textContent = text;
    element.style.visibility = "hidden";
    element.style.display = "block";
    const tip = element.getBoundingClientRect();
    const view = doc.documentElement;
    const size = { width: view.clientWidth, height: view.clientHeight };
    const p = host ? placeWithin(anchor, tip, size, host, gap) : placer(anchor, tip, size, gap);
    element.style.left = `${p.left / zoom}px`;
    element.style.top = `${p.top / zoom}px`;
    element.style.visibility = "visible";
  };
  /** キーボードで選んで出した説明を、送ったあとの位置に出し直す（ほかの出し方なら null） @type {(() => void) | null} */
  let follow = null;
  const hide = () => { element.style.display = "none"; follow = null; };
  const onScroll = () => { if (follow) follow(); else hide(); };
  /** 指で出した要素。次に触ったら消す @type {HTMLElement | null} */
  let pinned = null;
  /** 今の指が触れたときに消した要素（同じ要素を押し直したら、出し直さない） @type {HTMLElement | null} */
  let closed = null;
  const onDocDown = () => { closed = pinned; if (pinned) { pinned = null; hide(); } };
  doc.addEventListener("pointerdown", onDocDown, true);
  doc.addEventListener("scroll", onScroll, true);

  /**
   * 指の長押しで出す（出したら次に触ると消える）。長押しで出したときは、離したときの click を target に届けない。
   * @param {HTMLElement} target
   * @param {(clientX: number, clientY: number) => AreaTip | null} at 押した場所の中身
   * @param {typeof placeTooltip} [placer] 位置の決め方
   * @param {boolean} [keepWords]
   * @param {HTMLElement} [within]
   */
  const holdToShow = (target, at, placer = placeTooltip, keepWords = false, within) => {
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
        show(tip.rect, tip.text, placer, keepWords, within);
        pinned = target;
        onHold?.();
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
    attach(target, content, { beside, within, leftOf, press = false, focus = press, keepWords = false } = {}) {
      /** @type {typeof placeTooltip} */
      const placer = beside ? placeBeside : (rect, tip, view, space) => {
        const host = leftOf?.();
        return host ? placeLeftOf(rect, tip, view, host.getBoundingClientRect(), space) : placeTooltip(rect, tip, view, space);
      };
      const anchor = () => {
        const { left, top, width, height } = target.getBoundingClientRect();
        if (!beside) return { left, top, width, height };
        const host = beside.getBoundingClientRect();
        return { left: host.left, top, width: host.width, height };
      };
      const open = () => show(anchor(), content(), placer, keepWords, within);
      target.addEventListener("pointerenter", (e) => { if (e.pointerType === "mouse") open(); });
      target.addEventListener("pointerleave", (e) => { if (e.pointerType === "mouse") hide(); });
      holdToShow(target, () => ({ text: content(), rect: anchor() }), placer, keepWords, within);
      if (focus) {
        const openByKey = () => { open(); follow = openByKey; }; // 選んだ要素が見える所まで送られても、消さずに付いていく
        target.addEventListener("focus", () => { if (target.matches(":focus-visible")) openByKey(); });
        target.addEventListener("blur", () => { if (!pinned || pinned === target) hide(); }); // ほかの要素を長押しして選択が移ったときは、そちらの説明を残す
      }
      if (!press) return;
      target.addEventListener("click", () => {
        const again = closed === target;
        closed = null;
        if (again) return;
        open();
        pinned = target;
      });
      target.addEventListener("pointerleave", (e) => { if (e.pointerType === "mouse") pinned = null; });
    },
    attachArea(target, at, { keepWords = false } = {}) {
      let shown = "";
      target.addEventListener("pointermove", (e) => {
        if (e.pointerType !== "mouse") return;
        const tip = at(e.clientX, e.clientY);
        const key = tip ? `${tip.text}|${tip.rect.left}|${tip.rect.top}` : "";
        if (key === shown && (key === "" || element.style.display !== "none")) return;
        shown = key;
        if (tip) show(tip.rect, tip.text, placeTooltip, keepWords);
        else hide();
      });
      target.addEventListener("pointerleave", (e) => { if (e.pointerType === "mouse") { shown = ""; hide(); } });
      holdToShow(target, (x, y) => at(x, y), placeTooltip, keepWords);
    },
    dispose() {
      doc.removeEventListener("pointerdown", onDocDown, true);
      doc.removeEventListener("scroll", onScroll, true);
      element.remove();
    },
  };
}
