// 大ボス撃破で解放される種族。絵は sprites/boss-unlock*.js。

/** @typedef {import("./monsters.js").Species} Species */
/** @type {Species["floors"]} */
const midFloors = Object.freeze({ min: 2, max: 4 });

/** @param {number} bossUnlock @param {Omit<Species, "floors" | "bossUnlock">} entry @returns {Readonly<Species>} */
const unlocked = (bossUnlock, entry) => Object.freeze({ ...entry, base: Object.freeze(entry.base), growth: Object.freeze(entry.growth), floors: midFloors, bossUnlock });

/** @type {readonly Readonly<Species>[]} */
export const BOSS_UNLOCK_SPECIES = Object.freeze([
  unlocked(1, { id: "kenookami", name: "ケンオオカミ", lineage: "beast", talent: "formationLink",
    base: { hp: 15, atk: 8, def: 4, spd: 7, luk: 4 }, growth: { hp: 2.7, atk: 1.5, def: 0.7, spd: 0.7, luk: 0.4 }, recruitRate: 0.15, exp: 6 }),
  unlocked(1, { id: "tategamilion", name: "タテガミライオン", lineage: "beast", talent: "formationGuard",
    base: { hp: 19, atk: 6, def: 7, spd: 4, luk: 4 }, growth: { hp: 3.5, atk: 1.0, def: 1.4, spd: 0.4, luk: 0.4 }, recruitRate: 0.15, exp: 6 }),
  unlocked(1, { id: "hayabusagiri", name: "ハヤブサギリ", lineage: "bird", talent: "formationDive",
    base: { hp: 13, atk: 8, def: 3, spd: 9, luk: 4 }, growth: { hp: 2.5, atk: 1.4, def: 0.6, spd: 0.8, luk: 0.5 }, recruitRate: 0.16, exp: 6 }),
  unlocked(1, { id: "kuroganesasori", name: "クロガネサソリ", lineage: "insect", talent: "formationLink",
    base: { hp: 16, atk: 8, def: 6, spd: 4, luk: 3 }, growth: { hp: 2.8, atk: 1.5, def: 0.9, spd: 0.4, luk: 0.4 }, recruitRate: 0.15, exp: 6 }),
  unlocked(1, { id: "yoroiwani", name: "ヨロイワニ", lineage: "water", talent: "formationGuard",
    base: { hp: 19, atk: 6, def: 8, spd: 3, luk: 3 }, growth: { hp: 3.5, atk: 1.1, def: 1.4, spd: 0.3, luk: 0.4 }, recruitRate: 0.14, exp: 6 }),
  unlocked(1, { id: "tsurugibana", name: "ツルギバナ", lineage: "plant", talent: "formationLink",
    base: { hp: 14, atk: 8, def: 4, spd: 6, luk: 5 }, growth: { hp: 2.6, atk: 1.5, def: 0.8, spd: 0.6, luk: 0.5 }, recruitRate: 0.16, exp: 6 }),
  unlocked(1, { id: "hougekikarakuri", name: "ホウゲキカラクリ", lineage: "machine", talent: "formationCover", trait: "shooter",
    base: { hp: 16, atk: 8, def: 5, spd: 4, luk: 3 }, growth: { hp: 2.8, atk: 1.5, def: 0.9, spd: 0.4, luk: 0.4 }, recruitRate: 0.15, exp: 6 }),
  unlocked(1, { id: "iwanokiba", name: "イワノキバ", lineage: "stone", talent: "formationGuard",
    base: { hp: 18, atk: 6, def: 9, spd: 3, luk: 4 }, growth: { hp: 3.3, atk: 1.0, def: 1.5, spd: 0.3, luk: 0.5 }, recruitRate: 0.14, exp: 6 }),
  unlocked(1, { id: "yaminotsubasa", name: "ヤミノツバサ", lineage: "demon", talent: "formationDive",
    base: { hp: 15, atk: 8, def: 4, spd: 7, luk: 5 }, growth: { hp: 2.6, atk: 1.5, def: 0.7, spd: 0.7, luk: 0.5 }, recruitRate: 0.14, exp: 6 }),
  unlocked(1, { id: "hikarinoyari", name: "ヒカリノヤリ", lineage: "spirit", talent: "formationShelter",
    base: { hp: 15, atk: 5, def: 5, spd: 7, luk: 7 }, growth: { hp: 3.0, atk: 0.9, def: 1.0, spd: 0.7, luk: 0.6 }, recruitRate: 0.17, exp: 6 }),
  unlocked(2, { id: "kuchisake", name: "クチサケ", lineage: "demon", talent: "formationFang",
    base: { hp: 15, atk: 9, def: 4, spd: 6, luk: 4 }, growth: { hp: 2.7, atk: 1.4, def: 0.8, spd: 0.6, luk: 0.4 }, recruitRate: 0.15, exp: 6 }),
  unlocked(2, { id: "medamadarake", name: "メダマダラケ", lineage: "spirit", talent: "formationVeil",
    base: { hp: 15, atk: 5, def: 5, spd: 6, luk: 8 }, growth: { hp: 2.9, atk: 0.9, def: 0.9, spd: 0.6, luk: 0.7 }, recruitRate: 0.16, exp: 6 }),
  unlocked(2, { id: "kaminagashi", name: "カミナガシ", lineage: "spirit", talent: "formationShade",
    base: { hp: 14, atk: 8, def: 4, spd: 7, luk: 5 }, growth: { hp: 2.7, atk: 1.5, def: 0.7, spd: 0.7, luk: 0.5 }, recruitRate: 0.15, exp: 6 }),
  unlocked(2, { id: "honekago", name: "ホネカゴ", lineage: "stone", talent: "formationGuard",
    base: { hp: 19, atk: 5, def: 9, spd: 3, luk: 4 }, growth: { hp: 3.4, atk: 0.9, def: 1.5, spd: 0.3, luk: 0.4 }, recruitRate: 0.14, exp: 6 }),
  unlocked(2, { id: "kumonosudama", name: "クモノスダマ", lineage: "insect", talent: "formationWeb",
    base: { hp: 14, atk: 5, def: 5, spd: 7, luk: 6 }, growth: { hp: 2.9, atk: 0.9, def: 1.0, spd: 0.7, luk: 0.6 }, recruitRate: 0.17, exp: 6 }),
  unlocked(2, { id: "yorunokuchi", name: "ヨルノクチ", lineage: "bird", talent: "formationFang",
    base: { hp: 13, atk: 8, def: 4, spd: 8, luk: 4 }, growth: { hp: 2.5, atk: 1.4, def: 0.7, spd: 0.8, luk: 0.5 }, recruitRate: 0.15, exp: 6 }),
  unlocked(2, { id: "doronuma", name: "ドロヌマ", lineage: "water", talent: "formationLure",
    base: { hp: 20, atk: 6, def: 7, spd: 3, luk: 4 }, growth: { hp: 3.6, atk: 1.0, def: 1.3, spd: 0.3, luk: 0.4 }, recruitRate: 0.15, exp: 6 }),
  unlocked(2, { id: "karekiba", name: "カレキバ", lineage: "plant", talent: "formationLure",
    base: { hp: 16, atk: 8, def: 5, spd: 5, luk: 4 }, growth: { hp: 2.8, atk: 1.5, def: 0.9, spd: 0.5, luk: 0.4 }, recruitRate: 0.15, exp: 6 }),
  unlocked(2, { id: "nejikugi", name: "ネジクギ", lineage: "machine", talent: "formationLink",
    base: { hp: 15, atk: 8, def: 5, spd: 6, luk: 4 }, growth: { hp: 2.7, atk: 1.5, def: 0.8, spd: 0.6, luk: 0.5 }, recruitRate: 0.15, exp: 6 }),
  unlocked(2, { id: "kemonokage", name: "ケモノカゲ", lineage: "beast", talent: "formationVeil",
    base: { hp: 15, atk: 5, def: 4, spd: 8, luk: 7 }, growth: { hp: 2.9, atk: 0.9, def: 0.8, spd: 0.7, luk: 0.6 }, recruitRate: 0.17, exp: 6 }),
]);

