// スキル（GD 16 章）: 名前・効果・数値・種族ごとの習得候補。スキルを足すときは SKILLS に 1 件、覚えさせる種族の LEARNSETS に 1 行足す。

import { NEW_LEARNSETS, NEW_SKILLS } from "./skills2.js";
import { TRICK_LEARNERS, TRICK_SKILLS } from "./skills3.js";
import { ALLY_SKILLS } from "./ally-skills.js";
import { HERO_ONLY_SKILLS } from "./heroes.js";
import { eliteSkills } from "./elites.js";
import { BOSS_ALLY_LEARNSETS, BOSS_ALLY_SKILLS } from "./boss-allies.js";

/**
 * @typedef {"strike" | "ranged" | "area" | "heal" | "buff" | "status" | "cure" | "hex" | "partyHeal" | "summon" | "daunt" | "dash" | "swap" | "incite"} SkillKind
 * partyHeal・summon・daunt・dash・swap・incite は主人公専用（GD 21・47 章。使い方は core/hero-skills.js）
 * @typedef {"sleep" | "poison" | "bind" | "enchant" | "haze" | "burn"} Ailment 眠り（動けない。攻撃を受けると起きる）・毒（毎ターン HP が減る）・足止め（動けないが攻撃はできる）・魅了（敵と味方を間違える）・かすみ（通常の攻撃が当たりにくい。GD 83 章）・炎上（毎ターン HP が減り、受けるダメージが増える。GD 262 章）
 * @typedef {SkillBase & import("./skill-roles.js").RoleFields} Skill 役割の項目（bump・pincer・brace・versus・trade・foeTurns・forAlly）は skill-roles.js
 * @typedef {object} SkillBase
 * @property {string} id
 * @property {string} name
 * @property {SkillKind} kind strike 隣の敵 / ranged 直線 2〜range マス先の敵（味方越しにも届く）/ area 周囲 8 マスの敵すべて / heal 自分か range 以内の味方 / buff 自分と range 以内の味方 / status range 以内の見えている敵 /
 *   cure 状態異常の自分か range 以内の味方を治す（power があれば回復も） / hex range 以内の見えている敵の能力を weaken の倍率で turns ターン下げる（GD 157 章） /
 *   partyHeal 自分と仲間全員を回復 / summon range より離れた仲間をそばへ呼ぶ / daunt range 以内の見えている敵すべてを状態異常に / swap range 以内の仲間 1 体と場所を入れ替える / incite range 以内の敵 1 体を、仲間に優先して狙わせる
 * @property {number} cooldown 使ってから再び使えるまでのターン数
 * @property {string} desc 説明（ステータス画面・調べる）
 * @property {number} [power] 攻撃は攻撃力の倍率、回復は最大 HP に対する割合
 * @property {number} [hitRate] 攻撃の命中率（省略は COMBAT.hitRate。GD 112 章）
 * @property {number} [range] 届く距離（マス）
 * @property {{ atk: number, def: number }} [buff] 能力アップの倍率
 * @property {Ailment} [ail] 状態異常の種類（strike に付けると、当たった相手にかかる）
 * @property {number} [burnUp] 炎上の技を 1 回使うごとに上がる段階（無ければ 1。残りターンはいつも BURN.turns。GD 262 章）
 * @property {{ rate: number, spread: number }} [detonate] 当たると相手の炎上を使い切る（攻撃）。威力に 1 段階ごと rate を足し、燃えていれば隣の敵の炎上を spread 上げる（GD 262 章）
 * @property {boolean} [stoke] もう燃えている敵だけに使える（炎上の status。GD 262 章）
 * @property {boolean} [stagger] 当たった敵はひるみ、そのターンは何もできない（主人公が使う攻撃。GD 144 章）
 * @property {boolean} [pinned] 足止め中か眠っている敵には必ず当たる（味方が使ったときだけ。GD 137 章）
 * @property {Ailment | readonly Ailment[]} [prey] 相手がこの状態異常（並べればどれか）のとき、ダメージが COMBO.rate 倍になる（味方が使ったときだけ。GD 133 章）
 * @property {number} [drain] 与えたダメージのこの割合だけ使った者の HP を回復（攻撃）
 * @property {number} [push] 当たった相手をこのマス数まで押し飛ばす（攻撃。中ボス・大ボスは動かない）
 * @property {boolean} [pierce] 直線上の敵すべてに当たる（ranged）
 * @property {number} [hits] 続けて打つ回数（1 回ずつ命中を決める。ここから weaken まで GD 117 章）
 * @property {number} [pierceDef] 相手の防御のこの割合を無視する（攻撃。ここから spread まで GD 163 章）
 * @property {number} [reach] 2 マス以上離れた相手に、1 マスごとに威力へ足す割合（ranged）
 * @property {boolean} [all] range 以内の相手すべてに効く（status・hex・heal。無ければ 1 体だけ）
 * @property {boolean} [spread] 相手の隣の敵 1 体にも広がる（status）
 * @property {number} [finish] 相手の HP が半分以下のときに威力へ掛ける倍率
 * @property {number} [grudge] 自分の HP が半分以下のときに威力へ掛ける倍率
 * @property {number} [recoil] 与えたダメージのこの割合を自分も受ける（HP 1 で止まる）
 * @property {boolean} [leap] 相手のそばへ飛び込んでから打つ（ranged）
 * @property {number} [retreat] 打ったあと、相手から離れる向きへ下がるマス数
 * @property {number} [pull] 当たった相手を、このマス数まで自分のほうへ引き寄せる（中ボス・大ボスは動かない）
 * @property {{ atk: number, def: number }} [weaken] 当たった相手の能力を turns ターン下げる倍率
 * @property {boolean} [cure] 状態異常も治す（partyHeal）
 * @property {number} [ward] 使ったあと、自分と仲間全員が状態異常にかからないターン数（使ったターンは数えない。partyHeal。GD 264 章）
 * @property {number} [turns] 能力アップ・状態異常の続くターン数
 * @property {number} [strongTurns] 中ボス・大ボスにかかる状態異常のターン数（無ければ turns の半分。GD 262 章）
 * @property {number} [stepIn] まっすぐこのマス数以内の敵へ、手前のマスまで詰めてから打つ（主人公の strike。GD 249 章）
 * @property {number} [alone] 仲間が 1 体もいないときに、自分が移れるマス数（swap。GD 249 章）
 * @property {number} [incite] けしかけた敵へ、仲間が与えるダメージに足す割合（incite。GD 249 章）
 * @property {boolean} [heroOnly] 主人公の専用技（最初から覚え、忘れられず、候補に出ない。GD 249 章）
 * @property {import("./hero-arts.js").ArtRule} [art] 主人公の大技の効き方（枠に入らない。GD 249.5）
 * @property {boolean} [steady] クールタイムが装備やパッシブで縮まない（状態異常をかけ続けられないように。GD 97 章）
 */

