// 雑魚の種族の追加（7・8 回目。P57・P58。GD 173・174 章）: 9 系統に 30 種。見た目は、かわいい（マルモグ・ハネダネ・ワタスズメ・アワガニ・ユキズキン）、強そう（ヨロイムシ・キバアザラ・ヒクイムシ・ハカモリ・ヨロイマガ）、かっこいい（テツキバ・ツルギイワ・ホムラユリ・コオリジカ・ホネドリ）、ミステリアス（コダマビ・カンテラマ・オドリギヌ・オルゴリン・ツキヨマガ）、ダークファンタジー（クチハキシ・コガネイバラ・ハイノミコ・ムクロリュウ・トムライガネ）、ポップ（ドングリュウ・カラメニャ・コンペイゴロ・ホシクジラ・テジナペン）の 5 種ずつ。種族・ぬし専用の特技・習得候補・属性・図鑑の文をまとめて持つ。絵は sprites/newcomers3.js〜newcomers5.js。

/** @typedef {import("./monsters.js").Species} Species */

/** @param {Species} s @returns {Readonly<Species>} */
const species = (s) => Object.freeze({ ...s, base: Object.freeze({ ...s.base }), growth: Object.freeze({ ...s.growth }), floors: Object.freeze({ ...s.floors }), themes: Object.freeze([...(s.themes ?? [])]) });

