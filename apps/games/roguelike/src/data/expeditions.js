// クリア記録とモンスターのストック（GD 12.2）。ivGain はクリア後の更新 1 回で、ストックの個体値が能力ごとに上がる上限。departSlots は出発時に連れて行ける数（実績で増える。data/achievements.js）。
import { expeditionText } from "./strings.ja.js";

export const EXPEDITIONS = Object.freeze({ key: "aistudio.roguelike.expeditions", version: 1, stockLimit: 10, startLevel: 1, ivGain: 2, departSlots: 1 });

export const EXPEDITION_TEXT = expeditionText(EXPEDITIONS.ivGain);
