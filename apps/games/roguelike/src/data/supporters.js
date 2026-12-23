// サポート向けの種族（GD 157 章）: 補助のスキル（回復・治す・能力アップ・守りの壁・敵を弱らせる）だけを覚える。通常の攻撃はする。
// 種族・補助スキル・ぬしの特技・習得候補・属性をまとめて持つ。絵は sprites/supporters.js、図鑑の文は dex.js。

/** @typedef {import("./monsters.js").Species} Species */

/** @param {Species} s @returns {Readonly<Species>} */
const species = (s) => Object.freeze({ ...s, base: Object.freeze({ ...s.base }), growth: Object.freeze({ ...s.growth }), floors: Object.freeze({ ...s.floors }), themes: Object.freeze([...(s.themes ?? [])]) });

/** @type {readonly Readonly<Species>[]} */
export const SUPPORT_SPECIES = Object.freeze([
  species({
    id: "hotarubina", name: "ホタルビナ", lineage: "bird", base: { hp: 11, atk: 3, def: 3, spd: 6, luk: 5 }, growth: { hp: 2.6, atk: 0.8, def: 0.7, spd: 0.6, luk: 0.6 },
    recruitRate: 0.24, exp: 3, floors: { min: 1, max: 3 }, themes: ["mossCave", "rootHollow", "sunkenRuins", "palmShore"],
  }),
  species({
    id: "tsuyuhami", name: "ツユハミ", lineage: "insect", base: { hp: 10, atk: 3, def: 4, spd: 5, luk: 4 }, growth: { hp: 2.5, atk: 0.8, def: 0.8, spd: 0.5, luk: 0.5 },
    recruitRate: 0.24, exp: 3, floors: { min: 1, max: 3 }, themes: ["mossCave", "sunkenRuins", "mushroomGrotto"],
  }),
  species({
    id: "komoridake", name: "コモリダケ", lineage: "plant", base: { hp: 14, atk: 4, def: 5, spd: 3, luk: 3 }, growth: { hp: 3, atk: 0.8, def: 1, spd: 0.3, luk: 0.4 },
    recruitRate: 0.2, exp: 4, floors: { min: 2, max: 4 }, themes: ["mushroomGrotto", "crystalMine", "frozenHollow"],
  }),
  species({
    id: "suzunari", name: "スズナリ", lineage: "machine", base: { hp: 12, atk: 4, def: 5, spd: 5, luk: 4 }, growth: { hp: 2.7, atk: 0.9, def: 0.9, spd: 0.5, luk: 0.5 },
    recruitRate: 0.18, exp: 4, floors: { min: 2, max: 4 }, themes: ["crystalMine", "sandTemple"],
  }),
  species({
    id: "kasumimori", name: "カスミモリ", lineage: "spirit", base: { hp: 12, atk: 5, def: 4, spd: 6, luk: 6 }, growth: { hp: 2.8, atk: 1, def: 0.8, spd: 0.6, luk: 0.7 },
    recruitRate: 0.15, exp: 5, floors: { min: 3, max: 4 }, themes: ["boneVale", "emberRift", "frozenHollow"],
  }),
]);

/** 補助スキルと、ぬしの特技 @type {import("./skills.js").Skill[]} */
export const SUPPORT_SKILLS = [
  { id: "clearwater", name: "清め水", kind: "cure", power: 0.1, range: 2, cooldown: 6, desc: "自分か 2 マス以内の味方の状態異常を治し、HP を最大の 10% 回復" },
  { id: "sunsong", name: "ひだまりの歌", kind: "heal", power: 0.5, range: 3, cooldown: 8, desc: "自分か 3 マス以内の味方の HP を最大の 50% 回復" },
  { id: "stonewall", name: "石垣の祈り", kind: "buff", buff: { atk: 1, def: 1.6 }, range: 2, turns: 4, cooldown: 9, desc: "自分と 2 マス以内の味方の防御を 4 ターン 1.6 倍（守りの壁）" },
  { id: "braveflute", name: "勇み笛", kind: "buff", buff: { atk: 1.3, def: 1.1 }, range: 3, turns: 5, cooldown: 9, desc: "自分と 3 マス以内の味方の攻撃を 5 ターン 1.3 倍、防御を 1.1 倍" },
  { id: "wiltsong", name: "なえ歌", kind: "hex", weaken: { atk: 0.75, def: 1 }, range: 3, turns: 4, cooldown: 7, desc: "3 マス以内の敵 1 体の攻撃を 4 ターン 0.75 倍に下げる" },
  { id: "frayweave", name: "ほころび糸", kind: "hex", weaken: { atk: 1, def: 0.7 }, range: 3, turns: 4, cooldown: 7, desc: "3 マス以内の敵 1 体の防御を 4 ターン 0.7 倍に下げる" },
  { id: "nHotarubina", name: "千のほたる火", kind: "heal", power: 0.7, range: 3, cooldown: 7, desc: "自分か 3 マス以内の味方の HP を最大の 70% 回復。ぬし専用" },
  { id: "nTsuyuhami", name: "朝露のしずく", kind: "cure", power: 0.4, range: 3, cooldown: 6, desc: "自分か 3 マス以内の味方の状態異常を治し、HP を最大の 40% 回復。ぬし専用" },
  { id: "nKomoridake", name: "大傘の守り", kind: "buff", buff: { atk: 1, def: 2 }, range: 3, turns: 5, cooldown: 8, desc: "自分と 3 マス以内の味方の防御を 5 ターン 2 倍。ぬし専用" },
  { id: "nSuzunari", name: "鳴りやまぬ鈴", kind: "buff", buff: { atk: 1.5, def: 1.2 }, range: 3, turns: 5, cooldown: 8, desc: "自分と 3 マス以内の味方の攻撃を 5 ターン 1.5 倍、防御を 1.2 倍。ぬし専用" },
  { id: "nKasumimori", name: "深いかすみ", kind: "hex", weaken: { atk: 0.6, def: 0.8 }, range: 4, turns: 5, cooldown: 7, desc: "4 マス以内の敵 1 体の攻撃を 5 ターン 0.6 倍、防御を 0.8 倍に下げる。ぬし専用" },
];