/** @type {readonly Readonly<Species>[]} */
export const NEWCOMER3_SPECIES = Object.freeze([
  species({
    id: "marumogu", name: "マルモグ", lineage: "beast", base: { hp: 13, atk: 5, def: 4, spd: 4, luk: 3 }, growth: { hp: 2.9, atk: 1.1, def: 0.9, spd: 0.4, luk: 0.4 },
    recruitRate: 0.24, exp: 3, floors: { min: 1, max: 2 }, themes: ["rootHollow", "mossCave", "gemVault"],
  }),
  species({
    id: "hanedane", name: "ハネダネ", lineage: "plant", trait: "pack", base: { hp: 8, atk: 4, def: 2, spd: 6, luk: 4 }, growth: { hp: 2, atk: 0.9, def: 0.6, spd: 0.6, luk: 0.5 },
    recruitRate: 0.26, exp: 2, floors: { min: 1, max: 2 }, themes: ["mossCave", "rootHollow", "palmShore"],
  }),
  species({
    id: "watasuzume", name: "ワタスズメ", lineage: "bird", trait: "coward", base: { hp: 10, atk: 4, def: 3, spd: 7, luk: 6 }, growth: { hp: 2.3, atk: 1, def: 0.7, spd: 0.7, luk: 0.6 },
    recruitRate: 0.22, exp: 3, floors: { min: 1, max: 3 }, themes: ["mossCave", "frozenHollow", "palmShore"],
  }),
  species({
    id: "awagani", name: "アワガニ", lineage: "water", trait: "shooter", base: { hp: 13, atk: 5, def: 6, spd: 3, luk: 3 }, growth: { hp: 2.8, atk: 1.1, def: 1.2, spd: 0.3, luk: 0.4 },
    recruitRate: 0.2, exp: 4, floors: { min: 1, max: 3 }, themes: ["palmShore", "sunkenRuins"],
  }),
  species({
    id: "yoroimushi", name: "ヨロイムシ", lineage: "insect", style: "stance", base: { hp: 13, atk: 4, def: 7, spd: 2, luk: 2 }, growth: { hp: 2.8, atk: 0.9, def: 1.3, spd: 0.2, luk: 0.3 },
    recruitRate: 0.2, exp: 4, floors: { min: 1, max: 2 }, themes: ["mossCave", "rootHollow", "gemVault"],
  }),
  species({
    id: "kodamabi", name: "コダマビ", lineage: "spirit", trait: "shooter", base: { hp: 10, atk: 5, def: 3, spd: 5, luk: 5 }, growth: { hp: 2.3, atk: 1.1, def: 0.7, spd: 0.5, luk: 0.6 },
    recruitRate: 0.2, exp: 3, floors: { min: 1, max: 2 }, themes: ["rootHollow", "mossCave", "gemVault"],
  }),
  species({
    id: "tsurugiiwa", name: "ツルギイワ", lineage: "stone", talent: "mirror", base: { hp: 13, atk: 5, def: 6, spd: 3, luk: 3 }, growth: { hp: 2.7, atk: 1.1, def: 1.2, spd: 0.3, luk: 0.4 },
    recruitRate: 0.14, exp: 5, floors: { min: 2, max: 4 }, themes: ["crystalMine", "gemVault"],
  }),
  species({
    id: "tetsukiba", name: "テツキバ", lineage: "machine", style: "dash", base: { hp: 15, atk: 6, def: 5, spd: 4, luk: 3 }, growth: { hp: 2.9, atk: 1.2, def: 1, spd: 0.4, luk: 0.4 },
    recruitRate: 0.14, exp: 5, floors: { min: 2, max: 4 }, themes: ["crystalMine", "sandTemple"],
  }),
  species({
    id: "kanterama", name: "カンテラマ", lineage: "demon", trait: "shooter", base: { hp: 11, atk: 6, def: 3, spd: 5, luk: 5 }, growth: { hp: 2.4, atk: 1.3, def: 0.7, spd: 0.5, luk: 0.6 },
    recruitRate: 0.14, exp: 5, floors: { min: 2, max: 4 }, themes: ["crystalMine", "emberRift"],
  }),
  species({
    id: "homurayuri", name: "ホムラユリ", lineage: "plant", style: "bomb", base: { hp: 14, atk: 6, def: 3, spd: 3, luk: 3 }, growth: { hp: 2.8, atk: 1.2, def: 0.7, spd: 0.3, luk: 0.4 },
    recruitRate: 0.14, exp: 5, floors: { min: 3, max: 4 }, themes: ["emberRift"],
  }),
  species({
    id: "yukizukin", name: "ユキズキン", lineage: "spirit", trait: "coward", base: { hp: 12, atk: 6, def: 4, spd: 6, luk: 6 }, growth: { hp: 2.5, atk: 1.2, def: 0.8, spd: 0.6, luk: 0.6 },
    recruitRate: 0.14, exp: 5, floors: { min: 3, max: 4 }, themes: ["frozenHollow"],
  }),
  species({
    id: "koorijika", name: "コオリジカ", lineage: "beast", style: "dash", base: { hp: 16, atk: 7, def: 4, spd: 7, luk: 4 }, growth: { hp: 2.9, atk: 1.3, def: 0.8, spd: 0.7, luk: 0.5 },
    recruitRate: 0.12, exp: 6, floors: { min: 3, max: 4 }, themes: ["frozenHollow"],
  }),
  species({
    id: "kibaazara", name: "キバアザラ", lineage: "water", trait: "sleeper", base: { hp: 21, atk: 6, def: 6, spd: 2, luk: 3 }, growth: { hp: 3.6, atk: 1.2, def: 1.1, spd: 0.2, luk: 0.4 },
    recruitRate: 0.12, exp: 6, floors: { min: 3, max: 4 }, themes: ["frozenHollow"],
  }),
  species({
    id: "hikuimushi", name: "ヒクイムシ", lineage: "insect", talent: "wrath", base: { hp: 14, atk: 7, def: 5, spd: 4, luk: 4 }, growth: { hp: 2.7, atk: 1.3, def: 1, spd: 0.4, luk: 0.5 },
    recruitRate: 0.13, exp: 5, floors: { min: 3, max: 4 }, themes: ["emberRift", "sandTemple"],
  }),
  species({
    id: "honedori", name: "ホネドリ", lineage: "bird", talent: "leech", base: { hp: 13, atk: 7, def: 4, spd: 8, luk: 4 }, growth: { hp: 2.6, atk: 1.3, def: 0.7, spd: 0.8, luk: 0.5 },
    recruitRate: 0.12, exp: 6, floors: { min: 4, max: 4 }, themes: ["boneVale", "sandTemple"],
  }),
  species({
    id: "hakamori", name: "ハカモリ", lineage: "stone", style: "guard", base: { hp: 21, atk: 6, def: 9, spd: 1, luk: 2 }, growth: { hp: 3.5, atk: 1.1, def: 1.5, spd: 0.1, luk: 0.3 },
    recruitRate: 0.1, exp: 7, floors: { min: 4, max: 5 }, themes: ["boneVale", "oldCastle", "gearKeep"],
  }),
  species({
    id: "odoriginu", name: "オドリギヌ", lineage: "spirit", talent: "leech", base: { hp: 17, atk: 8, def: 5, spd: 8, luk: 7 }, growth: { hp: 2.7, atk: 1.4, def: 0.8, spd: 0.8, luk: 0.7 },
    recruitRate: 0.1, exp: 8, floors: { min: 5, max: 5 }, themes: ["oldCastle", "starShrine"],
  }),
  species({
    id: "orugorin", name: "オルゴリン", lineage: "machine", base: { hp: 17, atk: 6, def: 6, spd: 4, luk: 6 }, growth: { hp: 2.9, atk: 1.2, def: 1.1, spd: 0.4, luk: 0.6 },
    recruitRate: 0.11, exp: 7, floors: { min: 4, max: 5 }, themes: ["sandTemple", "oldCastle", "gearKeep"],
  }),
  species({
    id: "yoroimaga", name: "ヨロイマガ", lineage: "demon", style: "stance", base: { hp: 21, atk: 8, def: 8, spd: 3, luk: 4 }, growth: { hp: 3.3, atk: 1.4, def: 1.3, spd: 0.3, luk: 0.5 },
    recruitRate: 0.09, exp: 8, floors: { min: 5, max: 5 }, themes: ["oldCastle", "gearKeep"],
  }),
  species({
    id: "tsukiyomaga", name: "ツキヨマガ", lineage: "demon", trait: "shooter", base: { hp: 13, atk: 8, def: 4, spd: 7, luk: 6 }, growth: { hp: 2.5, atk: 1.4, def: 0.7, spd: 0.7, luk: 0.6 },
    recruitRate: 0.11, exp: 6, floors: { min: 4, max: 5 }, themes: ["boneVale", "oldCastle", "starShrine"],
  }),
  species({
    id: "kuchihakishi", name: "クチハキシ", lineage: "spirit", style: "stance", base: { hp: 21, atk: 8, def: 7, spd: 4, luk: 4 }, growth: { hp: 3.2, atk: 1.4, def: 1.2, spd: 0.4, luk: 0.5 },
    recruitRate: 0.09, exp: 8, floors: { min: 4, max: 5 }, themes: ["boneVale", "oldCastle", "starShrine", "gearKeep"],
  }),
  species({
    id: "koganeibara", name: "コガネイバラ", lineage: "plant", talent: "mirror", base: { hp: 16, atk: 6, def: 6, spd: 2, luk: 4 }, growth: { hp: 3, atk: 1.2, def: 1.2, spd: 0.2, luk: 0.5 },
    recruitRate: 0.12, exp: 6, floors: { min: 3, max: 4 }, themes: ["sandTemple", "emberRift"],
  }),
  species({
    id: "hainomiko", name: "ハイノミコ", lineage: "demon", trait: "shooter", base: { hp: 13, atk: 7, def: 4, spd: 4, luk: 6 }, growth: { hp: 2.5, atk: 1.4, def: 0.8, spd: 0.4, luk: 0.6 },
    recruitRate: 0.12, exp: 6, floors: { min: 3, max: 4 }, themes: ["emberRift", "boneVale"],
  }),
  species({
    id: "mukuroryuu", name: "ムクロリュウ", lineage: "beast", talent: "wrath", base: { hp: 24, atk: 8, def: 6, spd: 4, luk: 4 }, growth: { hp: 3.5, atk: 1.5, def: 1, spd: 0.4, luk: 0.5 },
    recruitRate: 0.07, exp: 9, floors: { min: 5, max: 5 }, themes: ["oldCastle", "starShrine"],
  }),
  species({
    id: "tomuraigane", name: "トムライガネ", lineage: "stone", trait: "sleeper", base: { hp: 22, atk: 6, def: 8, spd: 1, luk: 3 }, growth: { hp: 3.6, atk: 1.1, def: 1.4, spd: 0.1, luk: 0.4 },
    recruitRate: 0.1, exp: 7, floors: { min: 3, max: 4 }, themes: ["frozenHollow", "boneVale"],
  }),
  species({
    id: "dongryuu", name: "ドングリュウ", lineage: "plant", base: { hp: 12, atk: 5, def: 4, spd: 4, luk: 4 }, growth: { hp: 2.7, atk: 1.1, def: 0.9, spd: 0.4, luk: 0.5 },
    recruitRate: 0.26, exp: 3, floors: { min: 1, max: 2 }, themes: ["rootHollow", "mossCave", "palmShore"],
  }),
  species({
    id: "karamenya", name: "カラメニャ", lineage: "beast", style: "slime", base: { hp: 13, atk: 5, def: 3, spd: 6, luk: 5 }, growth: { hp: 2.7, atk: 1.2, def: 0.7, spd: 0.6, luk: 0.6 },
    recruitRate: 0.2, exp: 4, floors: { min: 2, max: 3 }, themes: ["mushroomGrotto", "sunkenRuins", "palmShore"],
  }),
  species({
    id: "konpeigoro", name: "コンペイゴロ", lineage: "stone", trait: "pack", base: { hp: 10, atk: 5, def: 5, spd: 4, luk: 6 }, growth: { hp: 2.4, atk: 1.1, def: 1, spd: 0.4, luk: 0.6 },
    recruitRate: 0.18, exp: 4, floors: { min: 2, max: 4 }, themes: ["crystalMine", "gemVault"],
  }),
  species({
    id: "hoshikujira", name: "ホシクジラ", lineage: "water", trait: "sleeper", base: { hp: 22, atk: 6, def: 5, spd: 2, luk: 6 }, growth: { hp: 3.6, atk: 1.1, def: 1, spd: 0.2, luk: 0.6 },
    recruitRate: 0.12, exp: 6, floors: { min: 3, max: 4 }, themes: ["frozenHollow", "crystalMine"],
  }),
  species({
    id: "tejinapen", name: "テジナペン", lineage: "bird", trait: "shooter", base: { hp: 15, atk: 7, def: 5, spd: 5, luk: 8 }, growth: { hp: 2.6, atk: 1.3, def: 0.9, spd: 0.5, luk: 0.8 },
    recruitRate: 0.1, exp: 7, floors: { min: 4, max: 5 }, themes: ["sandTemple", "oldCastle", "starShrine", "gearKeep"],
  }),
]);

