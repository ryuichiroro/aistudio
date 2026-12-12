// キーの表示を出すか（GD 37.1・85 章）。DOM を使わない。

/**
 * 設定が「常に表示」のときだけ出す。スマホでは設定によらず隠す。
 * @param {import("../data/panel.js").KeyHints} setting
 * @param {boolean} phone
 * @returns {boolean}
 */
export function keyHintsVisible(setting, phone) {
  return !phone && setting === "always";
}
