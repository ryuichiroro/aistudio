// 仲間になった大ボスの種族と習得候補（GD 182 章）。ボス戦のデータ（boss-species.js・bosses.js）とは別で、HP の倍率などのボス補正は入れない。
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

/** @param {string} form @param {string} name @param {string} lineage @param {number[]} b @param {number[]} g @returns {Readonly<Species>} */
const ally = (form, name, lineage, b, g) => Object.freeze({
  id: bossAllyId(form), name, lineage, recruitRate: 0, exp: 60, floors: Object.freeze({ min: 5, max: 5 }),
  base: Object.freeze({ hp: b[0], atk: b[1], def: b[2], spd: b[3], luk: b[4] }), growth: Object.freeze({ hp: g[0], atk: g[1], def: g[2], spd: g[3], luk: g[4] }),
});

/**
 * 基礎値（Lv1）と成長率は HP・攻撃・防御・速さ・運の順。最初の形態は、ぬし専用モンスター 5 種の平均の約 1.1 倍。形態が進むごとに約 0.05 ずつ上げ、どの能力も前の形態より下げない。
 * @type {readonly Readonly<Species>[]}
 */
export const BOSS_ALLY_SPECIES = Object.freeze([
  ally("ooguro", "鋼殻王グロガネス", "insect", [48, 15, 13, 5, 3], [5.9, 2.5, 1.9, 0.5, 0.4]),
  ally("ooguro2", "緋翅王グロガネス", "insect", [49, 16, 13, 6, 3], [6, 2.6, 1.9, 0.6, 0.4]),
  ally("nagihara", "嵐翼王ヴィンナギ", "bird", [40, 16, 9, 7, 4], [4.8, 2.8, 1.3, 0.7, 0.5]),
  ally("nagihara2", "綿雲王ヴィンナギ", "bird", [45, 17, 9, 7, 4], [5.3, 3, 1.3, 0.7, 0.5]),
  ally("mayunonushi", "繭冠王マユラギア", "insect", [52, 12, 14, 4, 4], [6.5, 2.1, 1.9, 0.4, 0.5]),
  ally("mayunonushi2", "羽化マユラギア", "insect", [52, 13, 14, 5, 4], [6.5, 2.3, 1.9, 0.5, 0.5]),
  ally("mayuqueen", "女王マユラギア", "insect", [54, 15, 14, 5, 4], [6.7, 2.8, 1.9, 0.5, 0.5]),
  ally("sumikui", "煤夜王ノクスミ", "spirit", [40, 16, 8, 6, 5], [4.8, 2.9, 1.2, 0.6, 0.6]),
  ally("sumikui2", "喰夜王ノクスミ", "spirit", [43, 17, 9, 6, 5], [5.1, 3.1, 1.3, 0.6, 0.6]),
  ally("mergoa", "渦潮王メルゴア", "water", [52, 15, 10, 5, 4], [6.5, 2.6, 1.4, 0.5, 0.5]),
  ally("mergoa2", "深淵王メルゴア", "water", [53, 16, 10, 6, 4], [6.6, 2.8, 1.4, 0.6, 0.5]),
]);

/** 習得候補（覚えられる Lv）。ボス戦の仕掛け（突進・突風など）は持たず、近い既存のスキルを高い Lv で覚える @type {Record<string, { learn: readonly { id: string, level: number }[] }>} */
export const BOSS_ALLY_LEARNSETS = {
  [bossAllyId("ooguro")]: { learn: [{ id: "shell", level: 1 }, { id: "rockbreak", level: 3 }, { id: "tailwhip", level: 6 }, { id: "wildcharge", level: 9 }] },
  [bossAllyId("ooguro2")]: { learn: [{ id: "sparks", level: 1 }, { id: "rockbreak", level: 3 }, { id: "steam", level: 6 }, { id: "wildcharge", level: 8 }] },
  [bossAllyId("nagihara")]: { learn: [{ id: "whirl", level: 1 }, { id: "windblade", level: 3 }, { id: "gustwing", level: 6 }, { id: "divebomb", level: 9 }] },
  [bossAllyId("nagihara2")]: { learn: [{ id: "tailwhip", level: 1 }, { id: "gustwing", level: 3 }, { id: "rally", level: 5 }, { id: "windblade", level: 8 }] },
  [bossAllyId("mayunonushi")]: { learn: [{ id: "shell", level: 1 }, { id: "vines", level: 3 }, { id: "stonewall", level: 6 }, { id: "sporeburst", level: 9 }] },
  [bossAllyId("mayunonushi2")]: { learn: [{ id: "glintshot", level: 1 }, { id: "whirl", level: 3 }, { id: "rockbreak", level: 5 }, { id: "nightdance", level: 8 }] },
  [bossAllyId("mayuqueen")]: { learn: [{ id: "perfume", level: 1 }, { id: "whirl", level: 3 }, { id: "drowse", level: 5 }, { id: "braveflute", level: 8 }] },
  [bossAllyId("sumikui")]: { learn: [{ id: "venom", level: 1 }, { id: "soulbite", level: 3 }, { id: "perfume", level: 6 }, { id: "shadowhand", level: 9 }] },
  [bossAllyId("sumikui2")]: { learn: [{ id: "darkflame", level: 1 }, { id: "rockbreak", level: 3 }, { id: "soulbite", level: 5 }, { id: "grudgefire", level: 8 }] },
  [bossAllyId("mergoa")]: { learn: [{ id: "bubblestream", level: 1 }, { id: "tailwhip", level: 3 }, { id: "torrent", level: 6 }, { id: "lullsong", level: 9 }] },
  [bossAllyId("mergoa2")]: { learn: [{ id: "chillwave", level: 1 }, { id: "rockbreak", level: 3 }, { id: "icicle", level: 5 }, { id: "lullsong", level: 8 }] },
};