export const BOSS_UNLOCK_DESC = Object.freeze({
  kenookami: "夜色の毛を持つ狼。長く抜け替わらない二本の牙だけが剣のように光り、群れの前後がそろうと一斉に踏み込む。",
  tategamilion: "火のたてがみを広げて仲間を隠す獅子。隊列の先で咆哮し、相手の目を自分に向ける。",
  hayabusagiri: "片翼をたたみ、斜めに落ちながら獲物を切る隼。列の後ろで助走の間合いを取る。",
  kuroganesasori: "黒鉄の鋏で砕き、節のある尾で突くサソリ。前と後ろの仲間が詰めると、鋏を大きく開く。",
  yoroiwani: "鎧のように重なる鱗を持つ鰐。低い姿勢で先頭に立ち、背の鱗で攻撃を受け流す。",
  tsurugibana: "銀の剣が束になって咲く花。両側を守ってくれる仲間がいると、花弁を一斉に振るう。",
  hougekikarakuri: "横に並んだ二門の砲を持つ、履帯式のからくり。通路では先行する仲間の背後から狙いを定める。",
  iwanokiba: "地層からせり上がった牙がそのまま歩き出したような岩。先頭で足を止め、壁のように構える。",
  yaminotsubasa: "翼の黒い膜で身体を隠す悪魔。最後尾から大きく羽ばたき、頭上を越えて獲物に飛びかかる。",
  hikarinoyari: "長い光の槍を携えた霊。狭い通路では、ひとつ前を行く仲間の足元まで槍の光で守る。",
  kuchisake: "欠けた殻の裂け目に歯が並ぶ悪魔。列の最後で口をいっぱいに開き、獲物が振り向くより先に噛みつく。",
  medamadarake: "瞳が寄り集まった霊。隣の仲間が敵から見られる直前に、いくつもの視線でその姿を覆い隠す。",
  kaminagashi: "顔も身体もない、長い黒髪の束。最後尾に立つと輪郭がほどけ、どこから来たか分からない一撃を残す。",
  honekago: "地層から出てきた肋骨の形の岩。小さな光を檻の中に抱え、先頭で受けた衝撃を骨の弧へ逃がす。",
  kumonosudama: "ほどけた蜘蛛の巣が巻き取られてできた玉。通路を進みながら、後ろの床へ糸を一本ずつ渡していく。",
  yorunokuchi: "長い嘴が縦に割れる夜鳥。翼をたたんだまま列の後ろを歩き、噛みつく瞬間だけ首を伸ばす。",
  doronuma: "浅い泥沼から節くれた手だけが伸びる。列の先に出ると指が深く沈み、遠くの敵を泥のそばへ引き込む。",
  karekiba: "枯れた幹の裂け目から牙が伸びた木。先頭に立つとむき出しの根を広げ、敵を口元へ引き寄せる。",
  nejikugi: "釘を関節に打たれて動く古い人形。前後の仲間に挟まれると、かたかた音を合わせて飛び出す。",
  kemonokage: "獣が消えても床に残った影。腰を落としたまま進み、隣を歩く仲間の影まで自分の姿に溶かす。",
});

