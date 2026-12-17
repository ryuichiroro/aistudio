// 専用の中ボス（unique）と大ボス（boss）の種族（GD 6.1・24・25 章）。戦い方は data/midbosses.js・data/bosses.js、雑魚は data/monsters.js（全部の一覧 SPECIES もそこ）。

/** @type {readonly Readonly<import("./monsters.js").Species>[]} */
export const BOSS_SPECIES = Object.freeze([
  Object.freeze({
    id: "wakaremochi", name: "ワカレモチ", lineage: "plant",
    base: Object.freeze({ hp: 20, atk: 6, def: 4, spd: 3, luk: 2 }),
    growth: Object.freeze({ hp: 3.2, atk: 1.1, def: 0.8, spd: 0.3, luk: 0.3 }),
    recruitRate: 0, exp: 12, floors: Object.freeze({ min: 1, max: 1 }), unique: true,
  }),
  Object.freeze({
    id: "yobigane", name: "ヨビガネ", lineage: "stone",
    base: Object.freeze({ hp: 18, atk: 5, def: 6, spd: 4, luk: 1 }),
    growth: Object.freeze({ hp: 3, atk: 1, def: 1.1, spd: 0.4, luk: 0.2 }),
    recruitRate: 0, exp: 12, floors: Object.freeze({ min: 2, max: 2 }), unique: true,
  }),
  Object.freeze({
    id: "yuragi", name: "ユラギ", lineage: "spirit",
    base: Object.freeze({ hp: 14, atk: 7, def: 3, spd: 7, luk: 5 }),
    growth: Object.freeze({ hp: 2.4, atk: 1.3, def: 0.6, spd: 0.8, luk: 0.6 }),
    recruitRate: 0, exp: 12, floors: Object.freeze({ min: 3, max: 3 }), unique: true,
  }),
  Object.freeze({
    id: "itomakigumo", name: "イトマキグモ", lineage: "insect",
    base: Object.freeze({ hp: 18, atk: 5, def: 4, spd: 5, luk: 3 }),
    growth: Object.freeze({ hp: 3, atk: 1, def: 1, spd: 0.4, luk: 0.4 }),
    recruitRate: 0, exp: 12, floors: Object.freeze({ min: 1, max: 1 }), unique: true,
  }),
  Object.freeze({
    id: "tsuzurabake", name: "ツヅラバケ", lineage: "spirit",
    base: Object.freeze({ hp: 18, atk: 5, def: 5, spd: 3, luk: 5 }),
    growth: Object.freeze({ hp: 3, atk: 1, def: 1, spd: 0.4, luk: 0.6 }),
    recruitRate: 0, exp: 12, floors: Object.freeze({ min: 1, max: 1 }), unique: true,
  }),
  Object.freeze({
    id: "utsushimi", name: "ウツシミ", lineage: "stone",
    base: Object.freeze({ hp: 18, atk: 6, def: 7, spd: 4, luk: 1 }),
    growth: Object.freeze({ hp: 3, atk: 1, def: 1, spd: 0.4, luk: 0.2 }),
    recruitRate: 0, exp: 13, floors: Object.freeze({ min: 2, max: 2 }), unique: true,
  }),
  Object.freeze({
    id: "marunomigame", name: "マルノミガメ", lineage: "water",
    base: Object.freeze({ hp: 24, atk: 6, def: 7, spd: 2, luk: 3 }),
    growth: Object.freeze({ hp: 3, atk: 1, def: 1, spd: 0.4, luk: 0.4 }),
    recruitRate: 0, exp: 13, floors: Object.freeze({ min: 2, max: 2 }), unique: true,
  }),
  Object.freeze({
    id: "hanamori", name: "ハナモリ", lineage: "plant",
    base: Object.freeze({ hp: 20, atk: 6, def: 5, spd: 3, luk: 2 }),
    growth: Object.freeze({ hp: 3, atk: 1, def: 1, spd: 0.4, luk: 0.3 }),
    recruitRate: 0, exp: 14, floors: Object.freeze({ min: 3, max: 3 }), unique: true,
  }),
  Object.freeze({
    id: "ashimoguri", name: "アシモグリ", lineage: "beast",
    base: Object.freeze({ hp: 18, atk: 8, def: 4, spd: 5, luk: 3 }),
    growth: Object.freeze({ hp: 3, atk: 1, def: 1, spd: 0.4, luk: 0.4 }),
    recruitRate: 0, exp: 14, floors: Object.freeze({ min: 3, max: 3 }), unique: true,
  }),
  Object.freeze({
    id: "futatsukage", name: "フタツカゲ", lineage: "spirit",
    base: Object.freeze({ hp: 16, atk: 8, def: 3, spd: 7, luk: 5 }),
    growth: Object.freeze({ hp: 3, atk: 1, def: 1, spd: 0.4, luk: 0.6 }),
    recruitRate: 0, exp: 16, floors: Object.freeze({ min: 4, max: 4 }), unique: true,
  }),
  Object.freeze({
    id: "tamezuchi", name: "タメヅチ", lineage: "stone",
    base: Object.freeze({ hp: 26, atk: 9, def: 6, spd: 2, luk: 1 }),
    growth: Object.freeze({ hp: 3, atk: 1, def: 1, spd: 0.4, luk: 0.2 }),
    recruitRate: 0, exp: 16, floors: Object.freeze({ min: 4, max: 4 }), unique: true,
  }),
  Object.freeze({
    id: "ayatsuriko", name: "アヤツリコ", lineage: "spirit",
    base: Object.freeze({ hp: 16, atk: 7, def: 4, spd: 6, luk: 5 }),
    growth: Object.freeze({ hp: 3, atk: 1, def: 1, spd: 0.4, luk: 0.6 }),
    recruitRate: 0, exp: 16, floors: Object.freeze({ min: 4, max: 4 }), unique: true,
  }),
  Object.freeze({
    id: "ooguro", name: "鋼殻王グロガネス", lineage: "insect",
    base: Object.freeze({ hp: 90, atk: 18, def: 10, spd: 6, luk: 0 }),
    growth: Object.freeze({ hp: 0, atk: 0, def: 0, spd: 0, luk: 0 }),
    recruitRate: 0, exp: 60, floors: Object.freeze({ min: 5, max: 5 }), boss: true,
  }),
  Object.freeze({
    id: "ooguro2", name: "緋翅王グロガネス", lineage: "insect",
    base: Object.freeze({ hp: 90, atk: 19, def: 9, spd: 9, luk: 0 }),
    growth: Object.freeze({ hp: 0, atk: 0, def: 0, spd: 0, luk: 0 }),
    recruitRate: 0, exp: 60, floors: Object.freeze({ min: 5, max: 5 }), boss: true,
  }),
  Object.freeze({
    id: "nagihara", finalHpRate: 2, name: "嵐翼王ヴィンナギ", lineage: "bird",
    base: Object.freeze({ hp: 96, atk: 22, def: 10, spd: 7, luk: 0 }),
    growth: Object.freeze({ hp: 0, atk: 0, def: 0, spd: 0, luk: 0 }),
    recruitRate: 0, exp: 60, floors: Object.freeze({ min: 5, max: 5 }), boss: true,
  }),
  Object.freeze({
    id: "nagihara2", finalHpRate: 2, name: "綿雲王ヴィンナギ", lineage: "bird",
    base: Object.freeze({ hp: 96, atk: 23, def: 9, spd: 9, luk: 0 }),
    growth: Object.freeze({ hp: 0, atk: 0, def: 0, spd: 0, luk: 0 }),
    recruitRate: 0, exp: 60, floors: Object.freeze({ min: 5, max: 5 }), boss: true,
  }),
  Object.freeze({
    id: "mayunonushi", name: "繭冠王マユラギア", lineage: "insect",
    base: Object.freeze({ hp: 120, atk: 9, def: 18, spd: 3, luk: 0 }),
    growth: Object.freeze({ hp: 0, atk: 0, def: 0, spd: 0, luk: 0 }),
    recruitRate: 0, exp: 60, floors: Object.freeze({ min: 5, max: 5 }), boss: true,
  }),
  Object.freeze({
    id: "mayunonushi2", name: "羽化マユラギア", lineage: "insect",
    base: Object.freeze({ hp: 110, atk: 13, def: 12, spd: 9, luk: 0 }),
    growth: Object.freeze({ hp: 0, atk: 0, def: 0, spd: 0, luk: 0 }),
    recruitRate: 0, exp: 60, floors: Object.freeze({ min: 5, max: 5 }), boss: true,
  }),
  Object.freeze({
    id: "mayuqueen", name: "女王マユラギア", lineage: "insect",
    base: Object.freeze({ hp: 110, atk: 12, def: 13, spd: 7, luk: 0 }),
    growth: Object.freeze({ hp: 0, atk: 0, def: 0, spd: 0, luk: 0 }),
    recruitRate: 0, exp: 60, floors: Object.freeze({ min: 5, max: 5 }), boss: true,
  }),
  Object.freeze({
    id: "sumikui", name: "煤夜王ノクスミ", lineage: "spirit",
    base: Object.freeze({ hp: 64, atk: 9, def: 6, spd: 6, luk: 0 }),
    growth: Object.freeze({ hp: 0, atk: 0, def: 0, spd: 0, luk: 0 }),
    recruitRate: 0, exp: 60, floors: Object.freeze({ min: 5, max: 5 }), boss: true,
  }),
  Object.freeze({
    id: "sumikui2", name: "喰夜王ノクスミ", lineage: "spirit",
    base: Object.freeze({ hp: 64, atk: 10, def: 6, spd: 7, luk: 0 }),
    growth: Object.freeze({ hp: 0, atk: 0, def: 0, spd: 0, luk: 0 }),
    recruitRate: 0, exp: 60, floors: Object.freeze({ min: 5, max: 5 }), boss: true,
  }),
]);
