// モンスターの種族（GD 6.1・28・30 章）。種族を増やすときはここに 1 件足し、絵を data/sprites に足す。

/** @typedef {"hp" | "atk" | "def" | "spd"} StatKey */
/** @typedef {Readonly<Record<StatKey, number>>} StatBlock */
/** @typedef {"sleeper" | "shooter" | "coward" | "pack"} Trait sleeper 最初は眠っている / shooter 離れて撃ち、狙える間は寄らない / coward HP が減ると逃げる / pack 群れで出る */

/**
 * @typedef {object} Species
 * @property {string} id state に入る識別子
 * @property {string} name 表示名
 * @property {string} lineage 系統の id（data/lineages.js。GD 30 章）
 * @property {StatBlock} base 基礎値
 * @property {StatBlock} growth 成長率
 * @property {number} recruitRate 仲間率（0〜1、P4 で使う）
 * @property {number} exp 経験値（P3 で使う）
 * @property {Readonly<{ min: number, max: number }>} floors 出現階（両端を含む。ボスは BOSS の設定で出す）
 * @property {boolean} [boss] ボスなら true（通常の出現・仲間・色違いの対象外）
 * @property {readonly string[]} [themes] 出やすい景色の id（あればその景色にだけ出て、重みは SPAWN.nativeWeight。なければどの景色にも重み 1。GD 28 章）
 * @property {Trait} [trait] 行動の特徴（数値は data/rules.js の BEHAVIOR。GD 28 章）
 * @property {boolean} [unique] 専用の中ボスなら true（通常の出現の対象外。中ボスとしてだけ出る。GD 24 章。戦い方は data/midbosses.js）
 */