/** ぬし専用の特技（GD 32 章） @type {import("./skills.js").Skill[]} */
export const NEWCOMER3_SKILLS = [
  { id: "nMarumogu", name: "百年坑道の爪", kind: "strike", power: 2, cooldown: 4, desc: "隣の敵を、岩をも掘る爪で引き裂く（攻撃 ×2）。ぬし専用" },
  { id: "nHanedane", name: "渡り種の大群", kind: "area", power: 1.4, cooldown: 4, desc: "周りの敵すべてに羽のある種を降らせる（攻撃 ×1.4）。ぬし専用" },
  { id: "nWatasuzume", name: "綿雲の羽ばたき", kind: "buff", buff: { atk: 1.2, def: 1.6 }, range: 3, turns: 5, cooldown: 8, desc: "自分と 3 マス以内の味方の攻撃を 5 ターン 1.2 倍、防御を 1.6 倍。ぬし専用" },
  { id: "nAwagani", name: "大はさみの渦", kind: "strike", power: 2, cooldown: 4, desc: "隣の敵を渦ごとはさみつける（攻撃 ×2）。ぬし専用" },
  { id: "nYoroimushi", name: "重ね鎧の大車輪", kind: "area", power: 1.4, cooldown: 4, desc: "丸まって転がり、周りの敵すべてをはねる（攻撃 ×1.4）。ぬし専用" },
  { id: "nKodamabi", name: "千年樹の灯", kind: "ranged", power: 1.6, range: 4, cooldown: 3, desc: "まっすぐ 4 マス先までの敵へ古い木の灯を放つ（攻撃 ×1.6）。ぬし専用" },
  { id: "nTsurugiiwa", name: "晶剣の雨", kind: "ranged", power: 1.7, range: 4, cooldown: 4, desc: "まっすぐ 4 マス先までの敵を、降りそそぐ水晶の剣で貫く（攻撃 ×1.7）。ぬし専用" },
  { id: "nTetsukiba", name: "鋼牙の一閃", kind: "strike", power: 2, push: 2, cooldown: 4, desc: "隣の敵を鋼の牙で斬りぬけ、2 マス押し飛ばす（攻撃 ×2）。ぬし専用" },
  { id: "nKanterama", name: "迷い道の誘い灯", kind: "status", range: 3, turns: 3, cooldown: 7, desc: "3 マス以内の敵 1 体を怪しい灯で引きつけ、3 ターン足止めする。ぬし専用", ail: "bind" },
  { id: "nHomurayuri", name: "灼熱の大開花", kind: "area", power: 1.6, ail: "burn", cooldown: 5, desc: "燃える花びらを散らし、周りの敵すべてを焼く（攻撃 ×1.6）。当たると炎上 +1。ぬし専用" },
  { id: "nYukizukin", name: "音のない大雪", kind: "area", power: 1.5, cooldown: 4, desc: "周りの敵すべてを深い雪でうずめる（攻撃 ×1.5）。ぬし専用" },
  { id: "nKoorijika", name: "氷河割りの角", kind: "strike", power: 2.1, push: 1, cooldown: 4, desc: "隣の敵を氷の角で突き、1 マス押し出す（攻撃 ×2.1）。ぬし専用" },
  { id: "nKibaazara", name: "流氷くずし", kind: "area", power: 1.4, push: 1, cooldown: 5, desc: "周りの敵すべてを腹で打ち、1 マス押し出す（攻撃 ×1.4）。ぬし専用" },
  { id: "nHikuimushi", name: "溶岩喰らい", kind: "strike", power: 2.1, ail: "burn", cooldown: 4, desc: "隣の敵へ、溶岩を飲んだあごでかみつく（攻撃 ×2.1）。当たると炎上 +1。ぬし専用" },
  { id: "nHonedori", name: "骨鳴りの急襲", kind: "strike", power: 2, cooldown: 4, desc: "隣の敵を、とがった骨のくちばしで貫く（攻撃 ×2）。ぬし専用" },
  { id: "nHakamori", name: "眠れる者の誓い", kind: "buff", buff: { atk: 1, def: 1.8 }, range: 3, turns: 5, cooldown: 8, desc: "自分と 3 マス以内の味方の防御を 5 ターン 1.8 倍。ぬし専用" },
  { id: "nOdoriginu", name: "終わらない円舞", kind: "area", power: 1.5, cooldown: 4, desc: "まわりながら、周りの敵すべてをすそで打つ（攻撃 ×1.5）。ぬし専用" },
  { id: "nOrugorin", name: "忘れられた子守歌", kind: "status", ail: "sleep", range: 4, turns: 4, cooldown: 7, desc: "4 マス以内の敵 1 体を 4 ターン眠らせる。ぬし専用" },
  { id: "nYoroimaga", name: "黒鉄の断罪", kind: "strike", power: 2.2, cooldown: 4, desc: "隣の敵を黒い鉄の腕でたたき伏せる（攻撃 ×2.2）。ぬし専用" },
  { id: "nTsukiyomaga", name: "紅い月の誓い", kind: "buff", buff: { atk: 1.6, def: 1 }, range: 3, turns: 5, cooldown: 8, desc: "自分と 3 マス以内の味方の攻撃を 5 ターン 1.6 倍。ぬし専用" },
  { id: "nKuchihakishi", name: "落日の誓剣", kind: "strike", power: 2.2, cooldown: 4, desc: "隣の敵へ、折れた誓いの剣を振り下ろす（攻撃 ×2.2）。ぬし専用" },
  { id: "nKoganeibara", name: "黄金の茨冠", kind: "area", power: 1.5, cooldown: 4, desc: "周りの敵すべてを金の茨で刺しつらぬく（攻撃 ×1.5）。ぬし専用" },
  { id: "nHainomiko", name: "灰降る祈り", kind: "ranged", power: 1.7, range: 4, ail: "burn", cooldown: 4, desc: "まっすぐ 4 マス先までの敵を、祈りの残り火で焼く（攻撃 ×1.7）。当たると炎上 +1。ぬし専用" },
  { id: "nMukuroryuu", name: "朽ちた竜の咆哮", kind: "buff", buff: { atk: 1.6, def: 1.2 }, range: 3, turns: 5, cooldown: 8, desc: "自分と 3 マス以内の味方の攻撃を 5 ターン 1.6 倍、防御を 1.2 倍。ぬし専用" },
  { id: "nTomuraigane", name: "終わりを告げる鐘", kind: "status", ail: "bind", range: 4, turns: 4, cooldown: 7, desc: "4 マス以内の敵 1 体を重い鐘の音で 4 ターン足止めする。ぬし専用" },
  { id: "nDongryuu", name: "どんぐり大合唱", kind: "buff", buff: { atk: 1.4, def: 1.3 }, range: 3, turns: 5, cooldown: 8, desc: "自分と 3 マス以内の味方の攻撃を 5 ターン 1.4 倍、防御を 1.3 倍。ぬし専用" },
  { id: "nKaramenya", name: "とろける大カラメル", kind: "status", ail: "bind", range: 3, turns: 4, cooldown: 7, desc: "3 マス以内の敵 1 体をあまいカラメルで 4 ターン足止めする。ぬし専用" },
  { id: "nKonpeigoro", name: "きらきら砂糖星", kind: "area", power: 1.5, cooldown: 4, desc: "周りの敵すべてに星の砂糖菓子を降らせる（攻撃 ×1.5）。ぬし専用" },
  { id: "nHoshikujira", name: "天の川の潮吹き", kind: "ranged", power: 1.7, range: 4, cooldown: 4, desc: "まっすぐ 4 マス先までの敵へ星まじりの潮を浴びせる（攻撃 ×1.7）。ぬし専用" },
  { id: "nTejinapen", name: "種もしかけもない奇跡", kind: "ranged", power: 1.8, range: 4, cooldown: 4, desc: "まっすぐ 4 マス先までの敵へ帽子の中身をぶちまける（攻撃 ×1.8）。ぬし専用" },
];