/** @type {readonly Readonly<Skill>[]} */
const PLAIN_SKILLS = /** @type {Skill[]} */ ([
  { id: "rockbreak", name: "岩くだき", kind: "strike", power: 1.6, cooldown: 4, desc: "隣の敵へ力をためた一撃（攻撃 ×1.6）" },
  { id: "mochislam", name: "もち落とし", kind: "strike", power: 1.3, weaken: { atk: 0.8, def: 1 }, turns: 2, cooldown: 3, desc: "隣の敵へ重たい体を落とし（攻撃 ×1.3）、攻撃を 2 ターン 0.8 倍に下げる。ワカレモチ専用" },
  { id: "toll", name: "しばり鐘", kind: "status", ail: "bind", range: 3, turns: 2, forAlly: { range: 2, all: true, turns: 1 }, cooldown: 6, desc: "2 マス以内の敵すべてを鐘の音で 1 ターン足止めする（敵が使うと 3 マス以内の敵 1 体を 2 ターン）。ヨビガネ専用" },
  { id: "shadebolt", name: "影の矢", kind: "ranged", power: 1.0, range: 4, cooldown: 2, desc: "まっすぐ 4 マス先までの敵を射る（攻撃 ×1.0）。ユラギ専用" },
  { id: "silkbind", name: "糸しばり", kind: "status", ail: "bind", range: 3, turns: 2, cooldown: 5, desc: "3 マス以内の敵 1 体に糸を吐き、2 ターン足を止める。イトマキグモ専用" },
  { id: "lidbite", name: "ふた噛み", kind: "strike", power: 1.3, pincer: 1.8, cooldown: 3, desc: "隣の敵をふたで挟む（攻撃 ×1.3）。相手の反対側に味方がいれば ×1.8。ツヅラバケ専用" },
  { id: "mirrorbeam", name: "鏡の光", kind: "ranged", power: 1.0, range: 4, weaken: { atk: 1, def: 0.8 }, turns: 2, cooldown: 3, desc: "まっすぐ 4 マス先までの敵へ光を返し（攻撃 ×1.0）、防御を 2 ターン 0.8 倍に下げる。ウツシミ専用" },
  { id: "shellpress", name: "甲羅おし", kind: "strike", power: 1.2, brace: { buff: { atk: 1, def: 1.3 }, range: 1, turns: 2 }, cooldown: 3, desc: "隣の敵を甲羅で押し（攻撃 ×1.2）、自分と隣の味方の防御を 2 ターン 1.3 倍。マルノミガメ専用" },
  { id: "pollen", name: "花粉まき", kind: "status", ail: "sleep", range: 2, turns: 2, cooldown: 7, desc: "2 マス以内の敵 1 体を 2 ターン眠らせる。ハナモリ専用" },
  { id: "dustup", name: "土けむり", kind: "area", power: 0.8, ail: "haze", turns: 2, cooldown: 4, desc: "周りの敵すべてに土を浴びせ（攻撃 ×0.8）、2 ターンかすみにする。アシモグリ専用" },
  { id: "shadowpin", name: "影ぬい針", kind: "ranged", power: 1.0, range: 3, cooldown: 3, desc: "まっすぐ 3 マス先までの敵へ影の針を飛ばす（攻撃 ×1.0）。フタツカゲ専用" },
  { id: "hammer", name: "鎚打ち", kind: "strike", power: 1.2, pierceDef: 1, cooldown: 3, desc: "隣の敵を鎚で打つ（攻撃 ×1.2）。相手の防御を無視する。タメヅチ専用" },
  { id: "stringpull", name: "糸たぐり", kind: "status", ail: "bind", range: 3, turns: 1, foeTurns: 2, pull: 1, cooldown: 6, desc: "3 マス以内の敵 1 体を糸で 1 ターン足止めし、1 マス引き寄せる（中ボス・ボスは動かない）。アヤツリコ専用" },
  { id: "bellybump", name: "腹打ち", kind: "strike", power: 1.2, push: 1, bump: 2, cooldown: 3, desc: "隣の敵を 1 マスはじく（攻撃 ×1.2）。ぶつかると 2 ターン足止め。中ボス・ボスは動かない。ハラツヅミ専用" },
  { id: "strawsweep", name: "わら払い", kind: "area", power: 0.8, push: 1, bump: 2, cooldown: 4, desc: "周りの敵すべてを 1 マス払う（攻撃 ×0.8）。ぶつかると 2 ターン足止め。中ボス・ボスは動かない。カカシガマ専用" },
  { id: "maskcurse", name: "面の呪い", kind: "ranged", power: 0.9, range: 4, cooldown: 3, desc: "まっすぐ 4 マス先までの敵をにらみつける（攻撃 ×0.9）。オモテガエ専用" },
  { id: "cardthrow", name: "からくり札", kind: "ranged", power: 1.0, range: 4, trade: { threat: 1, range: 1 }, cooldown: 3, desc: "まっすぐ 4 マス先までの敵へ札を飛ばす（攻撃 ×1.0）。敵が隣にいれば、自分より元気な隣の味方と入れ替わる。イレカワリ専用" },
  { id: "needle", name: "飛び針", kind: "ranged", power: 0.9, range: 3, hitRate: 1, cooldown: 3, desc: "まっすぐ 3 マス先までの敵を撃つ（攻撃 ×0.9）。必ず当たる。味方越しにも届く" },
  { id: "sparks", name: "火の粉まき", kind: "ranged", power: 1.2, range: 2, ail: "burn", cooldown: 3, desc: "まっすぐ 2 マス先の敵に熱い粉を浴びせる（攻撃 ×1.2）。当たると炎上 +1。味方越しにも届く" },
  { id: "whirl", name: "つむじ払い", kind: "area", power: 1.0, cooldown: 4, desc: "周りの敵すべてを払う（攻撃 ×1.0）" },
  { id: "soothe", name: "いやしの息", kind: "heal", power: 0.35, range: 2, cooldown: 6, desc: "自分か 2 マス以内の味方の HP を最大の 35% 回復" },
  { id: "rally", name: "たけり声", kind: "buff", buff: { atk: 1.5, def: 1 }, range: 2, turns: 3, cooldown: 8, desc: "自分と 2 マス以内の味方の攻撃を 3 ターンだけ 1.5 倍" },
  { id: "shell", name: "甲羅がため", kind: "buff", buff: { atk: 1, def: 1.5 }, range: 0, turns: 5, cooldown: 8, desc: "自分の防御を 5 ターン 1.5 倍" },
  { id: "drowse", name: "まどろみ粉", kind: "status", ail: "sleep", range: 2, turns: 3, cooldown: 7, desc: "2 マス以内の敵 1 体を 3 ターン眠らせる（攻撃を受けると起きる）" },
  { id: "venom", name: "にじみ毒", kind: "status", ail: "poison", range: 1, turns: 5, cooldown: 5, desc: "隣の敵を 5 ターン毒にする（毎ターン HP が減る）" },
  { id: "vines", name: "つる縛り", kind: "status", ail: "bind", range: 2, turns: 3, cooldown: 6, desc: "2 マス以内の敵 1 体の足を 3 ターン止める（攻撃はできる）" },
  { id: "glintshot", name: "きらめき撃ち", kind: "ranged", power: 0.8, range: 4, cooldown: 2, desc: "まっすぐ 4 マス先までの敵へ光を放つ（攻撃 ×0.8）。味方越しにも届く" },
  { id: "icicle", name: "つらら飛ばし", kind: "ranged", power: 1.0, range: 3, prey: "bind", cooldown: 2, desc: "まっすぐ 3 マス先までの敵へつららを飛ばす（攻撃 ×1.0）。味方が使うと、足止め中の敵にはダメージ 1.5 倍。味方越しにも届く" },
  { id: "frostfang", name: "しもがみ", kind: "status", ail: "bind", range: 1, turns: 2, cooldown: 5, desc: "隣の敵にかみつき、冷たさで 2 ターン足を止める（攻撃はできる）" },
  { id: "thornshot", name: "棘の実とばし", kind: "ranged", power: 0.9, range: 3, prey: "poison", cooldown: 2, desc: "まっすぐ 3 マス先までの敵へ棘の実を飛ばす（攻撃 ×0.9）。味方が使うと、毒の敵にはダメージ 1.5 倍。味方越しにも届く" },
  { id: "dewshot", name: "露はじき", kind: "ranged", power: 0.8, range: 3, weaken: { atk: 0.9, def: 1 }, turns: 2, cooldown: 2, desc: "まっすぐ 3 マス先までの敵へ露の玉をはじき（攻撃 ×0.8）、攻撃を 2 ターン 0.9 倍に下げる。味方越しにも届く" },
  { id: "bonethrow", name: "骨とばし", kind: "ranged", power: 0.9, range: 3, finish: 1.5, cooldown: 2, desc: "まっすぐ 3 マス先までの敵へ骨を投げる（攻撃 ×0.9）。相手の HP が半分以下なら威力が 1.5 倍。味方越しにも届く" },
  { id: "torrent", name: "うず潮", kind: "strike", power: 1.2, push: 2, cooldown: 4, desc: "隣の敵に渦をぶつけ、2 マスまで押し流す（攻撃 ×1.2）。中ボス・ボスは動かない" },
  { id: "drill", name: "ドリル突き", kind: "strike", power: 1.4, pierceDef: 0.5, cooldown: 4, desc: "隣の敵を回るドリルで突く（攻撃 ×1.4）。相手の防御を半分無視する" },
  { id: "heatray", name: "熱線", kind: "ranged", power: 1.0, range: 4, versus: { ail: "burn", power: 1.3 }, cooldown: 3, desc: "まっすぐ 4 マス先までの敵を熱い光で焼く（攻撃 ×1.0）。炎上中の敵には ×1.3。味方越しにも届く" },
  { id: "repair", name: "つぎはぎ修理", kind: "heal", power: 0.3, range: 2, cooldown: 5, desc: "自分か 2 マス以内の味方の HP を最大の 30% 回復" },
  { id: "steam", name: "蒸気ふき", kind: "area", power: 0.9, ail: "haze", turns: 2, cooldown: 5, desc: "周りの敵すべてに熱い蒸気を吹きつけ（攻撃 ×0.9）、2 ターンかすみにする（通常の攻撃が当たりにくい）" },
  { id: "zap", name: "しびれ放電", kind: "status", ail: "bind", range: 2, turns: 2, spread: true, cooldown: 6, desc: "2 マス以内の敵 1 体と、その隣の敵 1 体をしびれさせ、2 ターン足を止める（攻撃はできる）" },
  // ぬし専用の特技（GD 32 章。data/nushi.js の NUSHI_SKILLS）
  { id: "nMokori", name: "ふわもこ大回転", kind: "area", power: 1.3, cooldown: 4, desc: "周りの敵すべてを転がって払う（攻撃 ×1.3）。ぬし専用" },
  { id: "nTsunousa", name: "大角突き", kind: "strike", power: 2.2, cooldown: 3, desc: "隣の敵を大きな角で突き上げる（攻撃 ×2.2）。ぬし専用" },
  { id: "nKaratoge", name: "千棘の甲羅", kind: "buff", buff: { atk: 1, def: 2 }, range: 0, turns: 6, cooldown: 8, desc: "自分の防御を 6 ターン 2 倍。ぬし専用" },
  { id: "nHibachi", name: "業火の羽音", kind: "ranged", power: 1.6, range: 4, ail: "burn", cooldown: 3, desc: "まっすぐ 4 マス先までの敵を焼く（攻撃 ×1.6）。当たると炎上 +1。ぬし専用" },
  { id: "nTsuchikure", name: "大地ゆすり", kind: "area", power: 1.2, cooldown: 4, desc: "周りの敵すべてを揺さぶる（攻撃 ×1.2）。ぬし専用" },
  { id: "nKazekiri", name: "真空の刃", kind: "ranged", power: 1.8, range: 5, cooldown: 3, desc: "まっすぐ 5 マス先までの敵を風の刃で裂く（攻撃 ×1.8）。ぬし専用" },
  { id: "nNemuritake", name: "深い眠りの胞子", kind: "status", ail: "sleep", range: 3, turns: 4, cooldown: 7, desc: "3 マス以内の敵 1 体を 4 ターン眠らせる。ぬし専用" },
  { id: "nTsutamaki", name: "千年ツタ", kind: "status", ail: "bind", range: 3, turns: 4, cooldown: 6, desc: "3 マス以内の敵 1 体の足を 4 ターン止める。ぬし専用" },
  { id: "nPotari", name: "大波", kind: "area", power: 1.1, cooldown: 4, desc: "周りの敵すべてを波で押し流す（攻撃 ×1.1）。ぬし専用" },
  { id: "nKaimoguri", name: "真珠の鎧", kind: "buff", buff: { atk: 1, def: 2 }, range: 0, turns: 6, cooldown: 8, desc: "自分の防御を 6 ターン 2 倍。ぬし専用" },
  { id: "nTogemi", name: "棘の嵐", kind: "area", power: 1.3, cooldown: 4, desc: "周りの敵すべてに棘を浴びせる（攻撃 ×1.3）。ぬし専用" },
  { id: "nKirabane", name: "極光の矢", kind: "ranged", power: 1.6, range: 5, cooldown: 2, desc: "まっすぐ 5 マス先までの敵を光で射る（攻撃 ×1.6）。ぬし専用" },
  { id: "nKageboushi", name: "影縫い", kind: "status", ail: "bind", range: 2, turns: 3, cooldown: 5, desc: "2 マス以内の敵 1 体の影を縫いとめ、3 ターン足を止める。ぬし専用" },
  { id: "nYakeiwa", name: "噴火", kind: "area", power: 1.5, ail: "burn", cooldown: 5, desc: "周りの敵すべてを溶岩で焼く（攻撃 ×1.5）。当たると炎上 +1。ぬし専用" },
  { id: "nHitodamari", name: "鬼火の群れ", kind: "ranged", power: 1.5, range: 4, ail: "burn", cooldown: 3, desc: "まっすぐ 4 マス先までの敵へ鬼火を飛ばす（攻撃 ×1.5）。当たると炎上 +1。ぬし専用" },
  { id: "nHyougaeru", name: "氷河の舌", kind: "ranged", power: 1.7, range: 4, cooldown: 3, desc: "まっすぐ 4 マス先までの敵を凍る舌で打つ（攻撃 ×1.7）。ぬし専用" },
  { id: "nYukifukuro", name: "吹雪の羽", kind: "status", ail: "sleep", range: 2, turns: 3, cooldown: 6, desc: "2 マス以内の敵 1 体を吹雪で 3 ターン凍えさせる（動けない。攻撃を受けると動ける）。ぬし専用" },
  { id: "nShimonoke", name: "永久凍土の牙", kind: "strike", power: 2.0, cooldown: 3, desc: "隣の敵に凍てつく牙を立てる（攻撃 ×2.0）。ぬし専用" },
  { id: "nKarayoroi", name: "亡者の大太刀", kind: "strike", power: 2.3, cooldown: 3, desc: "隣の敵を大太刀で斬る（攻撃 ×2.3）。ぬし専用" },
  { id: "nYorubasa", name: "夜の宴", kind: "buff", buff: { atk: 1.6, def: 1 }, range: 2, turns: 5, cooldown: 8, desc: "自分と 2 マス以内の味方の攻撃を 5 ターン 1.6 倍。ぬし専用" },
  { id: "nNehori", name: "根こそぎ", kind: "area", power: 1.2, cooldown: 4, desc: "周りの敵すべてを大きな爪で掘り返す（攻撃 ×1.2）。ぬし専用" },
  { id: "nNeishi", name: "根の恵み", kind: "heal", power: 0.5, range: 2, cooldown: 7, desc: "根から力を吸い上げ、自分か 2 マス以内の味方の HP を最大の 50% 回復。ぬし専用" },
  { id: "nShidagakure", name: "太古の胞子", kind: "status", ail: "poison", range: 3, turns: 8, cooldown: 7, desc: "3 マス以内の敵 1 体を 8 ターン毒にする。ぬし専用" },
  { id: "nTsuyukurage", name: "朝露の矢", kind: "ranged", power: 1.5, range: 5, cooldown: 2, desc: "まっすぐ 5 マス先までの敵へ光る露を放つ（攻撃 ×1.5）。ぬし専用" },
  { id: "nSunamori", name: "砂の大落とし", kind: "strike", power: 2.4, cooldown: 4, desc: "隣の敵へ砂の塊を落とす（攻撃 ×2.4）。ぬし専用" },
  { id: "nKarehane", name: "枯れ枝の渦", kind: "area", power: 1.4, cooldown: 4, desc: "周りの敵すべてを枝の羽で切り裂く（攻撃 ×1.4）。ぬし専用" },
  { id: "nKokehiyo", name: "苔むす子守歌", kind: "status", ail: "sleep", range: 3, turns: 3, cooldown: 6, desc: "3 マス以内の敵 1 体を歌で 3 ターン眠らせる。ぬし専用" },
  { id: "nTomoshimushi", name: "満天の灯り", kind: "heal", power: 0.6, range: 3, cooldown: 7, desc: "自分か 3 マス以内の味方の HP を最大の 60% 回復。ぬし専用" },
  { id: "nDorome", name: "底なし沼", kind: "status", ail: "bind", range: 3, turns: 4, cooldown: 7, desc: "3 マス以内の敵 1 体を泥に沈め、4 ターン足を止める。ぬし専用" },
  { id: "nHarisui", name: "水晶の針山", kind: "area", power: 1.3, cooldown: 4, desc: "周りの敵すべてを水晶の針で突く（攻撃 ×1.3）。ぬし専用" },
  { id: "nSunabasami", name: "大あごの処刑", kind: "strike", power: 2.0, drain: 0.5, cooldown: 4, desc: "隣の敵を大あごではさみ、与えたダメージの半分だけ回復（攻撃 ×2.0）。ぬし専用" },
  { id: "nHomurao", name: "九重の炎", kind: "ranged", power: 1.7, range: 4, ail: "burn", cooldown: 3, desc: "まっすぐ 4 マス先までの敵へ炎の尾を放つ（攻撃 ×1.7）。当たると炎上 +1。ぬし専用" },
  { id: "nUzuhebi", name: "大渦巻き", kind: "strike", power: 1.8, push: 4, cooldown: 4, desc: "隣の敵を大渦で打ち、4 マスまで押し流す（攻撃 ×1.8）。中ボス・ボスは動かない。ぬし専用" },
  { id: "nHonekatari", name: "千の骨の雨", kind: "ranged", power: 1.6, range: 5, cooldown: 3, desc: "まっすぐ 5 マス先までの敵へ骨を降らせる（攻撃 ×1.6）。ぬし専用" },
  { id: "nKuchibana", name: "底なしの食欲", kind: "strike", power: 1.8, drain: 1, cooldown: 4, desc: "隣の敵にかぶりつき、与えたダメージと同じだけ回復（攻撃 ×1.8）。ぬし専用" },
  { id: "nRouzuka", name: "百年の炎", kind: "area", power: 1.5, ail: "burn", cooldown: 5, desc: "周りの敵すべてを燃えさかる炎で包む（攻撃 ×1.5）。当たると炎上 +1。ぬし専用" },
  { id: "nNejimaru", name: "ぜんまい全開", kind: "buff", buff: { atk: 1.5, def: 1.2 }, range: 2, turns: 5, cooldown: 8, desc: "自分と 2 マス以内の味方の攻撃を 5 ターン 1.5 倍、防御を 1.2 倍。ぬし専用" },
  { id: "nHorikarakuri", name: "岩盤貫通", kind: "strike", power: 2.4, cooldown: 4, desc: "隣の敵を全力のドリルで貫く（攻撃 ×2.4）。ぬし専用" },
  { id: "nNaoshigani", name: "総点検", kind: "heal", power: 0.7, range: 2, cooldown: 7, desc: "自分か 2 マス以内の味方の HP を最大の 70% 回復。ぬし専用" },
  { id: "nMiharime", name: "殲滅の眼光", kind: "ranged", power: 1.7, range: 5, cooldown: 3, desc: "まっすぐ 5 マス先までの敵を太い熱線で焼く（攻撃 ×1.7）。ぬし専用" },
  { id: "nTetsumori", name: "炉心解放", kind: "area", power: 1.6, ail: "burn", cooldown: 5, desc: "周りの敵すべてを胸の炉の熱で焼く（攻撃 ×1.6）。当たると炎上 +1。ぬし専用" },
  ...NEW_SKILLS,
  ...TRICK_SKILLS, // GD 75 章
  ...Object.values(ALLY_SKILLS).flat(),
  ...BOSS_ALLY_SKILLS, // GD 183 章
  ...HERO_ONLY_SKILLS, // GD 249 章
  // 主人公専用（GD 21 章）
  { id: "kinship", name: "絆の灯", kind: "partyHeal", power: 0.2, cooldown: 10, desc: "自分と仲間全員の HP を最大の 20% 回復" },
  { id: "beckon", name: "呼び寄せの合図", kind: "summon", range: 2, cooldown: 8, desc: "2 マスより離れた仲間を、すぐそばへ呼び寄せる" },
  { id: "glare", name: "にらみ据え", kind: "daunt", ail: "sleep", range: 1, turns: 2, strongTurns: 1, cooldown: 8, steady: true, desc: "周りの敵すべてを 2 ターン眠らせる（攻撃を受けると起きるが、その一撃はダメージ 1.5 倍。中ボス・ボスは 1 ターン）。クールタイムは縮まない" },
  // GD 47 章で足した主人公用のスキル
  { id: "shadowstep", name: "影渡り", kind: "dash", range: 3, cooldown: 6, desc: "選んだ向きへ 3 マスまで跳ぶ。敵も仲間も飛び越え、足止め中でも使える" },
  { id: "shove", name: "突き飛ばし", kind: "strike", power: 1.0, push: 3, cooldown: 4, desc: "隣の敵を打って 3 マスまで押し飛ばす（攻撃 ×1.0）。中ボスは 2 マス、大ボスは 1 マスまで" },
  { id: "venomdrop", name: "毒しずく", kind: "status", ail: "poison", range: 4, turns: 6, cooldown: 5, desc: "まっすぐ 4 マス先までの敵を 6 ターン毒にする" },
  { id: "leechfang", name: "命すすり", kind: "strike", power: 1.2, drain: 0.5, cooldown: 5, desc: "隣の敵を打ち、与えたダメージの半分だけ自分の HP を回復（攻撃 ×1.2）" },
  { id: "windblade", name: "風きり刃", kind: "ranged", power: 1.1, range: 5, cooldown: 3, desc: "まっすぐ 5 マス先までの敵を風の刃で切る（攻撃 ×1.1）。味方越しにも届く" },
  { id: "firering", name: "火の輪", kind: "area", power: 0.9, range: 2, ail: "burn", cooldown: 5, desc: "2 マス以内の敵すべてを炎で焼く（攻撃 ×0.9）。当たると炎上 +1" },
  // 炎上の技（GD 262 章）。あおぎ火は仲間と敵が使う
  { id: "flamethrust", name: "焔突き", kind: "strike", power: 1.2, ail: "burn", burnUp: 2, cooldown: 8, steady: true, desc: "隣の敵を燃える切っ先で突く（攻撃 ×1.2）。当たると炎上 +2。クールタイムは縮まない" },
  { id: "detonate", name: "爆炎", kind: "strike", power: 1.2, detonate: { rate: 0.6, spread: 1 }, cooldown: 6, desc: "隣の敵を打ち（攻撃 ×1.2）、相手の炎上を使い切って爆発させる。炎上 1 段階ごとに威力 +60%、燃えていれば隣の敵も炎上 +1" },
  { id: "fanflame", name: "あおぎ火", kind: "status", ail: "burn", stoke: true, range: 3, cooldown: 6, desc: "3 マス以内の、燃えている敵 1 体の火をあおぎ、炎上 +1。燃えていない敵には使えない" },
  { id: "bulwark", name: "守りの陣", kind: "buff", buff: { atk: 1, def: 1.4 }, range: 3, turns: 5, cooldown: 9, desc: "自分と 3 マス以内の味方の防御を 5 ターン 1.4 倍" },
  { id: "allout", name: "渾身の一撃", kind: "strike", power: 2.5, hitRate: 0.8, pinned: true, cooldown: 7, desc: "隣の敵へありったけの力をぶつける（攻撃 ×2.5、命中 80%）。足止め中か眠っている敵には必ず当たる" },
  { id: "purebreeze", name: "清めの風", kind: "partyHeal", power: 0.1, cure: true, ward: 5, cooldown: 9, desc: "自分と仲間全員の状態異常をすべて治し、HP を最大の 10% 回復。そのあと 5 ターン、状態異常にかからない" },
  { id: "lancelight", name: "貫き光", kind: "ranged", power: 1.2, range: 5, pierce: true, cooldown: 5, desc: "まっすぐ 5 マス先まで、並んだ敵すべてを光で貫く（攻撃 ×1.2）" },
  // GD 97 章で足した主人公用のスキル: 属性の強い攻撃 3 つと、状態異常つきの攻撃 4 つ（足払いは GD 134 章。クールタイムは縮まない）
  { id: "crimsoncut", name: "紅蓮斬り", kind: "strike", power: 1.8, prey: ["poison", "burn"], cooldown: 5, desc: "炎をまとった刃で隣の敵を斬る（攻撃 ×1.8）。毒か炎上の敵にはダメージ 1.5 倍" },
  { id: "frostlance", name: "氷の大槍", kind: "ranged", power: 1.4, range: 3, prey: "bind", cooldown: 4, desc: "まっすぐ 3 マス先までの敵を氷の槍で突く（攻撃 ×1.4）。足止め中の敵にはダメージ 1.5 倍。味方越しにも届く" },
  { id: "boltthrust", name: "雷光突き", kind: "ranged", power: 1.5, range: 2, pierce: true, cooldown: 5, desc: "まっすぐ 2 マス先まで、並んだ敵すべてを雷で貫く（攻撃 ×1.5）" },
  { id: "venomstab", name: "毒牙突き", kind: "strike", power: 1.2, ail: "poison", turns: 5, strongTurns: 3, cooldown: 8, steady: true, desc: "隣の敵を突き（攻撃 ×1.2）、5 ターン毒にする（中ボス・ボスは 3 ターン）。クールタイムは縮まない" },
  { id: "legsweep", name: "足払い", kind: "strike", power: 1.2, stagger: true, ail: "bind", turns: 4, strongTurns: 2, cooldown: 8, steady: true, desc: "隣の敵の足を払い（攻撃 ×1.2）、1 ターンひるませて何もできなくし、4 ターン足を止める（ひるんだあとは攻撃できる。中ボス・ボスの足止めは 2 ターン）。クールタイムは縮まない" },
  { id: "mistcut", name: "霞斬り", kind: "strike", power: 1.2, ail: "haze", turns: 5, strongTurns: 4, cooldown: 8, steady: true, desc: "隣の敵を斬り（攻撃 ×1.2）、5 ターンかすみにする（通常の攻撃が当たりにくい。中ボス・ボスは 4 ターン）。クールタイムは縮まない" },
  { id: "lullblow", name: "まどろみ打ち", kind: "strike", power: 1.0, ail: "sleep", turns: 4, strongTurns: 2, cooldown: 8, steady: true, desc: "隣の敵を打ち（攻撃 ×1.0）、4 ターン眠らせる（攻撃を受けると起きるが、その一撃はダメージ 1.5 倍。中ボス・ボスは 2 ターン）。クールタイムは縮まない" },
]);
/** 全部のスキル。終わりは特殊個体の強化技（GD 277 章） @type {readonly Skill[]} */
export const SKILLS = Object.freeze([...PLAIN_SKILLS, ...eliteSkills(PLAIN_SKILLS)].map((s) => Object.freeze(s)));

