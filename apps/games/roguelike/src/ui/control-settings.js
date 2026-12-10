// 操作の設定（GD 17.3）: 8 方向パッドを出すか。保存と読み込みだけ（DOM を使わない）。
import { createStore } from "@kit/storage";
import { CONTROL_SETTINGS } from "../data/view.js";

/** @typedef {{ showPad: boolean }} ControlSettings */

/**
 * 設定として正しい形か。
 * @param {unknown} v
 * @returns {v is ControlSettings}
 */
export function isControlSettings(v) {
  return v !== null && typeof v === "object" && typeof /** @type {any} */ (v).showPad === "boolean";
}

/**
 * 操作の設定の保存先。ない・壊れた値は既定値（パッドを出さない）。
 * @param {Pick<Storage, "getItem" | "setItem">} [storage] 既定は localStorage
 */
export function createControlSettingsStore(storage) {
  return createStore({
    key: CONTROL_SETTINGS.storeKey, version: CONTROL_SETTINGS.version, validate: isControlSettings, storage,
    defaults: /** @type {ControlSettings} */ ({ ...CONTROL_SETTINGS.defaults }),
  });
}
