// 敵と持ち物のメニューを出す位置（GD 238・240 章）と、足元・加護・階段の窓と、スマホの申し出・空腹・ぬしの窓を出す位置（GD 243・246 章）: 主人公と相手を隠さず、範囲の中に収める。計算は DOM を使わない。
import { distance, sizeOf } from "../core/body.js";
import { pointIn } from "./ui-scale.js";

/** @typedef {{ left: number, top: number, width: number, height: number }} Rect */
/** 置いてよい範囲と、隠さない所（keep の先頭が選んだ敵。そのそばに出す） @typedef {{ area: Rect, keep: readonly Rect[] }} MenuSpace */

/** 隠さない所と、範囲の端とのすき間（px） */
const GAP = 4;
const end = (/** @type {number} */ from, /** @type {number} */ to, /** @type {number} */ v) => Math.max(from, Math.min(to, v));
/** 重なっている広さ @param {Rect} a @param {Rect} b */
const overlap = (a, b) => Math.max(0, Math.min(a.left + a.width, b.left + b.width) - Math.max(a.left, b.left)) * Math.max(0, Math.min(a.top + a.height, b.top + b.height) - Math.max(a.top, b.top));

/**
 * 敵の右、左、下、上の順に、範囲に収まって何も隠さない所を選ぶ。どれもだめなら、敵に沿って、反対の端か、主人公の手前か先までずらす。それもだめなら、範囲の中で隠す広さがいちばん小さい所。
 * @param {{ width: number, height: number }} size メニューの大きさ
 * @param {MenuSpace} space
 * @param {number} [prefer] 前に選んだ side。まだ入るなら、そこを選ぶ
 * @returns {{ left: number, top: number, side: number }}
 */
export function placeMenu(size, { area, keep }, prefer) {
  const [foe] = keep;
  const slides = [
    { left: foe.left, top: foe.top },
    { left: foe.left + foe.width - size.width, top: foe.top + foe.height - size.height },
    ...keep.slice(1).flatMap((k) => [{ left: k.left - GAP - size.width, top: k.top - GAP - size.height }, { left: k.left + k.width + GAP, top: k.top + k.height + GAP }]),
  ];
  const spots = slides.flatMap(({ left, top }) => [
    { left: foe.left + foe.width + GAP, top },
    { left: foe.left - GAP - size.width, top },
    { left, top: foe.top + foe.height + GAP },
    { left, top: foe.top - GAP - size.height },
  ]).map((p, side) => {
    const at = {
      left: end(area.left + GAP, area.left + area.width - GAP - size.width, p.left),
      top: end(area.top + GAP, area.top + area.height - GAP - size.height, p.top),
    };
    return { ...at, side, hidden: keep.reduce((sum, k) => sum + overlap({ ...at, ...size }, k), 0) };
  });
  const best = spots.find((s) => s.side === prefer && s.hidden === 0) ?? spots.reduce((a, b) => (b.hidden < a.hidden ? b : a));
  return { left: best.left, top: best.top, side: best.side };
}

/** @param {HTMLElement} root @param {Pick<DOMRect, "left" | "top" | "right" | "bottom">} r 画面上の位置 @returns {Rect} root の中の座標 */
const inside = (root, r) => {
  const [a, b] = [pointIn(root, r.left, r.top), pointIn(root, r.right, r.bottom)];
  return { left: a.x, top: a.y, width: b.x - a.x, height: b.y - a.y };
};

/**
 * 持ち物のメニューを置く範囲（GD 240 章）。広い画面では盤面の中なので、右の欄にいちばん近い端に出て、持ち物と仲間を隠さない。スマホでは画面全体で、押したマスだけを隠さない。
 * @param {HTMLElement} root
 * @param {HTMLElement} area 広い画面では盤面、スマホでは root
 * @param {HTMLElement} slot 押したマス
 * @returns {MenuSpace}
 */
export const slotSpace = (root, area, slot) => ({ area: inside(root, area.getBoundingClientRect()), keep: [inside(root, slot.getBoundingClientRect())] });

/**
 * 盤面と体の今の位置を、root の中の座標で測る。
 * @param {HTMLElement} root
 * @param {{ element: HTMLElement, cellRect: (cell: import("@kit/grid").Point) => Rect }} board
 * @param {readonly import("../core/body.js").Body[]} bodies 隠さない体。先頭のそばに出す
 * @returns {MenuSpace}
 */
export function menuSpace(root, board, bodies) {
  return {
    area: inside(root, board.element.getBoundingClientRect()),
    keep: bodies.map((b) => { const r = board.cellRect(b), n = sizeOf(b); return inside(root, { left: r.left, top: r.top, right: r.left + r.width * n, bottom: r.top + r.height * n }); }),
  };
}

/** 小さな選択の窓を置く範囲と、隠さない所（GD 243 章）。areas は先に試す順、hero は主人公、allies は隣の仲間 @typedef {{ areas: readonly Rect[], hero: Rect, allies: readonly Rect[] }} WindowSpace */

