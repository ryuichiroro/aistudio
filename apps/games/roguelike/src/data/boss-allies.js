// 仲間になった大ボスの種族・固有スキル・習得候補（GD 182・183 章）。固有特性の数値は data/talents.js。ボス戦のデータ（boss-species.js・bosses.js）とは別で、HP の倍率などのボス補正は入れない。
// 出現・図鑑の一覧 SPECIES には入れず、speciesById と LEARNSETS からだけ引ける。一覧表は docs/BOSS-ALLIES.md（数値を変えたら表も直す）。

/** @typedef {import("./monsters.js").Species} Species */

/**
 * 大ボスの形態の種族 id → 仲間になったときの種族 id。
 * @param {string} form data/bosses.js の species（例: "ooguro2"）
 * @returns {string}
 */
export function bossAllyId(form) {
  return `${form}Ally`;
}

/** @param {string} form @param {string} name @param {string} lineage @param {number[]} b @param {number[]} g @param {import("./talents.js").TalentId} talent @returns {Readonly<Species>} */
const ally = (form, name, lineage, b, g, talent) => Object.freeze({
  id: bossAllyId(form), name, lineage, talent, recruitRate: 0, exp: 60, floors: Object.freeze({ min: 5, max: 5 }),
  base: Object.freeze({ hp: b[0], atk: b[1], def: b[2], spd: b[3], luk: b[4] }), growth: Object.freeze({ hp: g[0], atk: g[1], def: g[2], spd: g[3], luk: g[4] }),
});

/**
 * 基礎値（Lv1）と成長率は HP・攻撃・防御・速さ・運の順。最初の形態は、ぬし専用モンスター 5 種の平均の約 1.05 倍（固有特性と固有スキルの分だけ控えめ）。形態が進むごとに約 0.05 ずつ上げ、どの能力も前の形態より下げない。
 * @type {readonly Readonly<Species>[]}
 */
export const BOSS_ALLY_SPECIES = Object.freeze([
  ally("ooguro", "鋼殻王グロガネス", "insect", [44, 15, 12, 5, 3], [5.4, 2.4, 1.8, 0.5, 0.4], "carapace1"),
  ally("ooguro2", "緋翅王グロガネス", "insect", [45, 16, 12, 6, 3], [5.4, 2.5, 1.8, 0.6, 0.4], "carapace2"),
  ally("nagihara", "嵐翼王ヴィンナギ", "bird", [35, 16, 8, 7, 4], [4.2, 2.6, 1.2, 0.7, 0.5], "windread1"),
  ally("nagihara2", "雷翼王ヴィンナギ", "bird", [40, 17, 8, 7, 4], [4.8, 2.8, 1.2, 0.7, 0.5], "windread2"),
  ally("mayunonushi", "繭冠王マユラギア", "insect", [46, 12, 13, 4, 4], [5.7, 2.1, 1.8, 0.4, 0.5], "cocoon1"),
  ally("mayunonushi2", "羽化マユラギア", "insect", [46, 13, 13, 5, 4], [5.7, 2.3, 1.8, 0.5, 0.5], "cocoon2"),
  ally("mayuqueen", "女王マユラギア", "insect", [49, 14, 14, 5, 4], [6.1, 2.5, 1.9, 0.5, 0.5], "cocoon3"),
  ally("sumikui", "煤夜王ノクスミ", "spirit", [36, 16, 7, 6, 5], [4.2, 2.8, 1.1, 0.6, 0.6], "feast1"),
  ally("sumikui2", "喰夜王ノクスミ", "spirit", [39, 17, 8, 6, 5], [4.6, 3, 1.2, 0.6, 0.6], "feast2"),
  ally("mergoa", "渦潮王メルゴア", "water", [50, 14, 9, 5, 4], [6.1, 2.4, 1.3, 0.5, 0.5], "pressure1"),
  ally("mergoa2", "深淵王メルゴア", "water", [50, 15, 9, 6, 4], [6.2, 2.6, 1.3, 0.6, 0.5], "pressure2"),
]);

