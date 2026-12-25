// 雑魚の種族の追加（9 回目。P59。GD 175 章）: 今までにない形の 10 種。種族・ぬし専用の特技・習得候補・属性・図鑑の文をまとめて持つ。絵は sprites/newcomers6.js。

/** @typedef {import("./monsters.js").Species} Species */

/** @param {Species} s @returns {Readonly<Species>} */
const species = (s) => Object.freeze({ ...s, base: Object.freeze({ ...s.base }), growth: Object.freeze({ ...s.growth }), floors: Object.freeze({ ...s.floors }), themes: Object.freeze([...(s.themes ?? [])]) });

/** @type {readonly Readonly<Species>[]} */
export const NEWCOMER4_SPECIES = Object.freeze([
  species({
    id: "suminagashi", name: "スミナガシ", lineage: "spirit", trait: "coward", base: { hp: 15, atk: 8, def: 4, spd: 9, luk: 6 }, growth: { hp: 2.6, atk: 1.4, def: 0.7, spd: 0.8, luk: 0.6 },
    recruitRate: 0.1, exp: 7, floors: { min: 4, max: 5 }, themes: ["boneVale", "oldCastle", "starShrine"],
  }),
  species({
    id: "hoshitsunagi", name: "ホシツナギ", lineage: "insect", base: { hp: 13, atk: 7, def: 5, spd: 5, luk: 6 }, growth: { hp: 2.6, atk: 1.3, def: 0.9, spd: 0.5, luk: 0.6 },
    recruitRate: 0.13, exp: 6, floors: { min: 3, max: 4 }, themes: ["crystalMine"],
  }),
  species({
    id: "oriduru", name: "オリヅル", lineage: "bird", base: { hp: 9, atk: 4, def: 3, spd: 6, luk: 6 }, growth: { hp: 2.2, atk: 1, def: 0.6, spd: 0.6, luk: 0.6 },
    recruitRate: 0.24, exp: 3, floors: { min: 1, max: 2 }, themes: ["mossCave", "sunkenRuins", "palmShore"],
  }),
  species({
    id: "nagaashi", name: "ナガアシ", lineage: "bird", base: { hp: 15, atk: 7, def: 3, spd: 8, luk: 4 }, growth: { hp: 2.7, atk: 1.3, def: 0.7, spd: 0.8, luk: 0.5 },
    recruitRate: 0.13, exp: 6, floors: { min: 3, max: 4 }, themes: ["frozenHollow", "sandTemple"],
  }),
  species({
    id: "mitsugomame", name: "ミツゴマメ", lineage: "plant", base: { hp: 12, atk: 4, def: 4, spd: 4, luk: 5 }, growth: { hp: 2.7, atk: 1, def: 0.9, spd: 0.4, luk: 0.6 },
    recruitRate: 0.24, exp: 3, floors: { min: 1, max: 3 }, themes: ["rootHollow", "mushroomGrotto"],
  }),
  species({
    id: "nukegaku", name: "ヌケガク", lineage: "spirit", trait: "shooter", base: { hp: 17, atk: 8, def: 5, spd: 3, luk: 6 }, growth: { hp: 2.8, atk: 1.4, def: 0.9, spd: 0.3, luk: 0.6 },
    recruitRate: 0.09, exp: 8, floors: { min: 5, max: 5 }, themes: ["oldCastle", "starShrine", "gearKeep"],
  }),
  species({
    id: "tokeiro", name: "トケイロ", lineage: "beast", trait: "coward", base: { hp: 12, atk: 5, def: 4, spd: 5, luk: 6 }, growth: { hp: 2.5, atk: 1.2, def: 0.8, spd: 0.5, luk: 0.6 },
    recruitRate: 0.18, exp: 4, floors: { min: 2, max: 3 }, themes: ["mushroomGrotto", "rootHollow"],
  }),
  species({
    id: "zuregami", name: "ズレガミ", lineage: "machine", trait: "shooter", base: { hp: 15, atk: 7, def: 6, spd: 6, luk: 4 }, growth: { hp: 2.6, atk: 1.4, def: 1, spd: 0.6, luk: 0.5 },
    recruitRate: 0.1, exp: 7, floors: { min: 4, max: 5 }, themes: ["sandTemple", "oldCastle", "starShrine", "gearKeep"],
  }),
  species({
    id: "obinaga", name: "オビナガ", lineage: "water", base: { hp: 12, atk: 5, def: 3, spd: 6, luk: 4 }, growth: { hp: 2.6, atk: 1.1, def: 0.7, spd: 0.6, luk: 0.5 },
    recruitRate: 0.2, exp: 4, floors: { min: 1, max: 3 }, themes: ["sunkenRuins", "palmShore"],
  }),
  species({
    id: "kageasobi", name: "カゲアソビ", lineage: "demon", talent: "leech", base: { hp: 15, atk: 7, def: 4, spd: 5, luk: 5 }, growth: { hp: 2.7, atk: 1.3, def: 0.8, spd: 0.5, luk: 0.6 },
    recruitRate: 0.12, exp: 6, floors: { min: 3, max: 4 }, themes: ["emberRift", "boneVale"],
  }),
]);