/** 種族ごとの習得候補（覚えられる Lv）。fixed は出現時に必ず持つスキル（ボス）。中ボスの learn は、仲間になってから覚えるもの */
export const LEARNSETS = withTricks(/** @type {Record<string, { learn: readonly { id: string, level: number }[], fixed?: readonly string[] }>} */ ({
  mokori: { learn: [{ id: "whirl", level: 3 }, { id: "clearwater", level: 5 }, { id: "rally", level: 8 }] },
  tsunousa: { learn: [{ id: "needle", level: 2 }, { id: "pounce", level: 4 }, { id: "rally", level: 7 }] },
  karatoge: { learn: [{ id: "shell", level: 2 }, { id: "rockbreak", level: 4 }, { id: "thornshot", level: 7 }] },
  hibachi: { learn: [{ id: "sparks", level: 3 }, { id: "venom", level: 4 }, { id: "perfume", level: 6 }] },
  tsuchikure: { learn: [{ id: "shell", level: 3 }, { id: "frayweave", level: 5 }, { id: "rockbreak", level: 7 }, { id: "whirl", level: 9 }] },
  kazekiri: { learn: [{ id: "needle", level: 4 }, { id: "whirl", level: 6 }, { id: "windblade", level: 8 }] },
  nemuritake: { learn: [{ id: "drowse", level: 1 }, { id: "soothe", level: 4 }, { id: "wiltsong", level: 6 }] },
  potari: { learn: [{ id: "needle", level: 1 }, { id: "rally", level: 5 }] },
  kaimoguri: { learn: [{ id: "shell", level: 1 }, { id: "torrent", level: 4 }, { id: "vines", level: 6 }] },
  kirabane: { learn: [{ id: "glintshot", level: 1 }, { id: "drowse", level: 5 }, { id: "nightdance", level: 7 }] },
  yakeiwa: { learn: [{ id: "shell", level: 1 }, { id: "rockbreak", level: 3 }, { id: "steam", level: 6 }] },
  hitodamari: { learn: [{ id: "sparks", level: 1 }, { id: "drowse", level: 5 }, { id: "darkflame", level: 7 }] },
  hyougaeru: { learn: [{ id: "icicle", level: 1 }, { id: "zap", level: 4 }, { id: "soothe", level: 7 }] },
  shimonoke: { learn: [{ id: "frostfang", level: 1 }, { id: "rockbreak", level: 4 }, { id: "icicle", level: 7 }] },
  karayoroi: { learn: [{ id: "shell", level: 1 }, { id: "rockbreak", level: 3 }, { id: "glintshot", level: 6 }] },
  yorubasa: { learn: [{ id: "needle", level: 2 }, { id: "drowse", level: 5 }] },
  tsutamaki: { learn: [{ id: "vines", level: 1 }, { id: "venom", level: 4 }, { id: "thornshot", level: 6 }] },
  togemi: { learn: [{ id: "thornshot", level: 1 }, { id: "vines", level: 4 }, { id: "shell", level: 6 }] },
  kageboushi: { learn: [{ id: "rockbreak", level: 1 }, { id: "drowse", level: 4 }, { id: "darkflame", level: 6 }] },
  yukifukuro: { learn: [{ id: "needle", level: 1 }, { id: "drowse", level: 4 }, { id: "icicle", level: 6 }] },
  nehori: { learn: [{ id: "rockbreak", level: 2 }, { id: "frayweave", level: 5 }] },
  neishi: { learn: [{ id: "shell", level: 1 }, { id: "soothe", level: 5 }, { id: "thornshot", level: 7 }] },
  shidagakure: { learn: [{ id: "vines", level: 1 }, { id: "drowse", level: 5 }, { id: "thornshot", level: 7 }] },
  tsuyukurage: { learn: [{ id: "dewshot", level: 1 }, { id: "soothe", level: 3 }, { id: "zap", level: 7 }] },
  sunamori: { learn: [{ id: "rockbreak", level: 1 }, { id: "shell", level: 5 }, { id: "frayweave", level: 8 }] },
  karehane: { learn: [{ id: "whirl", level: 1 }, { id: "thornshot", level: 6 }] },
  kokehiyo: { learn: [{ id: "needle", level: 2 }, { id: "drowse", level: 4 }, { id: "braveflute", level: 6 }] },
  tomoshimushi: { learn: [{ id: "soothe", level: 1 }, { id: "sparks", level: 4 }, { id: "fanflame", level: 4 }, { id: "clearwater", level: 6 }] },
  dorome: { learn: [{ id: "venom", level: 1 }, { id: "vines", level: 4 }, { id: "torrent", level: 7 }] },
  harisui: { learn: [{ id: "shell", level: 1 }, { id: "glintshot", level: 4 }, { id: "silverward", level: 6 }] },
  sunabasami: { learn: [{ id: "leechfang", level: 1 }, { id: "vines", level: 4 }, { id: "tailwhip", level: 6 }] },
  homurao: { learn: [{ id: "sparks", level: 1 }, { id: "tailwhip", level: 5 }, { id: "firering", level: 8 }] },
  uzuhebi: { learn: [{ id: "torrent", level: 1 }, { id: "venom", level: 4 }, { id: "tailwhip", level: 7 }] },
  honekatari: { learn: [{ id: "bonethrow", level: 1 }, { id: "drowse", level: 7 }, { id: "cursemark", level: 8 }] },
  kuchibana: { learn: [{ id: "leechfang", level: 1 }, { id: "vines", level: 5 }, { id: "venom", level: 8 }] },
  rouzuka: { learn: [{ id: "sparks", level: 1 }, { id: "soulbite", level: 5 }, { id: "firering", level: 8 }] },
  nejimaru: { learn: [{ id: "zap", level: 2 }, { id: "repair", level: 5 }, { id: "braveflute", level: 7 }] },
  horikarakuri: { learn: [{ id: "drill", level: 1 }, { id: "shell", level: 4 }, { id: "steam", level: 7 }] },
  naoshigani: { learn: [{ id: "repair", level: 1 }, { id: "clearwater", level: 4 }, { id: "bulwark", level: 6 }] },
  miharime: { learn: [{ id: "heatray", level: 1 }, { id: "zap", level: 7 }, { id: "cannon", level: 8 }] },
  tetsumori: { learn: [{ id: "steam", level: 1 }, { id: "heatray", level: 6 }, { id: "shell", level: 8 }] },
  ...NEW_LEARNSETS,
  ...BOSS_ALLY_LEARNSETS, // GD 182 章
  ooguro: { learn: [], fixed: ["rockbreak", "tailwhip", "shell"] },
  ooguro2: { learn: [], fixed: ["rockbreak", "steam", "sparks"] },
  nagihara: { learn: [], fixed: ["whirl", "windblade"] },
  mayunonushi: { learn: [], fixed: ["shell", "vines"] },
  nagihara2: { learn: [], fixed: ["tailwhip", "rally"] },
  mayunonushi2: { learn: [], fixed: ["rockbreak", "glintshot", "whirl"] },
  mayuqueen: { learn: [], fixed: ["perfume", "drowse", "whirl"] },
  sumikui: { learn: [], fixed: ["venom", "soulbite"] },
  sumikui2: { learn: [], fixed: ["darkflame", "rockbreak"] },
  mergoa: { learn: [], fixed: ["tailwhip", "bubblestream"] },
  mergoa2: { learn: [], fixed: ["rockbreak", "chillwave"] },
  wakaremochi: { learn: [{ id: "soothe", level: 4 }, { id: "stonewall", level: 6 }], fixed: ["mochislam"] },
  yobigane: { learn: [{ id: "shell", level: 4 }, { id: "braveflute", level: 6 }], fixed: ["toll"] },
  yuragi: { learn: [{ id: "drowse", level: 5 }, { id: "cursemark", level: 7 }], fixed: ["shadebolt"] },
  itomakigumo: { learn: [{ id: "venom", level: 3 }, { id: "thornshot", level: 6 }], fixed: ["silkbind"] },
  tsuzurabake: { learn: [{ id: "soulbite", level: 4 }, { id: "drowse", level: 6 }], fixed: ["lidbite"] },
  utsushimi: { learn: [{ id: "glintshot", level: 4 }, { id: "bulwark", level: 6 }], fixed: ["mirrorbeam"] },
  marunomigame: { learn: [{ id: "shell", level: 4 }, { id: "dewshot", level: 6 }], fixed: ["shellpress"] },
  hanamori: { learn: [{ id: "soothe", level: 5 }, { id: "clearwater", level: 7 }], fixed: ["pollen"] },
  ashimoguri: { learn: [{ id: "rockbreak", level: 5 }, { id: "pounce", level: 7 }], fixed: ["dustup"] },
  futatsukage: { learn: [{ id: "pounce", level: 6 }, { id: "drowse", level: 8 }], fixed: ["shadowpin"] },
  tamezuchi: { learn: [{ id: "rally", level: 6 }, { id: "allout", level: 8 }], fixed: ["hammer"] },
  ayatsuriko: { learn: [{ id: "drowse", level: 6 }, { id: "wiltsong", level: 8 }], fixed: ["stringpull"] },
  haratsuzumi: { learn: [{ id: "rally", level: 4 }, { id: "rockbreak", level: 6 }], fixed: ["bellybump"] },
  kakashigama: { learn: [{ id: "windblade", level: 4 }, { id: "thornshot", level: 6 }], fixed: ["strawsweep"] },
  omotegae: { learn: [{ id: "drowse", level: 5 }, { id: "cursemark", level: 7 }], fixed: ["maskcurse"] },
  irekawari: { learn: [{ id: "sparks", level: 6 }, { id: "allout", level: 8 }], fixed: ["cardthrow"] },
}));

