// 遊び方の画面の操作（GD 49 章）。DOM を使わない。表示は ui/help.js。
import { GUIDE_PAGES } from "../data/guide.js";

/**
 * 入力のあとに開いている章。左右の移動でめくり、Enter は次へ（最後の章なら閉じる）、番号キーでその章、Esc と H で閉じる。
 * @param {number} page 今の章
 * @param {import("../data/keys.js").KeyAction} input
 * @returns {number | null} null は閉じる
 */
export function guideStep(page, input) {
  const last = GUIDE_PAGES.length - 1;
  switch (input.type) {
    case "close":
    case "help": return null;
    case "confirm": return page >= last ? null : page + 1;
    case "slot": return input.index <= last ? input.index : page;
    case "move": return input.dir === "e" ? Math.min(last, page + 1) : input.dir === "w" ? Math.max(0, page - 1) : page;
    default: return page;
  }
}

/**
 * 保存した「見たか」として正しい形か。
 * @param {unknown} v
 * @returns {v is { seen: boolean }}
 */
export function isGuideSeen(v) {
  return v !== null && typeof v === "object" && typeof (/** @type {any} */ (v)).seen === "boolean";
}