/** @type {Record<string, { learn: readonly { id: string, level: number }[] }>} */
export const BOSS_UNLOCK_LEARNSETS = {
  kenookami: { learn: [{ id: "pounce", level: 2 }, { id: "rockbreak", level: 5 }] },
  tategamilion: { learn: [{ id: "shell", level: 2 }, { id: "rally", level: 5 }] },
  hayabusagiri: { learn: [{ id: "windblade", level: 5 }] },
  kuroganesasori: { learn: [{ id: "venomstab", level: 2 }, { id: "rockbreak", level: 6 }] },
  yoroiwani: { learn: [{ id: "shell", level: 2 }, { id: "shellpress", level: 5 }] },
  tsurugibana: { learn: [{ id: "rockbreak", level: 2 }, { id: "rally", level: 5 }] },
  hougekikarakuri: { learn: [{ id: "cannon", level: 1 }, { id: "glintshot", level: 5 }] },
  iwanokiba: { learn: [{ id: "shell", level: 2 }, { id: "gemfang", level: 5 }] },
  yaminotsubasa: { learn: [{ id: "darkflame", level: 5 }] },
  hikarinoyari: { learn: [{ id: "soothe", level: 1 }, { id: "lancelight", level: 5 }, { id: "sunsong", level: 8 }] },
  kuchisake: { learn: [{ id: "pounce", level: 2 }, { id: "soulbite", level: 5 }] },
  medamadarake: { learn: [{ id: "soothe", level: 2 }, { id: "cursemark", level: 5 }] },
  kaminagashi: { learn: [{ id: "pounce", level: 2 }, { id: "darkflame", level: 5 }] },
  honekago: { learn: [{ id: "shell", level: 2 }, { id: "rockbreak", level: 5 }] },
  kumonosudama: { learn: [{ id: "vines", level: 2 }, { id: "soothe", level: 5 }] },
  yorunokuchi: { learn: [{ id: "pounce", level: 2 }, { id: "tailwhip", level: 5 }] },
  doronuma: { learn: [{ id: "shell", level: 2 }, { id: "dewshot", level: 5 }] },
  karekiba: { learn: [{ id: "pounce", level: 2 }, { id: "venom", level: 5 }] },
  nejikugi: { learn: [{ id: "rockbreak", level: 2 }, { id: "glintshot", level: 5 }] },
  kemonokage: { learn: [{ id: "soothe", level: 2 }, { id: "perfume", level: 5 }] },
};

