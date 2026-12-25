// ぬし（GD 32 章）: 雑魚の出現時にまれに現れる大物。確率・倍率・二つ名・専用の特技はここ。中ボス・大ボスはぬしにならない（巣窟の中ボスは特殊個体。data/elites.js）。

import { NEW_NUSHI_SKILLS } from "./skills2.js";

/**
 * rate: 1 体が出るときにぬしになる確率（1 階。1 階分の敵およそ 27 体で、会える確率は約 7%。GD 120 章）。perFloor: 1 階深くなるごとに rate に掛ける割合（1 + perFloor × (階 − 1) 倍）。
 * statScale: 能力値の倍率（階層の倍率にさらに掛ける）。recruitRate: 倒したときに仲間になりたがる確率（ふつうの仲間率の代わり）。
 * debugScale: ?debug=nushi のときに出現率に掛ける倍率
 */
export const NUSHI = Object.freeze({ rate: 1 / 370, perFloor: 0.15, statScale: 1.7, recruitRate: 0.85, debugScale: 64 });

/** ぬしがその階にいる間に流す緊急の曲（data/music/boss.js の BOSS_SONGS の名前） */
export const NUSHI_SONG = "nushiAlarm";

/** ぬしのいる部屋に入っている間の対決の曲（GD 187 章）: nushi ふつうのぬし / lord ぬし専用モンスター（同じ曲を速くしたもの） */
export const NUSHI_DUEL = Object.freeze({ nushi: "nushiDuel", lord: "nushiDuelRise" });

/** 二つ名（名前の前に付ける）。どれになるかはぬしになったときに乱数で選び、個体には並びの番号を持つ */
export const NUSHI_TITLES = Object.freeze([
  "いかずちの", "くれないの", "しろがねの", "こがねの", "あらしの", "つきよの", "ほむらの", "こおりの",
  "まぼろしの", "いにしえの", "やみよの", "あかつきの", "はがねの", "みずうみの", "ささやきの", "とどろきの",
  "よあけの", "たそがれの", "ゆきしろの", "ひかりの", "すみぞめの", "はるかぜの", "おおぞらの", "ちしおの",
]);

/** 種族 id → ぬしだけが持つ専用の特技（data/skills.js の id。仲間にしても持ち続ける） @type {Readonly<Record<string, string>>} */
export const NUSHI_SKILLS = Object.freeze({
  ...NEW_NUSHI_SKILLS,
  mokori: "nMokori", tsunousa: "nTsunousa", karatoge: "nKaratoge", hibachi: "nHibachi", tsuchikure: "nTsuchikure",
  kazekiri: "nKazekiri", nemuritake: "nNemuritake", tsutamaki: "nTsutamaki", potari: "nPotari", kaimoguri: "nKaimoguri",
  togemi: "nTogemi", kirabane: "nKirabane", kageboushi: "nKageboushi", yakeiwa: "nYakeiwa", hitodamari: "nHitodamari",
  hyougaeru: "nHyougaeru", yukifukuro: "nYukifukuro", shimonoke: "nShimonoke", karayoroi: "nKarayoroi", yorubasa: "nYorubasa",
  nehori: "nNehori", neishi: "nNeishi", shidagakure: "nShidagakure", tsuyukurage: "nTsuyukurage", sunamori: "nSunamori", karehane: "nKarehane",
  kokehiyo: "nKokehiyo", tomoshimushi: "nTomoshimushi", dorome: "nDorome", harisui: "nHarisui", sunabasami: "nSunabasami",
  homurao: "nHomurao", uzuhebi: "nUzuhebi", honekatari: "nHonekatari", kuchibana: "nKuchibana", rouzuka: "nRouzuka",
  nejimaru: "nNejimaru", horikarakuri: "nHorikarakuri", naoshigani: "nNaoshigani", miharime: "nMiharime", tetsumori: "nTetsumori",
});