/** 種族ごとの習得候補（ほかに skills3.js の TRICK_LEARNERS から 1 つずつ） @type {Record<string, { learn: readonly { id: string, level: number }[] }>} */
export const NEWCOMER3_LEARNSETS = {
  marumogu: { learn: [{ id: "rockbreak", level: 2 }, { id: "shell", level: 5 }, { id: "rally", level: 7 }] },
  hanedane: { learn: [{ id: "thornshot", level: 3 }, { id: "soothe", level: 5 }, { id: "perfume", level: 7 }] },
  watasuzume: { learn: [{ id: "whirl", level: 3 }, { id: "soothe", level: 5 }, { id: "braveflute", level: 7 }] },
  awagani: { learn: [{ id: "dewshot", level: 1 }, { id: "shell", level: 4 }, { id: "clearwater", level: 7 }] },
  yoroimushi: { learn: [{ id: "shell", level: 2 }, { id: "needle", level: 5 }, { id: "stonewall", level: 7 }] },
  kodamabi: { learn: [{ id: "sparks", level: 1 }, { id: "drowse", level: 4 }, { id: "soothe", level: 7 }] },
  tsurugiiwa: { learn: [{ id: "glintshot", level: 2 }, { id: "shell", level: 4 }, { id: "silverward", level: 7 }] },
  tetsukiba: { learn: [{ id: "repair", level: 3 }, { id: "rockbreak", level: 5 }, { id: "cannon", level: 8 }] },
  kanterama: { learn: [{ id: "sparks", level: 1 }, { id: "fanflame", level: 4 }, { id: "darkflame", level: 4 }, { id: "moonfire", level: 8 }] },
  homurayuri: { learn: [{ id: "sparks", level: 1 }, { id: "thornshot", level: 4 }, { id: "firering", level: 8 }] },
  yukizukin: { learn: [{ id: "frostfang", level: 2 }, { id: "icicle", level: 4 }, { id: "drowse", level: 7 }] },
  koorijika: { learn: [{ id: "pounce", level: 2 }, { id: "icicle", level: 5 }, { id: "rally", level: 7 }] },
  kibaazara: { learn: [{ id: "frostfang", level: 2 }, { id: "shell", level: 4 }, { id: "torrent", level: 7 }] },
  hikuimushi: { learn: [{ id: "sparks", level: 2 }, { id: "venom", level: 4 }, { id: "firering", level: 8 }] },
  honedori: { learn: [{ id: "bonethrow", level: 2 }, { id: "whirl", level: 4 }, { id: "cursemark", level: 7 }] },
  hakamori: { learn: [{ id: "shell", level: 2 }, { id: "stonewall", level: 5 }, { id: "drowse", level: 7 }] },
  odoriginu: { learn: [{ id: "nightdance", level: 2 }, { id: "wiltsong", level: 4 }, { id: "beguile", level: 7 }] },
  orugorin: { learn: [{ id: "wiltsong", level: 2 }, { id: "repair", level: 4 }, { id: "lullsong", level: 8 }] },
  yoroimaga: { learn: [{ id: "rockbreak", level: 2 }, { id: "demonroar", level: 5 }, { id: "bulwark", level: 8 }] },
  tsukiyomaga: { learn: [{ id: "darkflame", level: 1 }, { id: "nightdance", level: 5 }, { id: "frayweave", level: 7 }] },
  kuchihakishi: { learn: [{ id: "soulbite", level: 2 }, { id: "frayweave", level: 5 }, { id: "stonewall", level: 8 }] },
  koganeibara: { learn: [{ id: "vines", level: 2 }, { id: "thornshot", level: 4 }, { id: "silverward", level: 7 }] },
  hainomiko: { learn: [{ id: "sparks", level: 1 }, { id: "wiltsong", level: 4 }, { id: "firering", level: 8 }] },
  mukuroryuu: { learn: [{ id: "soulbite", level: 2 }, { id: "darkflame", level: 5 }, { id: "demonroar", level: 8 }] },
  tomuraigane: { learn: [{ id: "shell", level: 2 }, { id: "wiltsong", level: 5 }, { id: "cursemark", level: 8 }] },
  dongryuu: { learn: [{ id: "thornshot", level: 2 }, { id: "pounce", level: 4 }, { id: "rally", level: 7 }] },
  karamenya: { learn: [{ id: "pounce", level: 2 }, { id: "perfume", level: 5 }, { id: "soothe", level: 7 }] },
  konpeigoro: { learn: [{ id: "glintshot", level: 2 }, { id: "shell", level: 4 }, { id: "sunsong", level: 7 }] },
  hoshikujira: { learn: [{ id: "dewshot", level: 2 }, { id: "lullsong", level: 5 }, { id: "clearwater", level: 8 }] },
  tejinapen: { learn: [{ id: "glintshot", level: 1 }, { id: "beguile", level: 5 }, { id: "braveflute", level: 7 }] },
};