/** @type {Record<string, import("./skills.js").Skill>} */
const NUSHI = {
  kenookami: { id: "nKenookami", name: "双牙の斬り込み", kind: "strike", power: 2, cooldown: 4, desc: "二本の剣牙で隣の敵を斬る（攻撃 ×2）。ぬし専用" },
  tategamilion: { id: "nTategamilion", name: "たてがみの炎陣", kind: "buff", buff: { atk: 1, def: 1.6 }, range: 2, turns: 4, cooldown: 8, desc: "自分と 2 マス以内の味方の防御を 4 ターン 1.6 倍。ぬし専用" },
  hayabusagiri: { id: "nHayabusagiri", name: "天断ち", kind: "ranged", leap: true, range: 4, power: 1.7, cooldown: 5, desc: "4 マス先まで飛び込み、敵を斬る（攻撃 ×1.7）。ぬし専用" },
  kuroganesasori: { id: "nKuroganesasori", name: "鉄尾の刺突", kind: "strike", power: 1.5, ail: "poison", turns: 4, cooldown: 5, desc: "隣の敵を鉄の尾で突き（攻撃 ×1.5）、4 ターン毒にする。ぬし専用" },
  yoroiwani: { id: "nYoroiwani", name: "重鱗のひと噛み", kind: "strike", power: 2.1, cooldown: 5, desc: "鎧の鱗を鳴らし、隣の敵にかみつく（攻撃 ×2.1）。ぬし専用" },
  tsurugibana: { id: "nTsurugibana", name: "刃花の輪舞", kind: "area", power: 1.5, cooldown: 5, desc: "剣の花弁で周りの敵すべてを斬る（攻撃 ×1.5）。ぬし専用" },
  hougekikarakuri: { id: "nHougekikarakuri", name: "双砲斉射", kind: "ranged", range: 5, power: 1.8, pierce: true, cooldown: 6, desc: "まっすぐ 5 マス先まで、並んだ敵すべてを撃つ（攻撃 ×1.8）。ぬし専用" },
  iwanokiba: { id: "nIwanokiba", name: "牙岩の壁", kind: "buff", buff: { atk: 1, def: 1.8 }, range: 2, turns: 4, cooldown: 8, desc: "自分と 2 マス以内の味方の防御を 4 ターン 1.8 倍。ぬし専用" },
  yaminotsubasa: { id: "nYaminotsubasa", name: "宵渡り", kind: "ranged", leap: true, range: 4, power: 1.8, cooldown: 6, desc: "4 マス先まで闇から飛び込み、敵を打つ（攻撃 ×1.8）。ぬし専用" },
  hikarinoyari: { id: "nHikarinoyari", name: "照槍の祈り", kind: "heal", range: 3, power: 0.35, cooldown: 7, desc: "3 マス以内の味方 1 体の HP を最大の 35% 回復する。ぬし専用" },
  kuchisake: { id: "nKuchisake", name: "殻裂き噛み", kind: "strike", power: 1.8, pierceDef: 0.25, cooldown: 5, desc: "隣の敵を噛み（攻撃 ×1.8）、防御の 25% を無視する。ぬし専用" },
  medamadarake: { id: "nMedamadarake", name: "瞳の帳", kind: "hex", range: 3, all: true, weaken: { atk: 0.8, def: 1 }, turns: 3, cooldown: 8, desc: "3 マス以内の敵すべての攻撃を 3 ターン 0.8 倍にする。ぬし専用" },
  kaminagashi: { id: "nKaminagashi", name: "夜髪のひと振り", kind: "ranged", range: 4, power: 1.6, pull: 1, cooldown: 5, desc: "4 マス先まで黒髪で打ち（攻撃 ×1.6）、敵を 1 マス引き寄せる。ぬし専用" },
  honekago: { id: "nHonekago", name: "骨檻のともしび", kind: "buff", buff: { atk: 1, def: 1.7 }, range: 2, turns: 4, cooldown: 8, desc: "自分と 2 マス以内の味方の防御を 4 ターン 1.7 倍にする。ぬし専用" },
  kumonosudama: { id: "nKumonosudama", name: "ほつれ糸の結び", kind: "status", ail: "bind", range: 3, turns: 2, cooldown: 7, desc: "3 マス以内の敵 1 体を糸で 2 ターン足止めする。ぬし専用" },
  yorunokuchi: { id: "nYorunokuchi", name: "縦裂きの嘴", kind: "ranged", range: 4, leap: true, power: 1.75, cooldown: 6, desc: "4 マス先まで飛び込み、嘴で打つ（攻撃 ×1.75）。ぬし専用" },
  doronuma: { id: "nDoronuma", name: "沼底の手招き", kind: "ranged", range: 4, power: 1.3, pull: 2, cooldown: 6, desc: "4 マス先まで届く泥の手で打ち（攻撃 ×1.3）、敵を 2 マス引き寄せる。ぬし専用" },
  karekiba: { id: "nKarekiba", name: "朽根の牙噛み", kind: "strike", power: 1.7, drain: 0.25, cooldown: 6, desc: "隣の敵を噛み（攻撃 ×1.7）、与えたダメージの 25% を吸収する。ぬし専用" },
  nejikugi: { id: "nNejikugi", name: "きしみ釘雨", kind: "ranged", range: 4, power: 1.7, pierce: true, cooldown: 6, desc: "まっすぐ 4 マス先まで、並んだ敵すべてに釘を撃つ（攻撃 ×1.7）。ぬし専用" },
  kemonokage: { id: "nKemonokage", name: "影だまりの息吹", kind: "heal", range: 2, all: true, power: 0.22, cooldown: 8, desc: "自分と 2 マス以内の味方の HP を最大の 22% 回復する。ぬし専用" },
};

export const BOSS_UNLOCK_SKILLS = Object.values(NUSHI);
export const BOSS_UNLOCK_NUSHI = Object.fromEntries(Object.entries(NUSHI).map(([species, skill]) => [species, skill.id]));
export const BOSS_UNLOCK_ELEMENTS = /** @type {const} */ ({
  nKenookami: "blade", nTategamilion: "fire", nHayabusagiri: "wind", nKuroganesasori: "earth", nYoroiwani: "water",
  nTsurugibana: "blade", nHougekikarakuri: "fire", nIwanokiba: "earth", nYaminotsubasa: "dark", nHikarinoyari: "light",
  nKuchisake: "blade", nMedamadarake: "dark", nKaminagashi: "dark", nHonekago: "light", nKumonosudama: "leaf",
  nYorunokuchi: "blade", nDoronuma: "water", nKarekiba: "leaf", nNejikugi: "blade", nKemonokage: "dark",
});
