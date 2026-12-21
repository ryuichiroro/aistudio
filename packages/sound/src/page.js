// ページが見えているか・フォーカスがあるかで音を止めるかの判断と、その見張り。

/**
 * 音を止めるか: ページが見えていない（別のタブ・最小化・スマホでほかのアプリ）なら止める。
 * pauseOnBlur なら、見えていてもフォーカスが外れている（ほかのウィンドウを操作中）ときも止める。
 * @param {{ visible: boolean, focused: boolean, pauseOnBlur: boolean }} page
 * @returns {boolean}
 */
export function shouldPause(page) {
  return !page.visible || (page.pauseOnBlur && !page.focused);
}

/**
 * ページの見え方とフォーカスの変化を見張り、変わるたびに（と最初に 1 回）onChange を呼ぶ。返り値で見張りをやめる。
 * @param {(page: { visible: boolean, focused: boolean }) => void} onChange
 * @param {{ doc?: Document, win?: Window }} [options] 既定は document と window
 * @returns {() => void}
 */
export function watchPage(onChange, options = {}) {
  const doc = options.doc ?? document;
  const win = options.win ?? window;
  let pageHidden = false;
  /** @param {Event} [event] */
  const report = (event) => {
    if (event?.type === "pagehide") pageHidden = true;
    else if (event?.type === "pageshow") pageHidden = false;
    onChange({ visible: !pageHidden && doc.visibilityState !== "hidden", focused: doc.hasFocus() });
  };
  const events = /** @type {const} */ (["blur", "focus", "pagehide", "pageshow"]);
  doc.addEventListener("visibilitychange", report);
  for (const e of events) win.addEventListener(e, report);
  report();
  return () => {
    doc.removeEventListener("visibilitychange", report);
    for (const e of events) win.removeEventListener(e, report);
  };
}
