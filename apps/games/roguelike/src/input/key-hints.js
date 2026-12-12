// キーの表示を出すか（GD 37.1）: 設定と、最後の操作がキーボードかどうかで決める。キーの操作そのものには関わらない。

/** @typedef {import("../data/panel.js").KeyHints} KeyHints */

/**
 * キーの表示を出すか。
 * @param {KeyHints} setting
 * @param {boolean} byKeyboard 最後の操作がキーボードか
 * @param {boolean} phone スマホか（設定によらず隠す）
 * @returns {boolean}
 */
export function keyHintsVisible(setting, byKeyboard, phone) {
  if (phone || setting === "never") return false;
  return setting === "always" || byKeyboard;
}

/**
 * 操作の種類を見張る。出すかどうかが変わったら onChange を呼ぶ。
 * @param {{ target: Pick<EventTarget, "addEventListener">, phone: boolean, setting: () => KeyHints, onChange: () => void }} options
 * @returns {{ visible: () => boolean }}
 */
export function watchKeyHints({ target, phone, setting, onChange }) {
  let byKeyboard = false;
  const visible = () => keyHintsVisible(setting(), byKeyboard, phone);
  /** @param {boolean} next */
  const used = (next) => {
    const before = visible();
    byKeyboard = next;
    if (visible() !== before) onChange();
  };
  target.addEventListener("keydown", (event) => {
    const e = /** @type {KeyboardEvent} */ (event);
    if (!e.ctrlKey && !e.altKey && !e.metaKey) used(true); // ブラウザのショートカットは数えない
  }, true);
  target.addEventListener("pointerdown", () => used(false), true);
  return { visible };
}
