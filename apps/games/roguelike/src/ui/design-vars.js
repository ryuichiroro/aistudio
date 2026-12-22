// 画面デザインの共通の値を CSS に渡す。選択枠を出すかどうかの印（最後の操作がキーか、マウス・指か）もここで付ける。
import { DESIGN_VARS } from "../data/design.js";

/** 共通の値を CSS の変数として html に付ける。 @param {HTMLElement} [html] */
export function applyDesignVars(html = document.documentElement) {
  for (const [name, value] of Object.entries(DESIGN_VARS)) html.style.setProperty(name, value);
}

/**
 * フォーカスが移るたびに、何の操作で移ったかを html の data-focus（"key" か "pointer"）に付ける。枠は "key" のときだけ出す（index.html）。
 * :focus-visible だけでは、マウスで選んだ入力欄や、押したあとにキーで歩いたときのボタンにも枠が出るため。
 * @param {Pick<Document, "addEventListener"> & { documentElement: { dataset: DOMStringMap } }} [doc]
 */
export function trackFocusSource(doc = document) {
  let source = "pointer";
  const on = (/** @type {string} */ type, /** @type {(e: Event) => void} */ run) => doc.addEventListener(type, run, true);
  on("pointerdown", () => { source = "pointer"; });
  on("keydown", (e) => {
    const { ctrlKey, altKey, metaKey } = /** @type {KeyboardEvent} */ (e);
    if (!ctrlKey && !altKey && !metaKey) source = "key"; // ウィンドウの切り替えなどは数えない
  });
  on("focusin", () => { doc.documentElement.dataset.focus = source; });
}
