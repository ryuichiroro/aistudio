// 大ボス解放の第5弾「神話モチーフ・レジェンド系」（GD 209 章）。特性は data/talents.js、効き方は core/legend-talents.js。
import { LEGEND_SPRITES } from "../sprites/boss-unlock-legend.js";

/** @type {import("../waves.js").Wave} */
export const LEGEND_WAVE = {
  common: { floors: Object.freeze({ min: 2, max: 4 }), bossUnlock: 5 },
  sprites: LEGEND_SPRITES,
  monsters: [
    {
      species: { id: "gekkeishishi", name: "ゲッケイシシ", lineage: "beast", talent: "laurelLead",
        base: { hp: 20, atk: 6, def: 7, spd: 4, luk: 4 }, growth: { hp: 3.4, atk: 1.0, def: 1.3, spd: 0.4, luk: 0.4 }, recruitRate: 0.15, exp: 6 },
      role: "tank", learn: [{ id: "shell", level: 2 }, { id: "rally", level: 5 }], trick: { id: "twinclaw", level: 4 },
      nushi: { element: "sound", skill: { id: "nGekkeishishi", name: "白獅子の号令", kind: "buff", range: 2, buff: { atk: 1.35, def: 1 }, turns: 3, cooldown: 8, desc: "自分と 2 マス以内の味方の攻撃を 3 ターン 1.35 倍にする。ぬし専用" } },
      desc: "月桂樹を編んだ冠を頂く白い獅子。列の先で白い胸を張り、すぐ後ろの仲間の足音に合わせて吠える。",
    },
    {
      species: { id: "taiyouba", name: "タイヨウバ", lineage: "bird", talent: "sunRush",
        base: { hp: 13, atk: 8, def: 3, spd: 8, luk: 5 }, growth: { hp: 2.5, atk: 1.4, def: 0.6, spd: 0.7, luk: 0.5 }, recruitRate: 0.15, exp: 6 },
      role: "attacker", learn: [{ id: "glintshot", level: 2 }, { id: "windblade", level: 5 }], trick: { id: "divebomb", level: 4 },
      nushi: { element: "light", skill: { id: "nTaiyouba", name: "日輪の急降下", kind: "ranged", leap: true, range: 4, power: 1.75, cooldown: 6, desc: "4 マス先まで飛び込み、日輪で打つ（攻撃 ×1.75）。ぬし専用" } },
      desc: "背中の光輪が翼とは反対に回る白い鳥。翼を折りたたんで日輪をくぐると、光の筋を二本残す。",
    },
    {
      species: { id: "uminouma", name: "ウミノウマ", lineage: "water", talent: "waveVeil",
        base: { hp: 19, atk: 5, def: 8, spd: 5, luk: 4 }, growth: { hp: 3.4, atk: 0.9, def: 1.4, spd: 0.5, luk: 0.4 }, recruitRate: 0.15, exp: 6 },
      role: "tank", learn: [{ id: "torrent", level: 2 }, { id: "silverward", level: 5 }], trick: { id: "chillwave", level: 4 },
      nushi: { element: "water", skill: { id: "nUminouma", name: "白波の垣", kind: "buff", range: 2, buff: { atk: 1, def: 1.6 }, turns: 4, cooldown: 8, desc: "自分と 2 マス以内の味方の防御を 4 ターン 1.6 倍にする。ぬし専用" } },
      desc: "砕けた波をたてがみにして走る海の馬。後ろから寄せた波で、ひとつ前の仲間を包み込む。",
    },
    {
      species: { id: "dairiseki", name: "ダイリセキ", lineage: "stone", talent: "marbleStand",
        base: { hp: 20, atk: 6, def: 9, spd: 2, luk: 3 }, growth: { hp: 3.4, atk: 1.0, def: 1.4, spd: 0.3, luk: 0.3 }, recruitRate: 0.14, exp: 6 },
      role: "tank", learn: [{ id: "shell", level: 2 }, { id: "bulwark", level: 5 }], trick: { id: "tremor", level: 4 },
      nushi: { element: "earth", skill: { id: "nDairiseki", name: "柱の踏み鳴らし", kind: "area", power: 1.5, cooldown: 6, desc: "台座を打ちつけて周りの敵すべてを打つ（攻撃 ×1.5）。ぬし専用" } },
      desc: "古い神殿から歩き出した大理石の柱。足をそろえると台座の継ぎ目が閉じ、床に据えられた柱のようになる。",
    },
    {
      species: { id: "olivemori", name: "オリーブモリ", lineage: "plant", talent: "oliveGift",
        base: { hp: 16, atk: 5, def: 5, spd: 5, luk: 8 }, growth: { hp: 3.0, atk: 0.9, def: 0.9, spd: 0.5, luk: 0.7 }, recruitRate: 0.17, exp: 6 },
      role: "support", learn: [{ id: "soothe", level: 2 }, { id: "vines", level: 5 }], trick: { id: "rootdrain", level: 4 },
      nushi: { element: "leaf", skill: { id: "nOlivemori", name: "銀葉のしずく", kind: "heal", range: 2, all: true, power: 0.24, cooldown: 8, desc: "自分と 2 マス以内の味方の HP を最大の 24% 回復する。ぬし専用" } },
      desc: "銀葉のオリーブを枝ごと背負う小さな精。傷を負った仲間の歩幅に合わせ、枝から一滴ずつ油を落とす。",
    },
    {
      species: { id: "tategoto", name: "タテゴト", lineage: "machine", talent: "lyreBeat",
        base: { hp: 14, atk: 5, def: 5, spd: 6, luk: 7 }, growth: { hp: 2.7, atk: 0.9, def: 0.9, spd: 0.6, luk: 0.6 }, recruitRate: 0.17, exp: 6 },
      role: "support", learn: [{ id: "glintshot", level: 2 }, { id: "silverward", level: 5 }], trick: { id: "railspike", level: 4 },
      nushi: { element: "sound", skill: { id: "nTategoto", name: "金弦の残響", kind: "ranged", range: 4, pierce: true, power: 1.4, cooldown: 6, desc: "まっすぐ 4 マス先まで、並んだ敵すべてを音で打つ（攻撃 ×1.4）。ぬし専用" } },
      desc: "白い共鳴胴に金の弦を張った、二本脚の竪琴。前を行く仲間の息継ぎに合わせて弦を弾く。",
    },
    {
      species: { id: "yorunofukuro", name: "ヨルノフクロ", lineage: "bird", talent: "nightGuide",
        base: { hp: 14, atk: 5, def: 4, spd: 7, luk: 7 }, growth: { hp: 2.6, atk: 0.9, def: 0.7, spd: 0.7, luk: 0.7 }, recruitRate: 0.17, exp: 6 },
      role: "support", learn: [{ id: "glintshot", level: 2 }, { id: "perfume", level: 5 }], trick: { id: "gustwing", level: 4 },
      nushi: { element: "dark", skill: { id: "nYorunofukuro", name: "夜羽の星砂", kind: "status", ail: "haze", range: 3, turns: 4, cooldown: 7, desc: "3 マス以内の敵 1 体の目を 4 ターンかすませる。ぬし専用" } },
      desc: "夜空の星を羽根の裏に隠す梟。灯りの乏しい階では、前の仲間の狙い先へ翼の星をひとつ向ける。",
    },
    {
      species: { id: "hoshinoishi", name: "ホシノイシ", lineage: "stone", talent: "starLink",
        base: { hp: 17, atk: 5, def: 6, spd: 4, luk: 8 }, growth: { hp: 3.0, atk: 0.9, def: 1.0, spd: 0.4, luk: 0.7 }, recruitRate: 0.16, exp: 6 },
      role: "support", learn: [{ id: "glintshot", level: 2 }, { id: "nightdance", level: 5 }], trick: { id: "shadowhand", level: 4 },
      nushi: { element: "light", skill: { id: "nHoshinoishi", name: "星座の結び", kind: "buff", range: 2, buff: { atk: 1.2, def: 1.3 }, turns: 4, cooldown: 8, desc: "自分と 2 マス以内の味方の攻撃を 4 ターン 1.2 倍、防御を 1.3 倍にする。ぬし専用" } },
      desc: "星座が金の線で刻まれた、深い藍色の石板。前後の仲間がそろうと、彫られた線が両端までつながる。",
    },
    {
      species: { id: "mefunoinu", name: "メイフノイヌ", lineage: "spirit", talent: "graveWatch",
        base: { hp: 16, atk: 8, def: 5, spd: 6, luk: 4 }, growth: { hp: 2.8, atk: 1.5, def: 0.8, spd: 0.6, luk: 0.4 }, recruitRate: 0.15, exp: 6 },
      role: "attacker", learn: [{ id: "pounce", level: 2 }, { id: "soulbite", level: 5 }], trick: { id: "finisher", level: 4 },
      nushi: { element: "dark", skill: { id: "nMefunoinu", name: "門鍵の牙", kind: "strike", power: 1.8, pierceDef: 0.2, cooldown: 5, desc: "隣の敵を噛み（攻撃 ×1.8）、防御の 20% を無視する。ぬし専用" } },
      desc: "黒い身体に青銅の門鍵を下げた冥府の番犬。倒れた仲間の墓のそばで、帰る足音がするまで番をする。",
    },
    {
      species: { id: "akatsukiten", name: "アカツキテン", lineage: "demon", talent: "dawnOath",
        base: { hp: 14, atk: 9, def: 3, spd: 6, luk: 5 }, growth: { hp: 2.6, atk: 1.5, def: 0.6, spd: 0.6, luk: 0.5 }, recruitRate: 0.14, exp: 6 },
      role: "attacker", learn: [{ id: "dawnwing", level: 2 }, { id: "rockbreak", level: 5 }], trick: { id: "hexclaw", level: 4 },
      nushi: { element: "fire", skill: { id: "nAkatsukiten", name: "朝焼けの王冠", kind: "ranged", range: 4, power: 1.65, grudge: 1.3, cooldown: 6, desc: "まっすぐ 4 マス先までの敵を打つ（攻撃 ×1.65）。自分の HP が半分以下なら威力が 1.3 倍。ぬし専用" } },
      desc: "金の冠をかぶり、朝焼け色の翼を引きずる悪魔。傷を負うと前の二体の足音を数え、翼の先まで火を通す。",
    },
  ],
};