/** スキルの id → 属性 @type {Readonly<Record<string, import("./skill-fx.js").Element>>} */
export const NEWCOMER3_ELEMENTS = Object.freeze({
  nMarumogu: "earth",
  nHanedane: "leaf",
  nWatasuzume: "wind",
  nAwagani: "water",
  nYoroimushi: "earth",
  nKodamabi: "light",
  nTsurugiiwa: "light",
  nTetsukiba: "earth",
  nKanterama: "fire",
  nHomurayuri: "fire",
  nYukizukin: "ice",
  nKoorijika: "ice",
  nKibaazara: "ice",
  nHikuimushi: "fire",
  nHonedori: "dark",
  nHakamori: "earth",
  nOdoriginu: "dark",
  nOrugorin: "sound",
  nYoroimaga: "dark",
  nTsukiyomaga: "dark",
  nKuchihakishi: "dark",
  nKoganeibara: "leaf",
  nHainomiko: "fire",
  nMukuroryuu: "dark",
  nTomuraigane: "sound",
  nDongryuu: "leaf",
  nKaramenya: "water",
  nKonpeigoro: "light",
  nHoshikujira: "water",
  nTejinapen: "light",
});

/** 種族 id → ぬしの特技 @type {Readonly<Record<string, string>>} */
export const NEWCOMER3_NUSHI_SKILLS = Object.freeze({
  marumogu: "nMarumogu",
  hanedane: "nHanedane",
  watasuzume: "nWatasuzume",
  awagani: "nAwagani",
  yoroimushi: "nYoroimushi",
  kodamabi: "nKodamabi",
  tsurugiiwa: "nTsurugiiwa",
  tetsukiba: "nTetsukiba",
  kanterama: "nKanterama",
  homurayuri: "nHomurayuri",
  yukizukin: "nYukizukin",
  koorijika: "nKoorijika",
  kibaazara: "nKibaazara",
  hikuimushi: "nHikuimushi",
  honedori: "nHonedori",
  hakamori: "nHakamori",
  odoriginu: "nOdoriginu",
  orugorin: "nOrugorin",
  yoroimaga: "nYoroimaga",
  tsukiyomaga: "nTsukiyomaga",
  kuchihakishi: "nKuchihakishi",
  koganeibara: "nKoganeibara",
  hainomiko: "nHainomiko",
  mukuroryuu: "nMukuroryuu",
  tomuraigane: "nTomuraigane",
  dongryuu: "nDongryuu",
  karamenya: "nKaramenya",
  konpeigoro: "nKonpeigoro",
  hoshikujira: "nHoshikujira",
  tejinapen: "nTejinapen",
});

