// 雑魚の種族の追加（4 回目。GD 75 章）: 今までの 8 系統に 3 種ずつと、新しい系統「悪魔」5 種。全部の一覧 SPECIES は data/monsters.js。

/** @typedef {import("./monsters.js").Species} Species */

/** @param {Species} s @returns {Readonly<Species>} */
const species = (s) => Object.freeze({ ...s, base: Object.freeze({ ...s.base }), growth: Object.freeze({ ...s.growth }), floors: Object.freeze({ ...s.floors }), themes: Object.freeze([...(s.themes ?? [])]) });

/** @type {readonly Readonly<Species>[]} */
export const NEW_SPECIES = Object.freeze([
  species({
    id: "harikoro", name: "ハリコロ", lineage: "beast", base: { hp: 11, atk: 5, def: 4, spd: 4, luk: 3 }, growth: { hp: 2.8, atk: 1.1, def: 1, spd: 0.4, luk: 0.4 },
    recruitRate: 0.26, exp: 3, floors: { min: 1, max: 2 }, themes: ["mossCave", "rootHollow", "gemVault"],
  }),
  species({
    id: "iwaguma", name: "イワグマ", lineage: "beast", base: { hp: 24, atk: 8, def: 6, spd: 2, luk: 2 }, growth: { hp: 4, atk: 1.4, def: 1.1, spd: 0.2, luk: 0.3 },
    recruitRate: 0.1, exp: 7, floors: { min: 3, max: 4 }, themes: ["crystalMine", "sandTemple"],
  }),
  species({
    id: "yorugitsune", name: "ヨルギツネ", lineage: "beast", base: { hp: 14, atk: 8, def: 3, spd: 9, luk: 6 }, growth: { hp: 2.6, atk: 1.5, def: 0.6, spd: 0.9, luk: 0.7 },
    recruitRate: 0.1, exp: 6, floors: { min: 4, max: 5 }, themes: ["boneVale", "oldCastle", "starShrine"],
  }),
  species({
    id: "mureari", name: "ムレアリ", lineage: "insect", base: { hp: 7, atk: 4, def: 4, spd: 5, luk: 2 }, growth: { hp: 1.9, atk: 0.9, def: 0.9, spd: 0.5, luk: 0.3 },
    recruitRate: 0.26, exp: 2, floors: { min: 1, max: 2 }, themes: ["rootHollow", "sunkenRuins", "gemVault"], trait: "pack",
  }),
  species({
    id: "kamagiri", name: "カマギリ", lineage: "insect", base: { hp: 12, atk: 8, def: 3, spd: 7, luk: 4 }, growth: { hp: 2.5, atk: 1.5, def: 0.6, spd: 0.7, luk: 0.5 },
    recruitRate: 0.14, exp: 5, floors: { min: 2, max: 4 }, themes: ["mushroomGrotto", "crystalMine"],
  }),
  species({
    id: "dokuga", name: "ドクガ", lineage: "insect", base: { hp: 13, atk: 6, def: 3, spd: 8, luk: 5 }, growth: { hp: 2.5, atk: 1.2, def: 0.6, spd: 0.8, luk: 0.6 },
    recruitRate: 0.1, exp: 6, floors: { min: 4, max: 5 }, themes: ["boneVale", "oldCastle", "gearKeep"],
  }),
  species({
    id: "kawasen", name: "カワセン", lineage: "bird", base: { hp: 9, atk: 5, def: 2, spd: 9, luk: 5 }, growth: { hp: 2.2, atk: 1.1, def: 0.5, spd: 0.8, luk: 0.6 },
    recruitRate: 0.22, exp: 3, floors: { min: 1, max: 3 }, themes: ["sunkenRuins", "palmShore"],
  }),
  species({
    id: "hashibuto", name: "ハシブト", lineage: "bird", base: { hp: 14, atk: 7, def: 4, spd: 7, luk: 5 }, growth: { hp: 2.7, atk: 1.3, def: 0.8, spd: 0.7, luk: 0.6 },
    recruitRate: 0.13, exp: 5, floors: { min: 3, max: 4 }, themes: ["sandTemple", "boneVale"],
  }),
  species({
    id: "homurabane", name: "ホムラバネ", lineage: "bird", base: { hp: 11, atk: 7, def: 3, spd: 8, luk: 5 }, growth: { hp: 2.3, atk: 1.4, def: 0.6, spd: 0.8, luk: 0.6 },
    recruitRate: 0.11, exp: 6, floors: { min: 3, max: 4 }, themes: ["emberRift"], trait: "shooter",
  }),
  species({
    id: "koroishi", name: "コロイシ", lineage: "stone", base: { hp: 9, atk: 3, def: 7, spd: 3, luk: 1 }, growth: { hp: 2.1, atk: 0.8, def: 1.4, spd: 0.3, luk: 0.2 },
    recruitRate: 0.24, exp: 2, floors: { min: 1, max: 2 }, themes: ["mossCave", "sunkenRuins", "gemVault"], trait: "pack",
  }),
  species({
    id: "kooriiwa", name: "コオリイワ", lineage: "stone", base: { hp: 21, atk: 7, def: 8, spd: 2, luk: 1 }, growth: { hp: 3.7, atk: 1.2, def: 1.5, spd: 0.2, luk: 0.2 },
    recruitRate: 0.1, exp: 6, floors: { min: 3, max: 4 }, themes: ["frozenHollow"], trait: "sleeper",
  }),
  species({
    id: "ishibane", name: "イシバネ", lineage: "stone", base: { hp: 20, atk: 8, def: 8, spd: 4, luk: 2 }, growth: { hp: 3.5, atk: 1.4, def: 1.5, spd: 0.4, luk: 0.2 },
    recruitRate: 0.08, exp: 8, floors: { min: 4, max: 5 }, themes: ["boneVale", "oldCastle", "starShrine", "gearKeep"], trait: "sleeper",
  }),
  species({
    id: "donkoro", name: "ドンコロ", lineage: "plant", base: { hp: 10, atk: 4, def: 4, spd: 4, luk: 4 }, growth: { hp: 2.5, atk: 0.9, def: 0.9, spd: 0.4, luk: 0.5 },
    recruitRate: 0.28, exp: 2, floors: { min: 1, max: 2 }, themes: ["mossCave", "rootHollow"], trait: "coward",
  }),
  species({
    id: "sakebine", name: "サケビネ", lineage: "plant", base: { hp: 14, atk: 5, def: 4, spd: 3, luk: 3 }, growth: { hp: 2.9, atk: 1, def: 0.8, spd: 0.3, luk: 0.4 },
    recruitRate: 0.17, exp: 4, floors: { min: 2, max: 3 }, themes: ["mushroomGrotto", "sunkenRuins"], trait: "sleeper",
  }),
  species({
    id: "sabotaro", name: "サボタロ", lineage: "plant", base: { hp: 16, atk: 6, def: 5, spd: 2, luk: 3 }, growth: { hp: 3, atk: 1.2, def: 1, spd: 0.2, luk: 0.4 },
    recruitRate: 0.14, exp: 5, floors: { min: 3, max: 4 }, themes: ["sandTemple"], trait: "shooter",
  }),
  species({
    id: "hasamizu", name: "ハサミズ", lineage: "water", base: { hp: 12, atk: 5, def: 6, spd: 3, luk: 2 }, growth: { hp: 2.6, atk: 1.1, def: 1.2, spd: 0.3, luk: 0.3 },
    recruitRate: 0.2, exp: 3, floors: { min: 1, max: 3 }, themes: ["sunkenRuins", "palmShore"],
  }),
  species({
    id: "fukureuo", name: "フクレウオ", lineage: "water", base: { hp: 13, atk: 6, def: 4, spd: 4, luk: 3 }, growth: { hp: 2.7, atk: 1.2, def: 0.8, spd: 0.4, luk: 0.4 },
    recruitRate: 0.14, exp: 5, floors: { min: 3, max: 4 }, themes: ["sunkenRuins", "frozenHollow"], trait: "shooter",
  }),
  species({
    id: "yunoko", name: "ユノコ", lineage: "water", base: { hp: 18, atk: 6, def: 4, spd: 3, luk: 4 }, growth: { hp: 3.3, atk: 1.2, def: 0.8, spd: 0.3, luk: 0.5 },
    recruitRate: 0.13, exp: 5, floors: { min: 3, max: 4 }, themes: ["emberRift"],
  }),
  species({
    id: "chouchinbo", name: "チョウチンボ", lineage: "spirit", base: { hp: 10, atk: 5, def: 3, spd: 6, luk: 5 }, growth: { hp: 2.3, atk: 1.1, def: 0.6, spd: 0.6, luk: 0.6 },
    recruitRate: 0.22, exp: 3, floors: { min: 1, max: 2 }, themes: ["rootHollow", "mossCave", "gemVault"], trait: "coward",
  }),
  species({
    id: "shironuno", name: "シロヌノ", lineage: "spirit", base: { hp: 13, atk: 7, def: 2, spd: 8, luk: 6 }, growth: { hp: 2.4, atk: 1.3, def: 0.5, spd: 0.8, luk: 0.7 },
    recruitRate: 0.12, exp: 5, floors: { min: 3, max: 4 }, themes: ["frozenHollow", "boneVale"],
  }),
  species({
    id: "furufumi", name: "フルフミ", lineage: "spirit", base: { hp: 14, atk: 8, def: 4, spd: 5, luk: 6 }, growth: { hp: 2.6, atk: 1.5, def: 0.8, spd: 0.5, luk: 0.7 },
    recruitRate: 0.1, exp: 7, floors: { min: 5, max: 5 }, themes: ["oldCastle", "starShrine", "gearKeep"], trait: "shooter",
  }),
  species({
    id: "tobigoma", name: "トビゴマ", lineage: "machine", base: { hp: 9, atk: 5, def: 4, spd: 9, luk: 1 }, growth: { hp: 2.1, atk: 1.1, def: 0.9, spd: 0.8, luk: 0.2 },
    recruitRate: 0.18, exp: 4, floors: { min: 2, max: 3 }, themes: ["sunkenRuins", "crystalMine", "gemVault"],
  }),
  species({
    id: "taruhou", name: "タルホウ", lineage: "machine", base: { hp: 15, atk: 8, def: 5, spd: 1, luk: 1 }, growth: { hp: 2.9, atk: 1.5, def: 1, spd: 0.1, luk: 0.2 },
    recruitRate: 0.12, exp: 6, floors: { min: 3, max: 4 }, themes: ["sandTemple", "emberRift"], trait: "shooter",
  }),
  species({
    id: "mutsuashi", name: "ムツアシ", lineage: "machine", base: { hp: 19, atk: 8, def: 8, spd: 5, luk: 1 }, growth: { hp: 3.2, atk: 1.4, def: 1.4, spd: 0.5, luk: 0.2 },
    recruitRate: 0.09, exp: 8, floors: { min: 4, max: 5 }, themes: ["emberRift", "oldCastle", "gearKeep"],
  }),
  species({
    id: "chibimaga", name: "チビマガ", lineage: "demon", base: { hp: 8, atk: 5, def: 2, spd: 6, luk: 4 }, growth: { hp: 2, atk: 1.1, def: 0.5, spd: 0.6, luk: 0.5 },
    recruitRate: 0.22, exp: 3, floors: { min: 1, max: 3 }, themes: ["gemVault", "rootHollow", "sunkenRuins"], trait: "pack",
  }),
  species({
    id: "medamaga", name: "メダマガ", lineage: "demon", base: { hp: 11, atk: 7, def: 3, spd: 6, luk: 5 }, growth: { hp: 2.3, atk: 1.3, def: 0.6, spd: 0.6, luk: 0.6 },
    recruitRate: 0.14, exp: 5, floors: { min: 2, max: 4 }, themes: ["mushroomGrotto", "crystalMine", "gemVault"], trait: "shooter",
  }),
  species({
    id: "tsunomaga", name: "ツノマガ", lineage: "demon", base: { hp: 20, atk: 9, def: 5, spd: 4, luk: 3 }, growth: { hp: 3.5, atk: 1.6, def: 1, spd: 0.4, luk: 0.4 },
    recruitRate: 0.1, exp: 7, floors: { min: 3, max: 4 }, themes: ["emberRift"],
  }),
  species({
    id: "yumekui", name: "ユメクイ", lineage: "demon", base: { hp: 15, atk: 6, def: 4, spd: 6, luk: 7 }, growth: { hp: 2.8, atk: 1.2, def: 0.8, spd: 0.6, luk: 0.8 },
    recruitRate: 0.12, exp: 6, floors: { min: 3, max: 4 }, themes: ["frozenHollow", "boneVale"], trait: "coward",
  }),
  species({
    id: "oomaga", name: "オオマガ", lineage: "demon", base: { hp: 24, atk: 10, def: 8, spd: 4, luk: 5 }, growth: { hp: 3.8, atk: 1.7, def: 1.4, spd: 0.4, luk: 0.6 },
    recruitRate: 0.06, exp: 10, floors: { min: 4, max: 5 }, themes: ["boneVale", "oldCastle", "starShrine"],
  }),
]);