/** 種族ごとの習得候補（補助のスキルだけ。TRICK_LEARNERS には入れない） @type {Record<string, { learn: readonly { id: string, level: number }[] }>} */
export const SUPPORT_LEARNSETS = {
  hotarubina: { learn: [{ id: "soothe", level: 1 }, { id: "clearwater", level: 4 }, { id: "silverward", level: 6 }, { id: "sunsong", level: 8 }] },
  tsuyuhami: { learn: [{ id: "clearwater", level: 1 }, { id: "soothe", level: 3 }, { id: "wiltsong", level: 5 }, { id: "braveflute", level: 8 }] },
  komoridake: { learn: [{ id: "stonewall", level: 2 }, { id: "soothe", level: 3 }, { id: "clearwater", level: 6 }, { id: "wiltsong", level: 9 }] },
  suzunari: { learn: [{ id: "braveflute", level: 2 }, { id: "frayweave", level: 4 }, { id: "wiltsong", level: 6 }, { id: "repair", level: 8 }] },
  kasumimori: { learn: [{ id: "wiltsong", level: 3 }, { id: "frayweave", level: 4 }, { id: "clearwater", level: 6 }, { id: "nightdance", level: 9 }] },
  mochiusa: { learn: [{ id: "soothe", level: 2 }, { id: "rally", level: 5 }, { id: "silverward", level: 7 }] },
  purinhiyo: { learn: [{ id: "rally", level: 2 }, { id: "braveflute", level: 5 }, { id: "sunsong", level: 7 }] },
  ichigomushi: { learn: [{ id: "clearwater", level: 2 }, { id: "soothe", level: 4 }, { id: "frayweave", level: 6 }] },
  hanakanmuri: { learn: [{ id: "rally", level: 2 }, { id: "wiltsong", level: 5 }, { id: "nightdance", level: 7 }] },
  hoshikuzu: { learn: [{ id: "soothe", level: 2 }, { id: "silverward", level: 5 }, { id: "sunsong", level: 7 }] },
  omochabako: { learn: [{ id: "rally", level: 2 }, { id: "repair", level: 5 }, { id: "stonewall", level: 7 }] },
  yakusokumaga: { learn: [{ id: "silverward", level: 2 }, { id: "frayweave", level: 5 }, { id: "stonewall", level: 7 }] },
  usonakimaga: { learn: [{ id: "wiltsong", level: 2 }, { id: "braveflute", level: 5 }, { id: "frayweave", level: 7 }] },
  fuusenkarakuri: { learn: [{ id: "repair", level: 2 }, { id: "braveflute", level: 5 }, { id: "silverward", level: 7 }] },
  sunadokeiwa: { learn: [{ id: "soothe", level: 2 }, { id: "stonewall", level: 5 }, { id: "sunsong", level: 7 }] },
  bonsaimori: { learn: [{ id: "soothe", level: 2 }, { id: "clearwater", level: 5 }, { id: "stonewall", level: 7 }] },
};

/** スキルの id → 属性 @type {Readonly<Record<string, import("./skill-fx.js").Element>>} */
export const SUPPORT_ELEMENTS = Object.freeze({
  clearwater: "water", sunsong: "light", stonewall: "earth", braveflute: "sound", wiltsong: "sound", frayweave: "dark",
  nHotarubina: "light", nTsuyuhami: "water", nKomoridake: "spore", nSuzunari: "sound", nKasumimori: "dark",
});

/** 種族 id → ぬしの特技 @type {Readonly<Record<string, string>>} */
export const SUPPORT_NUSHI_SKILLS = Object.freeze({
  hotarubina: "nHotarubina", tsuyuhami: "nTsuyuhami", komoridake: "nKomoridake", suzunari: "nSuzunari", kasumimori: "nKasumimori",
});
