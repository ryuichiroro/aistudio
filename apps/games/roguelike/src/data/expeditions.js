// クリア記録とモンスターのストック（GD 12.2）。ivGain はクリア後の更新 1 回で、ストックの個体値が能力ごとに上がる上限。stockLimit は残しておける数の始まりで、実績で stockMax まで増える（保存を読むときの上限は、実績に関係なく stockMax。GD 260 章）。departSlots は出発時に連れて行ける数（実績で増える。data/achievements.js）。
import { SAVE_KEYS } from "./save-keys.js";
import { expeditionText } from "./strings.ja.js";

export const EXPEDITIONS = Object.freeze({ key: SAVE_KEYS.expeditions, version: 1, stockLimit: 10, stockMax: 14, startLevel: 1, ivGain: 2, departSlots: 1 });

export const EXPEDITION_TEXT = expeditionText(EXPEDITIONS.ivGain);
