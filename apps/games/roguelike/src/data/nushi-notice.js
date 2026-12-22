// ぬしの知らせの窓と札（GD 225 章）の文言と見た目。いつ出すかは core/nushi-notice.js、描画は ui/nushi-notice.js。
import { THEME } from "./view.js";

/** scale 対面の絵の倍率、width 窓の最大の幅（px）、glow 赤いふちの光（px）、openMs 出るときの動き（ミリ秒） */
export const NUSHI_NOTICE = Object.freeze({ scale: 5, width: 420, border: THEME.danger, glow: 18, openMs: 420, closePx: 44 });

export const NUSHI_NOTICE_TEXT = Object.freeze({
  sign: "ただならぬ気配……",
  /** @param {number} n ぬしの数（ぬし専用モンスターも数える） */
  here: (n) => (n === 1 ? "この階に、ぬしがいる。地図の印が居場所" : `この階に、ぬしが ${n} 体いる。地図の印が居場所`),
  /** ぬし専用モンスター（名前は対面まで伏せる） */
  lair: "この階の奥に、とてつもなく強いものが棲んでいる。住みかは地図の印の場所",
  meet: "ぬしが現れた！",
  /** @param {number} level */
  level: (level) => `Lv ${level}`,
  mate: "倒すと仲間になりたがることが多い",
  /** @param {number} stars 5 まで */
  danger: (stars) => `危険度 ${"★".repeat(stars)}${"☆".repeat(5 - stars)}`,
  close: "閉じる{（Enter / Esc）}",
  signClose: "閉じる",
  signCloseMark: "×",
});