/** 図鑑の文 @type {Readonly<Record<string, string>>} */
export const NEWCOMER3_DESC = Object.freeze({
  marumogu: "桃色の鼻をした丸いモグラ。掘った土でおなかがいつも汚れている。強い爪で岩も砕く。",
  hanedane: "薄い羽で飛ぶ種。芽を出す場所をさがして、群れでふわふわ旅をしている。",
  watasuzume: "綿のような羽のスズメ。寒い所では丸くふくらむ。おくびょうで、痛い目にあうとすぐ逃げる。",
  awagani: "頭の上で泡を育てるカニ。大きくふくらんだ泡を、離れた相手へ飛ばしてくる。",
  yoroimushi: "一本角と重ね鎧の虫。殻を立てて構えている間に隣から打つと、はね返される。",
  kodamabi: "切り株に宿った小さな霊。足もとの灯を飛ばして、森を荒らす者を追いはらう。",
  tsurugiiwa: "水晶の剣をまとって浮かぶ岩。みがかれた刃が、殴ってきた相手に痛みを返す。",
  tetsukiba: "古い鉱山の番をしていた鋼の狼。低く身構えたら、まっすぐ駆けぬける合図。",
  kanterama: "頭がカンテラの小悪魔。道に迷った者の前を歩き、暗いほうへ連れていく。",
  homurayuri: "炎の花びらを広げる百合。傷つくと芯に火がつき、まわりを巻き込んで咲き散る。",
  yukizukin: "雪のずきんをかぶった子どもの霊。遊び相手をさがしているが、こわくなると逃げだす。",
  koorijika: "氷の角を持つシカ。頭を低くしたら、まっすぐ突っ込んでくる合図。",
  kibaazara: "長いキバのアザラシ。氷の上で昼寝をするのが好きで、起こされるとひどく怒る。",
  hikuimushi: "火を食べる大角の甲虫。追いつめられると背中のひびが赤く光り、力が強くなる。",
  honedori: "骨だけになっても飛ぶ鳥。かみついた相手の生気をすって、体をつないでいる。",
  hakamori: "墓石が立ち上がった岩の番人。だれを守っていたのか忘れても、隣の者をかばい続ける。",
  odoriginu: "着る人のいない舞台衣装。一緒に踊った者の元気を、少しずつもらっていく。",
  orugorin: "ひとりでに鳴るオルゴールの箱。さびた音色を聞くと、腕の力が抜けてしまう。",
  yoroimaga: "城の鎧を勝手に着こんだ悪魔。身構えたら、離れるか、遠くから攻撃しよう。",
  tsukiyomaga: "三日月の角を持つ、顔のない悪魔。闇の奥の目と合ったら、もう黒い炎が届いている。",
  kuchihakishi: "欠けた金の冠をかぶる騎士の亡霊。主を失っても剣を構え、隣から打つ者を斬り返す。",
  koganeibara: "滅びた王家の庭に残った金色の茨。触れた者を傷つけ、枯れることも許されずに輝いている。",
  hainomiko: "燃えつきた神に仕える巫女の姿をした悪魔。顔をおおう布の奥で、残り火だけが光っている。",
  mukuroryuu: "骨と破れた翼だけになった竜。死んだことに気づかず、傷つくほど怒りを燃やす。",
  tomuraigane: "泣き顔の浮いた弔いの鐘。静かに眠っているが、近くで騒ぐと、鎖を引きずって起きあがる。",
  dongryuu: "どんぐりの帽子をかぶったちび竜。火は吹けないが、吹けるつもりで胸を張っている。",
  karamenya: "頭にさくらんぼをのせたプリンの猫。歩いたあとのカラメルは、踏むと足がくっつく。",
  konpeigoro: "星の形の砂糖菓子が動きだしたもの。仲間とならんで、ころころ転がるのが好き。",
  hoshikujira: "夜空の色をした小さなクジラ。潮のかわりに星を吹く。眠っている間は、いい夢を見ているらしい。",
  tejinapen: "シルクハットの手品師ペンギン。失敗すると、赤い蝶ネクタイを直してごまかす。",
});