/** 惑わす者たち 5 種（GD 83 章） @type {readonly Readonly<Species>[]} */
export const ENCHANTER_SPECIES = Object.freeze([
  species({
    id: "yomiuta", name: "ヨミウタ", lineage: "water", base: { hp: 14, atk: 6, def: 4, spd: 5, luk: 7 }, growth: { hp: 2.8, atk: 1.2, def: 0.8, spd: 0.5, luk: 0.8 },
    recruitRate: 0.11, exp: 6, floors: { min: 3, max: 4 }, themes: ["sunkenRuins", "frozenHollow"],
  }),
  species({
    id: "kurobara", name: "クロバラ", lineage: "plant", base: { hp: 17, atk: 7, def: 5, spd: 3, luk: 5 }, growth: { hp: 3.1, atk: 1.4, def: 1, spd: 0.3, luk: 0.6 },
    recruitRate: 0.1, exp: 7, floors: { min: 4, max: 5 }, themes: ["boneVale", "oldCastle", "gearKeep"],
  }),
  species({
    id: "yoiageha", name: "ヨイアゲハ", lineage: "insect", base: { hp: 11, atk: 5, def: 3, spd: 9, luk: 6 }, growth: { hp: 2.4, atk: 1.1, def: 0.6, spd: 0.9, luk: 0.7 },
    recruitRate: 0.14, exp: 4, floors: { min: 2, max: 3 }, themes: ["mushroomGrotto", "palmShore"], trait: "coward",
  }),
  species({
    id: "gekkouko", name: "ゲッコウコ", lineage: "beast", base: { hp: 13, atk: 7, def: 3, spd: 8, luk: 7 }, growth: { hp: 2.6, atk: 1.4, def: 0.6, spd: 0.8, luk: 0.8 },
    recruitRate: 0.1, exp: 6, floors: { min: 3, max: 4 }, themes: ["frozenHollow", "boneVale"], trait: "shooter",
  }),
  species({
    id: "madowashi", name: "マドワシ", lineage: "demon", base: { hp: 18, atk: 8, def: 5, spd: 6, luk: 7 }, growth: { hp: 3.1, atk: 1.5, def: 1, spd: 0.6, luk: 0.8 },
    recruitRate: 0.08, exp: 8, floors: { min: 4, max: 5 }, themes: ["emberRift", "oldCastle", "starShrine", "gearKeep"],
  }),
]);

