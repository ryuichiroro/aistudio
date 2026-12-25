// 雑魚の種族の追加（5 回目。GD 146 章）: 出る種類の少なかった景色に住む 8 種。種族・ぬし専用の特技・習得候補・属性をまとめて持つ。絵は sprites/newcomers.js、図鑑の文は dex.js。

/** @typedef {import("./monsters.js").Species} Species */

/** @param {Species} s @returns {Readonly<Species>} */
const species = (s) => Object.freeze({ ...s, base: Object.freeze({ ...s.base }), growth: Object.freeze({ ...s.growth }), floors: Object.freeze({ ...s.floors }), themes: Object.freeze([...(s.themes ?? [])]) });

/** @type {readonly Readonly<Species>[]} */
export const NEWCOMER_SPECIES = Object.freeze([
  species({
    id: "kokedaruma", name: "コケダルマ", lineage: "stone", base: { hp: 14, atk: 4, def: 5, spd: 2, luk: 2 }, growth: { hp: 3, atk: 1, def: 1.2, spd: 0.2, luk: 0.3 },
    recruitRate: 0.24, exp: 3, floors: { min: 1, max: 2 }, themes: ["mossCave", "rootHollow", "sunkenRuins", "gemVault"], trait: "sleeper",
  }),
  species({
    id: "utakata", name: "ウタカタ", lineage: "spirit", base: { hp: 9, atk: 4, def: 2, spd: 6, luk: 5 }, growth: { hp: 2.2, atk: 1, def: 0.6, spd: 0.6, luk: 0.6 },
    recruitRate: 0.22, exp: 3, floors: { min: 1, max: 3 }, themes: ["sunkenRuins", "mossCave", "palmShore"], trait: "shooter",
  }),
  species({
    id: "tochirisu", name: "トチリス", lineage: "beast", base: { hp: 9, atk: 5, def: 2, spd: 8, luk: 6 }, growth: { hp: 2.3, atk: 1.1, def: 0.5, spd: 0.8, luk: 0.7 },
    recruitRate: 0.25, exp: 3, floors: { min: 1, max: 2 }, themes: ["rootHollow", "mossCave", "gemVault"], trait: "coward",
  }),
  species({
    id: "kiraragumo", name: "キララグモ", lineage: "insect", base: { hp: 12, atk: 6, def: 5, spd: 5, luk: 4 }, growth: { hp: 2.6, atk: 1.2, def: 1, spd: 0.5, luk: 0.5 },
    recruitRate: 0.16, exp: 5, floors: { min: 2, max: 4 }, themes: ["crystalMine", "mushroomGrotto", "gemVault"],
  }),
  species({
    id: "horimaga", name: "ホリマガ", lineage: "demon", base: { hp: 13, atk: 7, def: 4, spd: 5, luk: 4 }, growth: { hp: 2.8, atk: 1.3, def: 0.8, spd: 0.5, luk: 0.5 },
    recruitRate: 0.14, exp: 5, floors: { min: 2, max: 4 }, themes: ["crystalMine", "emberRift"],
  }),
  species({
    id: "kasanedake", name: "カサネダケ", lineage: "plant", base: { hp: 9, atk: 4, def: 3, spd: 3, luk: 3 }, growth: { hp: 2.3, atk: 1, def: 0.8, spd: 0.3, luk: 0.4 },
    recruitRate: 0.22, exp: 3, floors: { min: 2, max: 3 }, themes: ["mushroomGrotto", "rootHollow"], trait: "pack",
  }),
  species({
    id: "haigarasu", name: "ハイガラス", lineage: "bird", base: { hp: 13, atk: 7, def: 3, spd: 8, luk: 5 }, growth: { hp: 2.6, atk: 1.3, def: 0.7, spd: 0.8, luk: 0.6 },
    recruitRate: 0.13, exp: 5, floors: { min: 3, max: 4 }, themes: ["emberRift", "sandTemple"],
  }),
  species({
    id: "tokimori", name: "トキモリ", lineage: "machine", base: { hp: 15, atk: 6, def: 6, spd: 4, luk: 4 }, growth: { hp: 2.9, atk: 1.2, def: 1.1, spd: 0.4, luk: 0.5 },
    recruitRate: 0.12, exp: 6, floors: { min: 3, max: 4 }, themes: ["sandTemple", "crystalMine"],
  }),
]);