/** ぬし専用の特技（GD 32 章） @type {import("./skills.js").Skill[]} */
export const NEWCOMER4_SKILLS = [
  { id: "nSuminagashi", name: "一筆走り", kind: "area", power: 1.6, cooldown: 4, desc: "墨の跡を引いて駆けまわり、周りの敵すべてを打つ（攻撃 ×1.6）。ぬし専用" },
  { id: "nHoshitsunagi", name: "赤星の一刺し", kind: "strike", power: 2.1, cooldown: 4, desc: "隣の敵を、尾の先の星で突き刺す（攻撃 ×2.1）。ぬし専用" },
  { id: "nOriduru", name: "千羽の願い", kind: "buff", buff: { atk: 1.3, def: 1.5 }, range: 3, turns: 5, cooldown: 8, desc: "自分と 3 マス以内の味方の攻撃を 5 ターン 1.3 倍、防御を 1.5 倍。ぬし専用" },
  { id: "nNagaashi", name: "雲の上からの一歩", kind: "strike", power: 2.1, cooldown: 4, desc: "隣の敵を、はるか上から踏みおろす（攻撃 ×2.1）。ぬし専用" },
  { id: "nMitsugomame", name: "三段くずし", kind: "area", power: 1.4, cooldown: 4, desc: "三つに分かれて転がり、周りの敵すべてにぶつかる（攻撃 ×1.4）。ぬし専用" },
  { id: "nNukegaku", name: "額の中への招待", kind: "status", ail: "bind", range: 4, turns: 4, cooldown: 7, desc: "4 マス以内の敵 1 体を絵の中へ引きこみ、4 ターン足止めする。ぬし専用" },
  { id: "nTokeiro", name: "どこにもいない舌", kind: "ranged", power: 1.7, range: 4, cooldown: 4, desc: "まっすぐ 4 マス先までの敵を、見えない所から舌で打つ（攻撃 ×1.7）。ぬし専用" },
  { id: "nZuregami", name: "存在しない座標", kind: "area", power: 1.6, cooldown: 4, desc: "周りの空間をずらし、敵すべてを引き裂く（攻撃 ×1.6）。ぬし専用" },
  { id: "nObinaga", name: "終わらない帯", kind: "status", ail: "bind", range: 3, turns: 4, cooldown: 7, desc: "3 マス以内の敵 1 体に長い体を巻きつけ、4 ターン足止めする。ぬし専用" },
  { id: "nKageasobi", name: "影絵の大口", kind: "strike", power: 2.1, cooldown: 4, desc: "隣の敵を、手の形の大きな影でかみくだく（攻撃 ×2.1）。ぬし専用" },
];