/**
 * 足元・加護・階段の窓の位置。主人公を隠さない所、その中で隣の仲間を隠さない所、その中で主人公にいちばん近い所の順に選ぶ。
 * どちらも隠さない所があれば必ず見つかる（範囲の端か、隠さない体の端に付けた位置をすべて試すため）。
 * @param {{ width: number, height: number }} size
 * @param {WindowSpace} space
 * @param {{ left: number, top: number } | null} [now] 今の位置。そこでも隠し方が増えなければ動かさない
 * @returns {{ left: number, top: number }}
 */
export function placeWindow(size, { areas, hero, allies }, now = null) {
  const keep = [hero, ...allies];
  const center = { x: hero.left + hero.width / 2, y: hero.top + hero.height / 2 };
  /** @type {{ left: number, top: number, cost: number[] } | null} */
  let best = null;
  const better = (/** @type {number[]} */ a, /** @type {number[]} */ b) => { const i = a.findIndex((v, n) => Math.abs(v - b[n]) > 0.01); return i >= 0 && a[i] < b[i]; };
  areas.forEach((area, order) => {
    const last = order === areas.length - 1;
    if (!last && (size.width > area.width || size.height > area.height)) return;
    const right = area.left + area.width - size.width, bottom = area.top + area.height - size.height;
    const cost = (/** @type {number} */ left, /** @type {number} */ top) => {
      const at = { left, top, ...size };
      return [overlap(at, hero), allies.reduce((sum, a) => sum + overlap(at, a), 0), order, Math.hypot(left + size.width / 2 - center.x, top + size.height / 2 - center.y)];
    };
    const spots = (/** @type {number} */ from, /** @type {number} */ to, /** @type {number} */ middle, /** @type {number} */ length, /** @type {"left" | "top"} */ side, /** @type {"width" | "height"} */ span) =>
      [from + GAP, to - GAP, middle, ...keep.flatMap((k) => [k[side] + k[span] + GAP, k[side] - GAP - length, k[side] + k[span], k[side] - length])].map((v) => Math.max(from, Math.min(to, v)));
    for (const top of spots(area.top, bottom, center.y - size.height / 2, size.height, "top", "height")) {
      for (const left of spots(area.left, right, center.x - size.width / 2, size.width, "left", "width")) {
        const c = cost(left, top);
        if (!best || better(c, best.cost)) best = { left, top, cost: c };
      }
    }
    if (now && best && now.left >= area.left && now.top >= area.top && now.left <= right && now.top <= bottom && !better(best.cost.slice(0, 2), cost(now.left, now.top).slice(0, 2))) best = { ...now, cost: [0, 0, -1, 0] };
  });
  const at = /** @type {{ left: number, top: number } | null} */ (best);
  return { left: at?.left ?? 0, top: at?.top ?? 0 };
}

/**
 * 盤面、入らなければ画面全体の中で、主人公と隣の仲間の今の位置を測る。
 * @param {HTMLElement} root
 * @param {Parameters<typeof menuSpace>[1]} board
 * @param {import("../core/reduce.js").GameState} state
 * @returns {WindowSpace}
 */
export function windowSpace(root, board, state) {
  const { area, keep: [hero, ...allies] } = menuSpace(root, board, [state.player, ...state.allies.filter((a) => distance(a, state.player) === 1)]);
  return { areas: [area, { left: 0, top: 0, width: root.clientWidth, height: root.clientHeight }], hero, allies };
}

/**
 * 地図の印を隠さずに窓を置く範囲（GD 257 章）。
 * @param {HTMLElement} root @param {HTMLElement} board 盤面（地図はこの中） @param {{ left: number, top: number, right: number, bottom: number }} mark 印の画面上の位置
 * @returns {WindowSpace}
 */
export const markSpace = (root, board, mark) => ({ areas: [inside(root, board.getBoundingClientRect()), { left: 0, top: 0, width: root.clientWidth, height: root.clientHeight }], hero: inside(root, mark), allies: [] });

/**
 * 窓を置く。開いている間は動かさず、中身（key）か範囲が変わったときだけ、必要なら置き直す。
 * @param {HTMLElement} element @param {() => WindowSpace | null} space null なら置かず、CSS の位置に戻す（PC の申し出など）
 * @returns {(key: string | null) => void} key は出している中身。null は閉じた
 */
export function createSpot(element, space) {
  let shown = "";
  /** @type {{ left: number, top: number } | null} */
  let at = null;
  return (key) => {
    const s = key === null ? null : space();
    if (!s) {
      if (at) Object.assign(element.style, { left: "", top: "", transform: "" });
      shown = "";
      at = null;
      return;
    }
    const next = JSON.stringify([key, s.areas]);
    if (next === shown) return;
    shown = next;
    element.style.transform = "none";
    // 1 を足すのは、測った大きさが整数に丸められているため
    at = placeWindow({ width: element.offsetWidth + 1, height: element.offsetHeight + 1 }, s, at);
    Object.assign(element.style, { left: `${at.left}px`, top: `${at.top}px` });
  };
}