/** ぬし専用の特技（GD 32 章） @type {import("./skills.js").Skill[]} */
export const NEWCOMER_SKILLS = [
  { id: "nKokedaruma", name: "七転び八起き", kind: "area", power: 1.3, cooldown: 4, desc: "周りの敵すべてに体を揺らしてぶつかる（攻撃 ×1.3）。ぬし専用" },
  { id: "nUtakata", name: "千の泡沫", kind: "ranged", power: 1.6, range: 4, cooldown: 3, desc: "まっすぐ 4 マス先までの敵へ数えきれない泡をぶつける（攻撃 ×1.6）。ぬし専用" },
  { id: "nTochirisu", name: "冬じたくの大袋", kind: "ranged", power: 1.6, range: 4, cooldown: 3, desc: "まっすぐ 4 マス先までの敵へためこんだ木の実を投げつける（攻撃 ×1.6）。ぬし専用" },
  { id: "nKiraragumo", name: "水晶の千本糸", kind: "status", ail: "bind", range: 3, turns: 4, cooldown: 7, desc: "3 マス以内の敵 1 体を光る糸で 4 ターン足止めする。ぬし専用" },
  { id: "nHorimaga", name: "大鉱脈掘り", kind: "strike", power: 2.2, cooldown: 4, desc: "隣の敵へつるはしを思いきり振り下ろす（攻撃 ×2.2）。ぬし専用" },
  { id: "nKasanedake", name: "百段がさね", kind: "buff", buff: { atk: 1.3, def: 1.5 }, range: 3, turns: 5, cooldown: 8, desc: "自分と 3 マス以内の味方の攻撃を 5 ターン 1.3 倍、防御を 1.5 倍。ぬし専用" },
  { id: "nHaigarasu", name: "降りそそぐ熱灰", kind: "area", power: 1.5, ail: "burn", cooldown: 4, desc: "周りの敵すべてに焼けた灰を浴びせる（攻撃 ×1.5）。当たると炎上 +1。ぬし専用" },
  { id: "nTokimori", name: "止まった砂時計", kind: "status", ail: "bind", range: 4, turns: 3, cooldown: 7, desc: "4 マス以内の敵 1 体の時をせき止め、3 ターン足止めする。ぬし専用" },
];

/** 種族ごとの習得候補（覚えられる Lv。ほかに skills3.js の TRICK_LEARNERS から 1 つずつ） @type {Record<string, { learn: readonly { id: string, level: number }[] }>} */
export const NEWCOMER_LEARNSETS = {
  kokedaruma: { learn: [{ id: "shell", level: 2 }, { id: "rockbreak", level: 5 }, { id: "drowse", level: 7 }] },
  utakata: { learn: [{ id: "dewshot", level: 1 }, { id: "drowse", level: 5 }, { id: "clearwater", level: 7 }] },
  tochirisu: { learn: [{ id: "needle", level: 1 }, { id: "thornshot", level: 4 }, { id: "rally", level: 7 }] },
  kiraragumo: { learn: [{ id: "vines", level: 2 }, { id: "glintshot", level: 4 }, { id: "venom", level: 7 }] },
  horimaga: { learn: [{ id: "rockbreak", level: 1 }, { id: "darkflame", level: 5 }, { id: "frayweave", level: 8 }] },
  kasanedake: { learn: [{ id: "venom", level: 3 }, { id: "soothe", level: 5 }, { id: "stonewall", level: 7 }] },
  haigarasu: { learn: [{ id: "sparks", level: 1 }, { id: "darkflame", level: 4 }, { id: "firering", level: 8 }] },
  tokimori: { learn: [{ id: "repair", level: 1 }, { id: "zap", level: 4 }, { id: "heatray", level: 7 }] },
};

/** スキルの id → 属性 @type {Readonly<Record<string, import("./skill-fx.js").Element>>} */
export const NEWCOMER_ELEMENTS = Object.freeze({
  nKokedaruma: "earth", nUtakata: "water", nTochirisu: "earth", nKiraragumo: "light", nHorimaga: "earth", nKasanedake: "spore", nHaigarasu: "fire", nTokimori: "earth",
});

/** 種族 id → ぬしの特技 @type {Readonly<Record<string, string>>} */
export const NEWCOMER_NUSHI_SKILLS = Object.freeze({
  kokedaruma: "nKokedaruma", utakata: "nUtakata", tochirisu: "nTochirisu", kiraragumo: "nKiraragumo",
  horimaga: "nHorimaga", kasanedake: "nKasanedake", haigarasu: "nHaigarasu", tokimori: "nTokimori",
});