/** 種族ごとの習得候補（ほかに skills3.js の TRICK_LEARNERS から 1 つずつ） @type {Record<string, { learn: readonly { id: string, level: number }[] }>} */
export const NEWCOMER4_LEARNSETS = {
  suminagashi: { learn: [{ id: "bonethrow", level: 2 }, { id: "nightdance", level: 5 }, { id: "soulbite", level: 8 }] },
  hoshitsunagi: { learn: [{ id: "venom", level: 2 }, { id: "glintshot", level: 5 }, { id: "moonfire", level: 8 }] },
  oriduru: { learn: [{ id: "whirl", level: 2 }, { id: "sunsong", level: 5 }, { id: "perfume", level: 7 }] },
  nagaashi: { learn: [{ id: "pounce", level: 2 }, { id: "drowse", level: 4 }, { id: "frostfang", level: 8 }] },
  mitsugomame: { learn: [{ id: "rally", level: 3 }, { id: "vines", level: 5 }, { id: "soothe", level: 7 }] },
  nukegaku: { learn: [{ id: "moonfire", level: 1 }, { id: "beguile", level: 5 }, { id: "frayweave", level: 8 }] },
  tokeiro: { learn: [{ id: "venom", level: 2 }, { id: "perfume", level: 4 }, { id: "pounce", level: 6 }] },
  zuregami: { learn: [{ id: "heatray", level: 1 }, { id: "frayweave", level: 5 }, { id: "repair", level: 8 }] },
  obinaga: { learn: [{ id: "torrent", level: 2 }, { id: "dewshot", level: 4 }, { id: "lullsong", level: 7 }] },
  kageasobi: { learn: [{ id: "cursemark", level: 2 }, { id: "soulbite", level: 4 }, { id: "wiltsong", level: 7 }] },
};

/** スキルの id → 属性 @type {Readonly<Record<string, import("./skill-fx.js").Element>>} */
export const NEWCOMER4_ELEMENTS = Object.freeze({
  nSuminagashi: "dark",
  nHoshitsunagi: "light",
  nOriduru: "wind",
  nNagaashi: "wind",
  nMitsugomame: "leaf",
  nNukegaku: "dark",
  nTokeiro: "leaf",
  nZuregami: "thunder",
  nObinaga: "water",
  nKageasobi: "dark",
});

/** 種族 id → ぬしの特技 @type {Readonly<Record<string, string>>} */
export const NEWCOMER4_NUSHI_SKILLS = Object.freeze({
  suminagashi: "nSuminagashi",
  hoshitsunagi: "nHoshitsunagi",
  oriduru: "nOriduru",
  nagaashi: "nNagaashi",
  mitsugomame: "nMitsugomame",
  nukegaku: "nNukegaku",
  tokeiro: "nTokeiro",
  zuregami: "nZuregami",
  obinaga: "nObinaga",
  kageasobi: "nKageasobi",
});

/** 図鑑の文 @type {Readonly<Record<string, string>>} */
export const NEWCOMER4_DESC = Object.freeze({
  suminagashi: "一筆で描かれた獣が、紙から走り出たもの。走ったあとには、かすれた墨のにおいだけが残る。",
  hoshitsunagi: "星を線でつないだサソリ。体のほとんどは何もない夜空なのに、刺されるとちゃんと痛い。",
  oriduru: "だれかの願いを折りこんだ紙の鶴。水にぬれるのが苦手で、雨の日はじっとしている。",
  nagaashi: "霧の中を歩く、足のとても長い鳥。下を歩く者には、細い二本の柱しか見えない。",
  mitsugomame: "大・中・小の豆の三兄弟が積み重なったもの。行き先でもめると、上からくずれる。",
  nukegaku: "額縁から半分だけ抜け出した肖像画の貴婦人。もう半分が出てこられる日を、ずっと待っている。",
  tokeiro: "体を景色に溶かすトカゲ。頭まで隠すのを忘れるので、たいてい見つかってしまう。",
  zuregami: "四角い体がずれて、ちらつく何か。見るたびに形がちがうが、本人は気づいていない。",
  obinaga: "帯のようにひらひら泳ぐ、青いウツボ。長すぎて、しっぽが何をしているか自分でも知らない。",
  kageasobi: "犬の影絵をつくる、持ち主のいない手。遊びのつもりでかみつき、相手の元気を吸いとる。",
});