/** 固有スキル（形態ごとに 1 つ。最初から持ち、合成では受け継げない） @type {import("./skills.js").Skill[]} */
export const BOSS_ALLY_SKILLS = [
  { id: "bossCharge", name: "鋼殻突進", kind: "ranged", power: 1.8, range: 3, leap: true, push: 1, cooldown: 5, desc: "まっすぐ 3 マス先までの敵のそばへ駆け込み、突き飛ばす（攻撃 ×1.8）。グロガネス専用" },
  { id: "bossTriple", name: "緋翅三連", kind: "strike", power: 0.8, hits: 3, ail: "burn", cooldown: 4, desc: "隣の敵を燃える翅で 3 回切りつける（1 回ごとに攻撃 ×0.8）。当たると炎上 +1。グロガネス専用" },
  { id: "bossGale", name: "嵐の通り道", kind: "ranged", power: 1.5, range: 5, pierce: true, cooldown: 5, desc: "まっすぐ 5 マス先まで、並んだ敵すべてを嵐で貫く（攻撃 ×1.5）。ヴィンナギ専用" },
  { id: "bossFluff", name: "雷翼旋風", kind: "area", power: 1.2, range: 2, push: 2, cooldown: 5, desc: "2 マス以内の敵すべてを雷をまとった風ではじき、2 マスまで吹き飛ばす（攻撃 ×1.2）。中ボス・ボスは動かない。ヴィンナギ専用" },
  { id: "bossCocoon", name: "千年の繭", kind: "buff", buff: { atk: 1, def: 1.8 }, range: 3, turns: 5, cooldown: 9, desc: "自分と 3 マス以内の味方の防御を 5 ターン 1.8 倍。マユラギア専用" },
  { id: "bossScales", name: "夢見の鱗粉", kind: "area", power: 1.2, range: 2, ail: "haze", turns: 3, cooldown: 5, desc: "2 マス以内の敵すべてに鱗粉を浴びせ（攻撃 ×1.2）、3 ターンかすみにする（通常の攻撃が当たりにくい）。マユラギア専用" },
  { id: "bossDecree", name: "女王の勅命", kind: "buff", buff: { atk: 1.5, def: 1.3 }, range: 3, turns: 5, cooldown: 9, desc: "自分と 3 マス以内の味方の攻撃を 5 ターン 1.5 倍、防御を 1.3 倍。マユラギア専用" },
  { id: "bossSoot", name: "煤の息", kind: "area", power: 1.0, range: 2, ail: "poison", turns: 5, cooldown: 5, desc: "2 マス以内の敵すべてに煤を吹きつけ（攻撃 ×1.0）、5 ターン毒にする。ノクスミ専用" },
  { id: "bossDevour", name: "夜喰らい", kind: "strike", power: 2.0, drain: 0.6, cooldown: 4, desc: "隣の敵を丸ごとかじり、与えたダメージの 6 割だけ回復（攻撃 ×2.0）。ノクスミ専用" },
  { id: "bossWave", name: "王の大波", kind: "ranged", power: 1.3, range: 4, pierce: true, push: 2, cooldown: 5, desc: "まっすぐ 4 マス先まで、並んだ敵すべてを波で打ち、2 マスまで押し流す（攻撃 ×1.3）。中ボス・ボスは動かない。メルゴア専用" },
  { id: "bossLure", name: "深淵の灯", kind: "ranged", power: 1.5, range: 4, pull: 3, ail: "bind", turns: 2, cooldown: 6, desc: "まっすぐ 4 マス先までの敵を灯りで誘って打ち（攻撃 ×1.5）、そばへ引き寄せて 2 ターン足を止める。中ボス・ボスは引き寄せられない。メルゴア専用" },
];

/** 固有スキルの id → 属性 */
export const BOSS_ALLY_ELEMENTS = /** @type {const} */ ({
  bossCharge: "earth", bossTriple: "fire", bossGale: "wind", bossFluff: "wind", bossCocoon: "leaf", bossScales: "spore", bossDecree: "light", bossSoot: "dark", bossDevour: "dark", bossWave: "water", bossLure: "water",
});

/** 習得候補（覚えられる Lv）。fixed は最初から持つ固有スキル @type {Record<string, { learn: readonly { id: string, level: number }[], fixed: readonly string[] }>} */
export const BOSS_ALLY_LEARNSETS = {
  [bossAllyId("ooguro")]: { learn: [{ id: "shell", level: 2 }, { id: "rockbreak", level: 5 }, { id: "tailwhip", level: 8 }], fixed: ["bossCharge"] },
  [bossAllyId("ooguro2")]: { learn: [{ id: "sparks", level: 2 }, { id: "steam", level: 5 }, { id: "wildcharge", level: 8 }], fixed: ["bossTriple"] },
  [bossAllyId("nagihara")]: { learn: [{ id: "windblade", level: 2 }, { id: "whirl", level: 5 }, { id: "divebomb", level: 8 }], fixed: ["bossGale"] },
  [bossAllyId("nagihara2")]: { learn: [{ id: "gustwing", level: 2 }, { id: "rally", level: 5 }, { id: "tailwhip", level: 8 }], fixed: ["bossFluff"] },
  [bossAllyId("mayunonushi")]: { learn: [{ id: "shell", level: 2 }, { id: "vines", level: 5 }, { id: "sporeburst", level: 8 }], fixed: ["bossCocoon"] },
  [bossAllyId("mayunonushi2")]: { learn: [{ id: "glintshot", level: 2 }, { id: "whirl", level: 5 }, { id: "nightdance", level: 8 }], fixed: ["bossScales"] },
  [bossAllyId("mayuqueen")]: { learn: [{ id: "perfume", level: 2 }, { id: "whirl", level: 5 }, { id: "drowse", level: 8 }], fixed: ["bossDecree"] },
  [bossAllyId("sumikui")]: { learn: [{ id: "venom", level: 2 }, { id: "soulbite", level: 5 }, { id: "shadowhand", level: 8 }], fixed: ["bossSoot"] },
  [bossAllyId("sumikui2")]: { learn: [{ id: "darkflame", level: 2 }, { id: "soulbite", level: 5 }, { id: "grudgefire", level: 8 }], fixed: ["bossDevour"] },
  [bossAllyId("mergoa")]: { learn: [{ id: "bubblestream", level: 2 }, { id: "torrent", level: 5 }, { id: "lullsong", level: 8 }], fixed: ["bossWave"] },
  [bossAllyId("mergoa2")]: { learn: [{ id: "icicle", level: 2 }, { id: "chillwave", level: 5 }, { id: "lullsong", level: 8 }], fixed: ["bossLure"] },
};
