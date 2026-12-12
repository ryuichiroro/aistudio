// 主人公の名前（GD 58 章）: 保存先、長さ、名前を決める画面の文言。

/** 決めた名前の保存先と、名前の最大の文字数 */
export const HERO_NAME = Object.freeze({ key: "aistudio.roguelike.hero-name", version: 1, max: 8 });

export const NAME_TEXT = Object.freeze({
  title: "主人公の名前を決める",
  /** @param {number} max @param {string} fallback */
  note: (max, fallback) => `${max} 文字まで。空のままなら「${fallback}」になる`,
  later: "あとから設定で変えられる",
  discard: "はじめると、保存した続きは消える",
  ok: "この名前ではじめる{（Enter）}",
  rename: "決定{（Enter）}",
  setting: "主人公の名前",
  cancel: "戻る{（Esc）}",
});
