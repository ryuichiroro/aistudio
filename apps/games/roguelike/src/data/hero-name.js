// 主人公の名前（GD 58 章）: 保存先、長さ、名前を決める画面の文言。
import { SAVE_KEYS } from "./save-keys.js";

/** 決めた名前の保存先と、名前の最大の文字数 */
export const HERO_NAME = Object.freeze({ key: SAVE_KEYS.heroName, version: 1, max: 8 });

export const NAME_TEXT = Object.freeze({
  title: "主人公の名前と見た目",
  /** @param {number} max @param {string} fallback */
  note: (max, fallback) => `${max} 文字まで。空のままなら「${fallback}」になる`,
  later: "あとから設定で変えられる",
  discard: "はじめると、保存した続きは消える",
  ok: "この姿ではじめる{（Enter）}",
  rename: "決定{（Enter）}",
  setting: "名前と見た目",
  cancel: "戻る{（Esc）}",
});
