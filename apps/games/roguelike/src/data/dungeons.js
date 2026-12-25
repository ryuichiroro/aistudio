// ダンジョンの種類（GD 188 章）。違いはこの表だけで決まる。足すときは DUNGEONS に 1 件足し、解放する実績を data/achievements.js に書く。
import { SPAWN } from "./rules.js";

/** @typedef {"weak" | "normal" | "strong"} Strength 雑魚の強さの区分 */
/** @typedef {"normal" | "hard" | "nushiDen"} DungeonId */

/** 強さの区分の境目: 種族の基本経験値が weakMax 以下なら弱め、strongMin 以上なら強め、その間はふつう */
export const STRENGTH = Object.freeze({ weakMax: 3, strongMin: 7 });

/**
 * 種族の強さの区分。
 * @param {{ exp: number }} species
 * @returns {Strength}
 */
export function strengthOf(species) {
  return species.exp <= STRENGTH.weakMax ? "weak" : species.exp >= STRENGTH.strongMin ? "strong" : "normal";
}

/**
 * @typedef {object} Dungeon
 * @property {DungeonId} id
 * @property {string} name 選ぶ画面の名前
 * @property {string} note 選ぶ画面の説明
 * @property {number} initial 階に入ったときの雑魚の数（ボスの階の取り巻きは変わらない）
 * @property {number} interval 追加の敵が出る間隔（ターン）
 * @property {number} max 敵がこの数に届いたら追加しない
 * @property {number} floorsAhead 何階先の種族まで早く出るか
 * @property {readonly number[]} levelBonus 雑魚の Lv に足す値（1 階から。表より深い階は最後の値）
 * @property {readonly number[]} foePowerUp 敵（中ボス・大ボスも）の HP・攻撃・防御に、階ごとの底上げ FOE_POWER と重ねて掛ける倍率（1 階から。GD 222 章）
 * @property {number} nushiScale ぬしの出現率の倍率
 * @property {number} nushiSure 最後の階を除く各階で、入ったときに必ずぬしにする雑魚の数（出現率の判定とは別。敵の数は変わらない）
 * @property {number} [nushiFrom] ぬしの倍率（nushiScale）と必ず出る数（nushiSure）が効き始める階。それより浅い階は通常と同じ（なければ 1 階から。GD 279 章）
 * @property {number} [nushiStat] ふつうのぬしの能力の倍率（なければ NUSHI.statScale。GD 279 章）
 * @property {number} lordScale ぬし専用モンスターが住みつく確率（LORD.rate）の倍率
 * @property {number} shinyScale 色違いの出現率の倍率
 * @property {number} expRate 敵の経験値の倍率（端数は切り捨て。1 体から得る最低値 EXP_SHARE.min は変わらない）
 * @property {number} bossLevelBonus 5 階の大ボスの Lv（BOSS.level）に足す値
 * @property {number} bossPower 5 階の大ボスの HP・攻撃・防御の倍率
 * @property {number} bossHpRate 5 階の大ボスの HP にさらに掛ける倍率
 * @property {boolean} [eliteMidboss] 中ボスが必ず特殊個体のぬしになるか（GD 277 章。倍率は data/elites.js）
 * @property {Readonly<Record<Strength, number>>} weights 強さの区分ごとの、出現の重みの倍率（0 にはしない）
 */

/** 敵の強さを足さない階の並び */
const PLAIN_POWER = Object.freeze([1, 1, 1, 1, 1]);

/** いつものダンジョン。5 階は、1 階のほかでいちばん倒れにくかったので敵を強める @type {Readonly<Dungeon>} */
const NORMAL = Object.freeze({
  id: "normal", name: "通常ダンジョン", note: "いつもの冒険です。",
  initial: SPAWN.initial, interval: SPAWN.interval, max: SPAWN.max, floorsAhead: 0, levelBonus: Object.freeze([0]), foePowerUp: Object.freeze([1, 1, 1.03, 1.03, 1.1]), nushiScale: 1, nushiSure: 0, lordScale: 1, shinyScale: 1,
  expRate: 1, bossLevelBonus: 0, bossPower: 1, bossHpRate: 1,
  weights: Object.freeze({ weak: 1, normal: 1, strong: 1 }),
});

/** 選ぶ画面の並び。先頭がいつものダンジョン。強敵の 1 階は、主人公がまだ Lv1 なので Lv を足さない @type {readonly Readonly<Dungeon>[]} */
export const DUNGEONS = Object.freeze([
  NORMAL,
  Object.freeze({
    id: "hard", name: "強敵ダンジョン", note: "敵が多く、深い階の敵が早く現れます。ぬしと色違いにも会いやすくなります。",
    initial: 14, interval: 32, max: 20, floorsAhead: 1, levelBonus: Object.freeze([0, 1]), foePowerUp: PLAIN_POWER, nushiScale: 3, nushiSure: 0, lordScale: 1, shinyScale: 3,
    expRate: 0.75, bossLevelBonus: 4, bossPower: 1.3, bossHpRate: 1.5,
    weights: Object.freeze({ weak: 0.2, normal: 1, strong: 1.3 }),
  }),
  // いちばん難しい、やりこみ用（GD 277 章）。強さは強敵と同じ値から始め、あとで巣窟だけを調整できるように、ここに書く
  Object.freeze({
    id: "nushiDen", name: "ぬしの巣窟", note: "いちばん難しい。中ボスは特別なぬし。連れて帰った強い仲間と行くのがおすすめ。",
    initial: 14, interval: 32, max: 20, floorsAhead: 1, levelBonus: Object.freeze([0, 1]), foePowerUp: PLAIN_POWER, nushiScale: 10, nushiSure: 1, nushiFrom: 2, nushiStat: 1.4, lordScale: 3, shinyScale: 1,
    expRate: 0.75, bossLevelBonus: 4, bossPower: 1.3, bossHpRate: 1.5, eliteMidboss: true,
    weights: Object.freeze({ weak: 0.2, normal: 1, strong: 1.3 }),
  }),
]);

/** ダンジョンを選ぶ画面の見出し */
export const DUNGEON_TEXT = Object.freeze({ pick: "挑むダンジョンを選ぶ" });

/**
 * id からダンジョンの設定を引く。なければ（通常の冒険は state に id を持たない）通常。
 * @param {string} [id]
 * @returns {Readonly<Dungeon>}
 */
export function dungeonById(id) {
  return DUNGEONS.find((d) => d.id === id) ?? DUNGEONS[0];
}
