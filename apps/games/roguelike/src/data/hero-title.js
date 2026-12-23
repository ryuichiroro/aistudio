// 主人公が名乗る称号（GD 221 章）: 札の見た目と文言。称号の名前と条件は data/achievements.js。色は @kit/styles のトークンだけ。
import { COLOR } from "@kit/styles";

/** 称号の札（ui/title-badge.js）: 名前の黄色（accent）より目立たせない。flash は名乗ったときに 1 回だけ光らせる長さ（ミリ秒）と広がり（px） */
export const TITLE_BADGE = Object.freeze({
  color: COLOR.cold, background: COLOR.surface, border: COLOR.cold,
  fontSize: "0.8em", padding: "1px 6px", lineHeight: "1.3",
  flash: Object.freeze({ ms: 700, spread: 3, blur: 10 }),
});

/** 「名乗る」のボタンの大きさ（px）。指で押せる広さ */
export const WEAR_BUTTON = Object.freeze({ width: 72, height: 44 });

export const HERO_TITLE_TEXT = Object.freeze({
  list: "名乗る称号",
  change: "称号を選ぶ",
  /** 実績画面の、名乗り中の称号の横のボタン */
  swap: "変える",
  none: "称号なし",
  wear: "名乗る",
  worn: "名乗り中",
  /** @param {string} title */
  wearLabel: (title) => `称号「${title}」を名乗る`,
  /** @param {string} title */
  done: (title) => `「${title}」を名乗った`,
  note: "選んだ称号は、主人公の名前の隣に出る。能力は変わらない",
  /** @param {number} n まだ持っていない称号の数 */
  rest: (n) => `まだ持っていない称号: あと ${n} 個`,
});
