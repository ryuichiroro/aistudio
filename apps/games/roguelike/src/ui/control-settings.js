// 操作の設定（GD 17.3・26.1）: 8 方向パッドを出すか、乗ったアイテムを自動で拾うか。保存と読み込みだけ（DOM を使わない）。
import { createStore } from "@kit/storage";
import { CONTROL_SETTINGS } from "../data/view.js";

/** @typedef {{ showPad: boolean, autoPickup: boolean }} ControlSettings */

/**
 * 設定として正しい形か。
 * @param {unknown} v
 * @returns {v is ControlSettings}
 */
export function isControlSettings(v) {
  if (v === null || typeof v !== "object") return false;
  const s = /** @type {any} */ (v);
  return typeof s.showPad === "boolean" && (s.autoPickup === undefined || typeof s.autoPickup === "boolean"); // autoPickup の無い前の版も使う（読むときに既定値を足す）
}

/**
 * 操作の設定の保存先。ない・壊れた値は既定値（パッドを出さない・自動で拾う）。読んだ値は loadControlSettings で既定値と合わせる。
 * @param {Pick<Storage, "getItem" | "setItem">} [storage] 既定は localStorage
 */
export function createControlSettingsStore(storage) {
  return createStore({
    key: CONTROL_SETTINGS.storeKey, version: CONTROL_SETTINGS.version, validate: isControlSettings, storage,
    defaults: /** @type {ControlSettings} */ ({ ...CONTROL_SETTINGS.defaults }),
  });
}

/**
 * 保存した設定を読み、足りない項目を既定値で埋める。
 * @param {{ load: () => ControlSettings }} store
 * @returns {ControlSettings}
 */
export function loadControlSettings(store) {
  return { ...CONTROL_SETTINGS.defaults, ...store.load() };
}