/** @type {readonly Readonly<Species>[]} */
export const SPECIES = Object.freeze([
  Object.freeze({
    id: "mokori", name: "モコリ", lineage: "beast",
    base: Object.freeze({ hp: 12, atk: 4, def: 3, spd: 5 }),
    growth: Object.freeze({ hp: 3.0, atk: 1.0, def: 1.0, spd: 0.5 }),
    recruitRate: 0.30, exp: 2, floors: Object.freeze({ min: 1, max: 3 }),
  }),
  Object.freeze({
    id: "tsunousa", name: "ツノウサ", lineage: "beast",
    base: Object.freeze({ hp: 9, atk: 6, def: 2, spd: 6 }),
    growth: Object.freeze({ hp: 2.4, atk: 1.4, def: 0.6, spd: 0.6 }),
    recruitRate: 0.25, exp: 3, floors: Object.freeze({ min: 1, max: 4 }),
  }),
  Object.freeze({
    id: "karatoge", name: "カラトゲ", lineage: "insect",
    base: Object.freeze({ hp: 15, atk: 4, def: 7, spd: 3 }),
    growth: Object.freeze({ hp: 3.4, atk: 0.9, def: 1.5, spd: 0.3 }),
    recruitRate: 0.15, exp: 4, floors: Object.freeze({ min: 2, max: 5 }),
  }),
  Object.freeze({
    id: "hibachi", name: "ヒバチ", lineage: "insect",
    base: Object.freeze({ hp: 8, atk: 5, def: 2, spd: 8 }),
    growth: Object.freeze({ hp: 2.2, atk: 1.1, def: 0.6, spd: 0.8 }),
    recruitRate: 0.12, exp: 4, floors: Object.freeze({ min: 3, max: 5 }),
  }),
  Object.freeze({
    id: "tsuchikure", name: "ツチクレ", lineage: "stone",
    base: Object.freeze({ hp: 18, atk: 6, def: 6, spd: 3 }),
    growth: Object.freeze({ hp: 3.6, atk: 1.2, def: 1.2, spd: 0.3 }),
    recruitRate: 0.10, exp: 5, floors: Object.freeze({ min: 3, max: 5 }),
  }),
  Object.freeze({
    id: "kazekiri", name: "カゼキリ", lineage: "bird",
    base: Object.freeze({ hp: 10, atk: 7, def: 3, spd: 9 }),
    growth: Object.freeze({ hp: 2.4, atk: 1.5, def: 0.7, spd: 0.9 }),
    recruitRate: 0.10, exp: 5, floors: Object.freeze({ min: 4, max: 5 }),
  }),
  Object.freeze({
    id: "nemuritake", name: "ネムリタケ", lineage: "plant",
    base: Object.freeze({ hp: 13, atk: 4, def: 3, spd: 3 }),
    growth: Object.freeze({ hp: 3.0, atk: 0.9, def: 0.9, spd: 0.3 }),
    recruitRate: 0.25, exp: 3, floors: Object.freeze({ min: 1, max: 2 }),
    themes: Object.freeze(["mossCave", "rootHollow", "mushroomGrotto"]), trait: "sleeper",
  }),
  Object.freeze({
    id: "potari", name: "ポタリ", lineage: "water",
    base: Object.freeze({ hp: 6, atk: 3, def: 2, spd: 6 }),
    growth: Object.freeze({ hp: 1.8, atk: 0.8, def: 0.5, spd: 0.6 }),
    recruitRate: 0.30, exp: 1, floors: Object.freeze({ min: 1, max: 3 }),
    themes: Object.freeze(["sunkenRuins"]), trait: "pack",
  }),
  Object.freeze({
    id: "kaimoguri", name: "カイモグリ", lineage: "water",
    base: Object.freeze({ hp: 14, atk: 4, def: 7, spd: 2 }),
    growth: Object.freeze({ hp: 3.0, atk: 0.9, def: 1.5, spd: 0.2 }),
    recruitRate: 0.18, exp: 3, floors: Object.freeze({ min: 1, max: 3 }),
    themes: Object.freeze(["sunkenRuins", "sandTemple"]), trait: "sleeper",
  }),
  Object.freeze({
    id: "kirabane", name: "キラバネ", lineage: "insect",
    base: Object.freeze({ hp: 9, atk: 6, def: 2, spd: 6 }),
    growth: Object.freeze({ hp: 2.2, atk: 1.3, def: 0.5, spd: 0.6 }),
    recruitRate: 0.15, exp: 4, floors: Object.freeze({ min: 2, max: 4 }),
    themes: Object.freeze(["crystalMine", "mushroomGrotto"]), trait: "shooter",
  }),
  Object.freeze({
    id: "yakeiwa", name: "ヤケイワ", lineage: "stone",
    base: Object.freeze({ hp: 20, atk: 6, def: 9, spd: 2 }),
    growth: Object.freeze({ hp: 3.6, atk: 1.1, def: 1.6, spd: 0.2 }),
    recruitRate: 0.10, exp: 6, floors: Object.freeze({ min: 3, max: 4 }),
    themes: Object.freeze(["emberRift", "sandTemple"]), trait: "sleeper",
  }),
  Object.freeze({
    id: "hitodamari", name: "ヒトダマリ", lineage: "spirit",
    base: Object.freeze({ hp: 11, atk: 7, def: 3, spd: 8 }),
    growth: Object.freeze({ hp: 2.4, atk: 1.4, def: 0.6, spd: 0.8 }),
    recruitRate: 0.12, exp: 5, floors: Object.freeze({ min: 3, max: 4 }),
    themes: Object.freeze(["emberRift", "boneVale"]), trait: "coward",
  }),
  Object.freeze({
    id: "hyougaeru", name: "ヒョウガエル", lineage: "water",
    base: Object.freeze({ hp: 13, atk: 6, def: 4, spd: 5 }),
    growth: Object.freeze({ hp: 2.8, atk: 1.2, def: 0.8, spd: 0.5 }),
    recruitRate: 0.14, exp: 5, floors: Object.freeze({ min: 3, max: 4 }),
    themes: Object.freeze(["frozenHollow"]), trait: "shooter",
  }),
  Object.freeze({
    id: "shimonoke", name: "シモノケ", lineage: "beast",
    base: Object.freeze({ hp: 24, atk: 7, def: 5, spd: 3 }),
    growth: Object.freeze({ hp: 4.0, atk: 1.3, def: 1.0, spd: 0.3 }),
    recruitRate: 0.10, exp: 7, floors: Object.freeze({ min: 3, max: 4 }),
    themes: Object.freeze(["frozenHollow"]),
  }),
  Object.freeze({
    id: "karayoroi", name: "カラヨロイ", lineage: "spirit",
    base: Object.freeze({ hp: 22, atk: 9, def: 9, spd: 4 }),
    growth: Object.freeze({ hp: 3.4, atk: 1.5, def: 1.5, spd: 0.4 }),
    recruitRate: 0.08, exp: 9, floors: Object.freeze({ min: 5, max: 5 }),
    themes: Object.freeze(["oldCastle"]),
  }),
  Object.freeze({
    id: "yorubasa", name: "ヨルバサ", lineage: "bird",
    base: Object.freeze({ hp: 10, atk: 7, def: 3, spd: 10 }),
    growth: Object.freeze({ hp: 2.2, atk: 1.3, def: 0.5, spd: 1.0 }),
    recruitRate: 0.10, exp: 5, floors: Object.freeze({ min: 5, max: 5 }),
    themes: Object.freeze(["oldCastle"]), trait: "pack",
  }),
  Object.freeze({
    id: "tsutamaki", name: "ツタマキ", lineage: "plant",
    base: Object.freeze({ hp: 14, atk: 4, def: 4, spd: 3 }),
    growth: Object.freeze({ hp: 3.0, atk: 0.9, def: 0.9, spd: 0.3 }),
    recruitRate: 0.22, exp: 3, floors: Object.freeze({ min: 1, max: 2 }),
    themes: Object.freeze(["mossCave"]),
  }),
  Object.freeze({
    id: "togemi", name: "トゲミ", lineage: "plant",
    base: Object.freeze({ hp: 12, atk: 6, def: 4, spd: 2 }),
    growth: Object.freeze({ hp: 2.6, atk: 1.2, def: 0.8, spd: 0.2 }),
    recruitRate: 0.15, exp: 4, floors: Object.freeze({ min: 2, max: 3 }),
    themes: Object.freeze(["sunkenRuins"]), trait: "shooter",
  }),
  Object.freeze({
    id: "kageboushi", name: "カゲボウシ", lineage: "spirit",
    base: Object.freeze({ hp: 8, atk: 8, def: 2, spd: 11 }),
    growth: Object.freeze({ hp: 1.9, atk: 1.6, def: 0.4, spd: 1.0 }),
    recruitRate: 0.10, exp: 5, floors: Object.freeze({ min: 3, max: 4 }),
    themes: Object.freeze(["crystalMine"]),
  }),
  Object.freeze({
    id: "yukifukuro", name: "ユキフクロ", lineage: "bird",
    base: Object.freeze({ hp: 11, atk: 6, def: 3, spd: 9 }),
    growth: Object.freeze({ hp: 2.4, atk: 1.2, def: 0.6, spd: 0.9 }),
    recruitRate: 0.12, exp: 5, floors: Object.freeze({ min: 3, max: 4 }),
    themes: Object.freeze(["frozenHollow"]), trait: "coward",
  }),
  Object.freeze({
    id: "wakaremochi", name: "ワカレモチ", lineage: "plant",
    base: Object.freeze({ hp: 22, atk: 6, def: 4, spd: 3 }),
    growth: Object.freeze({ hp: 3.2, atk: 1.1, def: 0.8, spd: 0.3 }),
    recruitRate: 0, exp: 12, floors: Object.freeze({ min: 1, max: 1 }), unique: true,
  }),
  Object.freeze({
    id: "yobigane", name: "ヨビガネ", lineage: "stone",
    base: Object.freeze({ hp: 18, atk: 5, def: 6, spd: 4 }),
    growth: Object.freeze({ hp: 3, atk: 1, def: 1.1, spd: 0.4 }),
    recruitRate: 0, exp: 12, floors: Object.freeze({ min: 2, max: 2 }), unique: true,
  }),
  Object.freeze({
    id: "yuragi", name: "ユラギ", lineage: "spirit",
    base: Object.freeze({ hp: 14, atk: 7, def: 3, spd: 7 }),
    growth: Object.freeze({ hp: 2.4, atk: 1.3, def: 0.6, spd: 0.8 }),
    recruitRate: 0, exp: 12, floors: Object.freeze({ min: 3, max: 3 }), unique: true,
  }),
  Object.freeze({
    id: "itomakigumo", name: "イトマキグモ", lineage: "insect",
    base: Object.freeze({ hp: 18, atk: 5, def: 4, spd: 5 }),
    growth: Object.freeze({ hp: 3, atk: 1, def: 1, spd: 0.4 }),
    recruitRate: 0, exp: 12, floors: Object.freeze({ min: 1, max: 1 }), unique: true,
  }),
  Object.freeze({
    id: "tsuzurabake", name: "ツヅラバケ", lineage: "spirit",
    base: Object.freeze({ hp: 20, atk: 6, def: 5, spd: 3 }),
    growth: Object.freeze({ hp: 3, atk: 1, def: 1, spd: 0.4 }),
    recruitRate: 0, exp: 12, floors: Object.freeze({ min: 1, max: 1 }), unique: true,
  }),
  Object.freeze({
    id: "utsushimi", name: "ウツシミ", lineage: "stone",
    base: Object.freeze({ hp: 18, atk: 6, def: 7, spd: 4 }),
    growth: Object.freeze({ hp: 3, atk: 1, def: 1, spd: 0.4 }),
    recruitRate: 0, exp: 13, floors: Object.freeze({ min: 2, max: 2 }), unique: true,
  }),
  Object.freeze({
    id: "marunomigame", name: "マルノミガメ", lineage: "water",
    base: Object.freeze({ hp: 24, atk: 6, def: 7, spd: 2 }),
    growth: Object.freeze({ hp: 3, atk: 1, def: 1, spd: 0.4 }),
    recruitRate: 0, exp: 13, floors: Object.freeze({ min: 2, max: 2 }), unique: true,
  }),
  Object.freeze({
    id: "hanamori", name: "ハナモリ", lineage: "plant",
    base: Object.freeze({ hp: 20, atk: 6, def: 5, spd: 3 }),
    growth: Object.freeze({ hp: 3, atk: 1, def: 1, spd: 0.4 }),
    recruitRate: 0, exp: 14, floors: Object.freeze({ min: 3, max: 3 }), unique: true,
  }),
  Object.freeze({
    id: "ashimoguri", name: "アシモグリ", lineage: "beast",
    base: Object.freeze({ hp: 18, atk: 8, def: 4, spd: 5 }),
    growth: Object.freeze({ hp: 3, atk: 1, def: 1, spd: 0.4 }),
    recruitRate: 0, exp: 14, floors: Object.freeze({ min: 3, max: 3 }), unique: true,
  }),
  Object.freeze({
    id: "futatsukage", name: "フタツカゲ", lineage: "spirit",
    base: Object.freeze({ hp: 16, atk: 8, def: 3, spd: 7 }),
    growth: Object.freeze({ hp: 3, atk: 1, def: 1, spd: 0.4 }),
    recruitRate: 0, exp: 16, floors: Object.freeze({ min: 4, max: 4 }), unique: true,
  }),
  Object.freeze({
    id: "tamezuchi", name: "タメヅチ", lineage: "stone",
    base: Object.freeze({ hp: 26, atk: 9, def: 6, spd: 2 }),
    growth: Object.freeze({ hp: 3, atk: 1, def: 1, spd: 0.4 }),
    recruitRate: 0, exp: 16, floors: Object.freeze({ min: 4, max: 4 }), unique: true,
  }),
  Object.freeze({
    id: "ayatsuriko", name: "アヤツリコ", lineage: "spirit",
    base: Object.freeze({ hp: 16, atk: 7, def: 4, spd: 6 }),
    growth: Object.freeze({ hp: 3, atk: 1, def: 1, spd: 0.4 }),
    recruitRate: 0, exp: 16, floors: Object.freeze({ min: 4, max: 4 }), unique: true,
  }),
  Object.freeze({
    id: "ooguro", name: "鋼殻王グロガネス", lineage: "insect",
    base: Object.freeze({ hp: 90, atk: 11, def: 9, spd: 6 }),
    growth: Object.freeze({ hp: 0, atk: 0, def: 0, spd: 0 }),
    recruitRate: 0, exp: 60, floors: Object.freeze({ min: 5, max: 5 }), boss: true,
  }),
  Object.freeze({
    id: "nagihara", name: "嵐翼王ヴィンナギ", lineage: "bird",
    base: Object.freeze({ hp: 96, atk: 11, def: 9, spd: 7 }),
    growth: Object.freeze({ hp: 0, atk: 0, def: 0, spd: 0 }),
    recruitRate: 0, exp: 60, floors: Object.freeze({ min: 5, max: 5 }), boss: true,
  }),
  Object.freeze({
    id: "mayunonushi", name: "繭冠王マユラギア", lineage: "insect",
    base: Object.freeze({ hp: 120, atk: 9, def: 18, spd: 3 }),
    growth: Object.freeze({ hp: 0, atk: 0, def: 0, spd: 0 }),
    recruitRate: 0, exp: 60, floors: Object.freeze({ min: 5, max: 5 }), boss: true,
  }),
  Object.freeze({
    id: "mayunonushi2", name: "羽化マユラギア", lineage: "insect",
    base: Object.freeze({ hp: 110, atk: 13, def: 12, spd: 9 }),
    growth: Object.freeze({ hp: 0, atk: 0, def: 0, spd: 0 }),
    recruitRate: 0, exp: 60, floors: Object.freeze({ min: 5, max: 5 }), boss: true,
  }),
  Object.freeze({
    id: "mayuqueen", name: "女王マユラギア", lineage: "insect",
    base: Object.freeze({ hp: 110, atk: 12, def: 13, spd: 7 }),
    growth: Object.freeze({ hp: 0, atk: 0, def: 0, spd: 0 }),
    recruitRate: 0, exp: 60, floors: Object.freeze({ min: 5, max: 5 }), boss: true,
  }),
  Object.freeze({
    id: "sumikui", name: "煤夜王ノクスミ", lineage: "spirit",
    base: Object.freeze({ hp: 74, atk: 9, def: 6, spd: 6 }),
    growth: Object.freeze({ hp: 0, atk: 0, def: 0, spd: 0 }),
    recruitRate: 0, exp: 60, floors: Object.freeze({ min: 5, max: 5 }), boss: true,
  }),
]);

/**
 * id から種族を引く。
 * @param {string} id
 * @returns {Readonly<Species>}
 */
export function speciesById(id) {
  const found = SPECIES.find((s) => s.id === id);
  if (!found) throw new Error(`speciesById: 不明な種族 ${id}`);
  return found;
}
