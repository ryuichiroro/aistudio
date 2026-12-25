// 演出の終わりを待つ間（GD 256 章）の操作を捨てる。待つ間に始めたキーやタップは、離すまで捨て続け、開いた窓の決定にしない。
import { createOpenGuard } from "./open-guard.js";

/** ブラウザの操作は止めない @param {KeyboardEvent} e */
const forBrowser = (e) => e.ctrlKey || e.altKey || e.metaKey || /^F\d+$/.test(e.code);
/** @param {Event} e */
const drop = (e) => { e.preventDefault(); e.stopImmediatePropagation(); };

/**
 * window のいちばん手前で受けて、待つ間の操作をほかへ届けない。
 * @param {Pick<EventTarget, "addEventListener">} win
 * @param {() => boolean} holding 窓を待たせているか
 * @param {ReturnType<typeof createOpenGuard>} [guard] 窓が出た直後の待ち（連打の続きを受けない）
 * @returns {{ release: () => void }} release は、待たせた窓が出るときに呼ぶ
 */
export function blockWhile(win, holding, guard = createOpenGuard()) {
  let open = true; // 待たせた窓が出てからの待ちが済んだか
  const blocked = () => holding() || (!open && !(open = guard.ready()));
  /** 押しているキーと、そのうち離すまで捨てるもの @type {Set<string>} */
  const down = new Set();
  /** @type {Set<string>} */
  const stale = new Set();
  let tapped = false;
  const on = (/** @type {string} */ type, /** @type {(e: any) => void} */ handler) => win.addEventListener(type, handler, { capture: true });
  on("keydown", (e) => {
    if (forBrowser(e)) return;
    if (!e.repeat) stale.delete(e.code);
    down.add(e.code);
    if (blocked()) stale.add(e.code);
    if (stale.has(e.code)) drop(e);
  });
  on("keyup", (e) => { down.delete(e.code); stale.delete(e.code); });
  on("blur", (e) => { if (e.target === win) down.clear(); });
  on("pointerdown", (e) => { tapped = blocked(); if (tapped) drop(e); });
  on("click", (e) => { // detail が 0 なら、キーで押したボタン
    if (blocked() || (tapped && e.detail > 0)) drop(e);
  });
  return {
    release() {
      for (const code of down) stale.add(code);
      open = false;
      guard.open();
    },
  };
}
