// 冒険の終わり（GD 261 章）: 最終パーティーに入れる倒れた仲間の範囲、ゲームオーバーの記録の保存先、終了画面と冒険の記録の大きさと文言。
import { SAVE_KEYS } from "./save-keys.js";

/** 大ボス戦でないときに、最後の戦いで倒れたとみなす長さ（終わる前のターン数。同じ階だけ） */
export const LAST_FIGHT_TURNS = 30;

/** ゲームオーバーの記録: 保存先のキー、データの形の版、残す件数 */
export const DEFEATS = Object.freeze({ key: SAVE_KEYS.defeats, version: 1, limit: 30 });