/**
 * スキルの決まり（敵と仲間）: max 持てる数、learnChance レベルが 1 上がるごとに覚える確率（P17 で 0.4 → 0.8）、minAtSpawn 出現したときに最低限持つ数、healBelow AI が回復を使う HP の割合、
 * poison 毒の 1 ターンの減り（最大 HP × 割合を四捨五入、最低 min。割合は foe ふつうの敵とぬし・party 主人公と仲間・strong 中ボスとぬし専用モンスター・boss 大ボス。GD 118・166 章。HP が尽きれば倒れる。ちがう技の毒は max 個まで重なり、1 つごとに減る。GD 123 章）、enchantRate 魅了された者が味方を打つ威力の倍率、hazeHit かすみで下がる命中率、hazeCrit かすみの敵への、主人公と仲間の会心率に足す量（GD 264 章）、foeGuardFrom 敵が防御の上がるスキルを使い始める階（GD 103 章）、foeGuard そのスキルを敵が使ったときの、続くターン数とクールタイムの増減（GD 104 章）
 */
export const SKILL_RULES = Object.freeze({ max: 4, learnChance: 0.6, minAtSpawn: 1, healBelow: 0.5, poison: Object.freeze({ foe: 0.1, party: 0.08, strong: 0.06, boss: 0.03, min: 2, max: 3, extra: 0.5 }), enchantRate: 0.5, hazeHit: 0.3, hazeCrit: 0.15, foeGuardFrom: 2, foeGuard: Object.freeze({ turns: -1, cooldown: 1 }) });

