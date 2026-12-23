// 盤面の手前に何か開いているかを、画面から確かめる。窓は data-dialog、盤面のメニューは data-menu、全体マップは data-map=full を付ける。

/** @param {HTMLElement} root @param {string} selector */
const shown = (root, selector) => [...root.querySelectorAll(selector)].some((w) => w.getClientRects().length > 0);

/** 窓・メニュー・全体マップのどれかが開いているか @param {HTMLElement} root 探す範囲 @returns {boolean} */
export const windowOpen = (root) => shown(root, "[data-dialog], [data-menu], [data-map=full]");

/** 盤面を押しても盤面に届かない窓が開いているか（メニューと、向き選びの案内は除く） @param {HTMLElement} root @returns {boolean} */
export const boardCovered = (root) => shown(root, "[data-dialog]:not([data-dialog=aim]), [data-map=full]");
