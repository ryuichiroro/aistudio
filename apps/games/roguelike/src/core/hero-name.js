// 主人公の名前（GD 58 章）: 決めた名前は state.player.name に持つ。決めていなければ MESSAGES.you で呼ぶ。
import { HERO_NAME } from "../data/hero-name.js";
import { MESSAGES } from "../data/messages.js";

/** @typedef {import("./reduce.js").GameState} GameState */

/**
 * 主人公の呼び名（ログと画面で使う）。
 * @param {{ player: { name?: string } }} state
 * @returns {string}
 */
export function heroName(state) {
  return state.player.name ?? MESSAGES.you;
}

/**
 * 入力した文字を名前の形に整える: 前後の空白・制御文字・キーの案内の印（{ } |）を除き、続く空白は 1 つにし、HERO_NAME.max 文字で切る。
 * @param {string} text
 * @returns {string} 使える文字がなければ空
 */
export function cleanHeroName(text) {
  const plain = text.replace(/[\p{Cc}\p{Cf}{}|]/gu, " ").replace(/\s+/gu, " ").trim();
  return [...plain].slice(0, HERO_NAME.max).join("").trim();
}

/**
 * 主人公に名前を付けた新しい state。空なら名前なし（「あなた」）。
 * @param {GameState} state
 * @param {string} text
 * @returns {GameState}
 */
export function withHeroName(state, text) {
  const { name: _, ...player } = state.player;
  const name = cleanHeroName(text);
  return { ...state, player: name ? { ...player, name } : player };
}