/**
 * 主人公のスキル（GD 21 章）: max 持てる数、learn はレベルアップの選択肢に出る候補（覚えられる Lv）。候補から外した beckon・venomdrop・shadowstep などは、前に覚えた冒険の続きのために SKILLS には残す。
 * 方向が要るのは strike・ranged・status・dash（盤面のクリックか移動キーで向きを決める）
 */
export const HERO_SKILLS = Object.freeze({
  max: 6,
  learn: Object.freeze([
    { id: "rockbreak", level: 2 }, { id: "frostlance", level: 2 }, { id: "shove", level: 2 },
    { id: "crimsoncut", level: 3 }, { id: "flamethrust", level: 3 }, { id: "venomstab", level: 3 }, { id: "legsweep", level: 3 }, { id: "shell", level: 3 }, { id: "whirl", level: 3 },
    { id: "glare", level: 4 }, { id: "kinship", level: 4 }, { id: "leechfang", level: 4 }, { id: "mistcut", level: 4 }, { id: "windblade", level: 4 },
    { id: "boltthrust", level: 5 }, { id: "detonate", level: 5 }, { id: "lullblow", level: 5 }, { id: "rally", level: 5 }, { id: "soothe", level: 6 },
    { id: "firering", level: 5 }, { id: "bulwark", level: 5 }, { id: "allout", level: 6 }, { id: "purebreeze", level: 6 }, { id: "lancelight", level: 7 },
  ].map((c) => Object.freeze(c))),
  aimed: Object.freeze(/** @type {SkillKind[]} */ (["strike", "ranged", "status", "dash"])),
});

/** id → スキル。何度も引くので表にしておく @type {ReadonlyMap<string, Readonly<Skill>>} */
const SKILL_BY_ID = new Map(SKILLS.map((s) => [s.id, s]));

/**
 * id からスキルを引く。
 * @param {string} id
 * @returns {Readonly<Skill>}
 */
export function skillById(id) {
  const found = SKILL_BY_ID.get(id);
  if (!found) throw new Error(`skillById: 不明なスキル ${id}`);
  return found;
}

/**
 * 習得候補に、攻撃の個性のスキル（data/skills3.js）を足す。
 * @template {Record<string, { learn: readonly { id: string, level: number }[], fixed?: readonly string[] }>} T
 * @param {T} sets
 * @returns {Readonly<T>}
 */
function withTricks(sets) {
  /** @type {Record<string, { learn: readonly { id: string, level: number }[], fixed?: readonly string[] }>} */
  const all = { ...sets };
  for (const [id, learners] of Object.entries(TRICK_LEARNERS)) for (const [species, level] of Object.entries(learners)) all[species] = { ...all[species], learn: [...all[species].learn, { id, level }] };
  return Object.freeze(/** @type {T} */ (all));
}