/** 特性を持つ 4 種（GD 86 章） @type {readonly Readonly<Species>[]} */
export const TALENTED_SPECIES = Object.freeze([
  species({
    id: "akenotori", name: "アケノトリ", lineage: "bird", base: { hp: 14, atk: 8, def: 4, spd: 7, luk: 7 }, growth: { hp: 2.7, atk: 1.4, def: 0.7, spd: 0.7, luk: 0.8 },
    recruitRate: 0.07, exp: 9, floors: { min: 3, max: 4 }, themes: ["emberRift", "boneVale"], talent: "rebirth",
  }),
  species({
    id: "ginkagami", name: "ギンカガミ", lineage: "machine", base: { hp: 16, atk: 6, def: 7, spd: 4, luk: 4 }, growth: { hp: 3, atk: 1.2, def: 1.3, spd: 0.4, luk: 0.5 },
    recruitRate: 0.09, exp: 7, floors: { min: 3, max: 4 }, themes: ["crystalMine", "sandTemple"], trait: "shooter", talent: "mirror",
  }),
  species({
    id: "houryuu", name: "ホウリュウ", lineage: "stone", base: { hp: 20, atk: 9, def: 7, spd: 4, luk: 4 }, growth: { hp: 3.5, atk: 1.6, def: 1.3, spd: 0.4, luk: 0.5 },
    recruitRate: 0.05, exp: 10, floors: { min: 4, max: 5 }, themes: ["emberRift", "oldCastle", "starShrine", "gearKeep"], trait: "sleeper", talent: "wrath",
  }),
  species({
    id: "yorukou", name: "ヨルコウ", lineage: "demon", base: { hp: 16, atk: 9, def: 4, spd: 8, luk: 6 }, growth: { hp: 2.8, atk: 1.5, def: 0.8, spd: 0.8, luk: 0.7 },
    recruitRate: 0.06, exp: 9, floors: { min: 4, max: 5 }, themes: ["boneVale", "oldCastle", "starShrine"], talent: "leech",
  }),
]);
