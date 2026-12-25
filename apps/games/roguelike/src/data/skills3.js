// モンスターの攻撃の個性（GD 117 章）: 連続攻撃・飛び込み・引き寄せ・反動などの効き方を持つ 20 のスキルと、どの種族が覚えるか。全部の一覧 SKILLS・LEARNSETS は data/skills.js。
import { waveLearners } from "./waves.js";

/** @typedef {import("./skills.js").Skill} Skill */

/** @type {Skill[]} */
export const TRICK_SKILLS = [
  // 獣
  { id: "wildcharge", name: "猛突進", kind: "ranged", power: 1.2, range: 3, leap: true, push: 1, cooldown: 5, desc: "まっすぐ 3 マス先までの敵のそばへ一気に駆け込み、突き飛ばす（攻撃 ×1.2）" },
  { id: "twinclaw", name: "双爪", kind: "strike", power: 0.8, hits: 2, cooldown: 3, desc: "隣の敵を両の爪で 2 回引っかく（攻撃 ×0.8 を 2 回）" },
  { id: "finisher", name: "とどめ噛み", kind: "strike", power: 1.1, finish: 1.8, cooldown: 4, desc: "隣の敵の急所に噛みつく（攻撃 ×1.1）。相手の HP が半分以下なら威力が 1.8 倍" },
  // 虫
  { id: "needleflurry", name: "連ね針", kind: "strike", power: 0.55, hits: 3, cooldown: 4, desc: "隣の敵を細い針で 3 回続けて刺す（攻撃 ×0.55 を 3 回）" },
  { id: "acidspit", name: "溶かし液", kind: "ranged", power: 0.7, range: 3, weaken: { atk: 1, def: 0.75 }, turns: 3, cooldown: 6, desc: "まっすぐ 3 マス先までの敵に液を吐き（攻撃 ×0.7）、防御を 3 ターン 0.75 倍に下げる" },
  // 鳥
  { id: "divebomb", name: "急降下", kind: "ranged", power: 1.4, range: 4, leap: true, hitRate: 0.8, cooldown: 5, desc: "まっすぐ 4 マス先までの敵のそばへ舞い降りて打つ（攻撃 ×1.4、命中 80%）" },
  { id: "gustwing", name: "突き風", kind: "ranged", power: 0.8, range: 3, push: 2, cooldown: 4, desc: "まっすぐ 3 マス先までの敵を風で打ち、2 マスまで吹き飛ばす（攻撃 ×0.8）。中ボス・ボスは動かない" },
  { id: "peckaway", name: "つつき逃げ", kind: "strike", power: 1.1, retreat: 2, cooldown: 3, desc: "隣の敵をつついて（攻撃 ×1.1）、2 マスまで飛びのく" },
  // 石
  { id: "bodyslam", name: "捨て身の体当たり", kind: "strike", power: 1.9, recoil: 0.25, cooldown: 5, desc: "隣の敵へ体ごとぶつかる（攻撃 ×1.9）。与えたダメージの 4 分の 1 が自分にも返る（HP 1 で止まる）" },
  { id: "tremor", name: "地ひびき", kind: "area", power: 0.8, ail: "bind", turns: 2, cooldown: 6, desc: "地面を揺らし、周りの敵すべてを打って（攻撃 ×0.8）、2 ターン足を止める（攻撃はできる）" },
  // 草
  { id: "vinepull", name: "つる引き", kind: "ranged", power: 0.8, range: 3, pull: 2, cooldown: 4, desc: "まっすぐ 3 マス先までの敵をつるで打ち、自分のそばへ引き寄せる（攻撃 ×0.8）。中ボス・ボスは動かない" },
  { id: "sporeburst", name: "はじけ胞子", kind: "area", power: 0.7, ail: "poison", turns: 4, cooldown: 6, desc: "胞子の袋をはじけさせ、周りの敵すべてを打って（攻撃 ×0.7）、4 ターン毒にする" },
  { id: "rootdrain", name: "根吸い", kind: "ranged", power: 0.8, range: 3, drain: 0.6, cooldown: 4, desc: "まっすぐ 3 マス先までの敵へ根を伸ばす（攻撃 ×0.8）。与えたダメージの 6 割だけ回復" },
  // 水
  { id: "bubblestream", name: "泡ながし", kind: "ranged", power: 0.8, range: 4, pierce: true, cooldown: 4, desc: "まっすぐ 4 マス先まで泡を流し、並んだ敵すべてを打つ（攻撃 ×0.8）" },
  { id: "chillwave", name: "凍える波", kind: "area", power: 0.7, weaken: { atk: 0.75, def: 1 }, turns: 3, cooldown: 6, desc: "周りの敵すべてに冷たい波を浴びせ（攻撃 ×0.7）、攻撃を 3 ターン 0.75 倍に下げる" },
  // 霊
  { id: "grudgefire", name: "恨み火", kind: "ranged", power: 1.0, range: 3, grudge: 1.8, cooldown: 4, desc: "まっすぐ 3 マス先までの敵へ暗い火を放つ（攻撃 ×1.0）。自分の HP が半分以下なら威力が 1.8 倍" },
  { id: "shadowhand", name: "影の手", kind: "ranged", power: 0.7, range: 4, pull: 3, ail: "bind", turns: 2, cooldown: 6, desc: "まっすぐ 4 マス先までの敵を影の手でつかみ（攻撃 ×0.7）、そばへ引き寄せて 2 ターン足を止める。中ボス・ボスは引き寄せられない" },
  // 機械
  { id: "railspike", name: "貫き杭", kind: "ranged", power: 1.1, range: 4, pierce: true, cooldown: 5, desc: "まっすぐ 4 マス先まで杭を撃ち、並んだ敵すべてを貫く（攻撃 ×1.1）" },
  { id: "overload", name: "過熱放電", kind: "area", power: 1.5, recoil: 0.2, cooldown: 6, desc: "周りの敵すべてへ限界まで放電する（攻撃 ×1.5）。与えたダメージの 2 割が自分にも返る（HP 1 で止まる）" },
  // 悪魔
  { id: "hexclaw", name: "呪い爪", kind: "strike", power: 1.0, weaken: { atk: 0.7, def: 1 }, turns: 3, cooldown: 5, desc: "隣の敵を呪われた爪で裂き（攻撃 ×1.0）、攻撃を 3 ターン 0.7 倍に下げる" },
];

/** 追加の効果のログ（name は受けた者か使った者の名前） */
export const TRICK_TEXT = Object.freeze({
  /** @param {string} name */
  staggered: (name) => `${name}はひるんで動けない！`,
  /** @param {string} enemy */
  sleepStrike: (enemy) => `${enemy}の眠りの隙をついた！`,
  /** @param {string} enemy @param {string} skill */
  preyStrike: (enemy, skill) => `弱った${enemy}に${skill}がよく効いた！`,
  /** @param {string} name @param {{ atk: number, def: number }} rate 下がった能力の倍率 */
  weakened: (name, rate) => `${name}の${rate.atk < 1 ? "攻撃" : "防御"}が下がった。`,
  /** @param {string} name @param {number} amount */
  recoiled: (name, amount) => `${name}も反動で ${amount} のダメージを受けた。`,
});

/** スキルの id → 属性（data/skill-fx.js） @type {Readonly<Record<string, import("./skill-fx.js").Element>>} */
export const TRICK_ELEMENTS = Object.freeze({
  wildcharge: "earth", twinclaw: "blade", finisher: "dark", needleflurry: "blade", acidspit: "spore", divebomb: "wind", gustwing: "wind", peckaway: "blade",
  bodyslam: "earth", tremor: "earth", vinepull: "leaf", sporeburst: "spore", rootdrain: "leaf", bubblestream: "water", chillwave: "ice",
  grudgefire: "fire", shadowhand: "dark", railspike: "blade", overload: "thunder", hexclaw: "dark",
});

/** スキル → 覚える種族と Lv（ふつうの種族はみな 1 つずつ。今までの習得候補に足す。離れて撃つ種族（shooter）には遠距離のものだけ。中ボス・大ボスは変えない） @type {Readonly<Record<string, Readonly<Record<string, number>>>>} */
const LEARNERS = Object.freeze({
  wildcharge: { tsunousa: 3, iwaguma: 3, tsunomaga: 3, mokori: 2, tochirisu: 3, tsuppashiri: 3, marumogu: 4, koorijika: 4, kenookami: 4, kuchisake: 1 },
  twinclaw: { nehori: 3, kamagiri: 2, shimonoke: 3, mukuroryuu: 4, karamenya: 4, milkneko: 3 },
  finisher: { yorugitsune: 4, yumekui: 5, tokeiro: 4 },
  needleflurry: { harikoro: 2, mureari: 3, hibachi: 4, yoiageha: 3, harikaeshi: 4, hoshitsunagi: 4, kuroganesasori: 4, kumonosudama: 4 },
  acidspit: { kiraragumo: 3, dokuga: 4, sunabasami: 3, karatoge: 3, yoroimushi: 4, hikuimushi: 4 },
  divebomb: { haigarasu: 4, kawasen: 3, hashibuto: 3, yorukou: 5, honedori: 4, nagaashi: 4, hayabusagiri: 1, yaminotsubasa: 1, yorunokuchi: 1, chibitsuno: 2, sakasamaga: 4 },
  gustwing: { kazekiri: 4, akenotori: 3, kirabane: 3, homurabane: 4, yukifukuro: 3, tejinapen: 4, oriduru: 4 },
  peckaway: { kokehiyo: 2, yorubasa: 3, karehane: 4, watasuzume: 4, hanehiraki: 2, hayabusagiri: 3 },
  bodyslam: { koroishi: 2, tsuchikure: 4, yakeiwa: 4, kokedaruma: 3, kabaigame: 3, tsurugiiwa: 4, hakamori: 4, konpeigoro: 4, jabaramori: 4 },
  tremor: { sunamori: 4, ishibane: 4, houryuu: 4, neishi: 3, harisui: 3, tomuraigane: 4, iwanokiba: 4, honekago: 4 },
  vinepull: { tsutamaki: 2, kuchibana: 4, shidagakure: 3, dongryuu: 4, tsurugibana: 4, karekiba: 1 },
  sporeburst: { kasanedake: 4, nemuritake: 2, sakebine: 3, homurayuri: 4, mitsugomame: 4 },
  rootdrain: { donkoro: 3, togemi: 3, kurobara: 4, sabotaro: 4, hanedane: 4, koganeibara: 4 },
  bubblestream: { utakata: 3, potari: 2, tsuyukurage: 3, fukureuo: 4, yunoko: 4, yomiuta: 4, uzuhebi: 4, dorome: 3, hyougaeru: 4, nebarimai: 4, awagani: 4, hoshikujira: 4, obinaga: 4, amedamagame: 4, kobumori: 4 },
  chillwave: { kooriiwa: 3, kaimoguri: 3, hasamizu: 3, kibaazara: 4, yoroiwani: 4, yukidarumo: 4 },
  grudgefire: { hitodamari: 3, chouchinbo: 2, rouzuka: 4, homurao: 4, tomoshimushi: 3, furufumi: 5, gekkouko: 4, medamaga: 3, hazebozu: 4, kodamabi: 4, kanterama: 4, hainomiko: 4, tategamilion: 4 },
  shadowhand: { kageboushi: 3, shironuno: 3, honekatari: 4, yukizukin: 4, odoriginu: 4, tsukiyomaga: 4, suminagashi: 4, nukegaku: 4, hikarinoyari: 6, medamadarake: 4, kaminagashi: 4, doronuma: 1, kemonokage: 4 },
  railspike: { tokimori: 4, miharime: 4, taruhou: 4, horikarakuri: 3, ginkagami: 4, toomegane: 4, orugorin: 4, hougekikarakuri: 4, nejikugi: 1, jishakugoro: 4 },
  overload: { tetsumori: 4, nejimaru: 3, mutsuashi: 4, tobigoma: 3, naoshigani: 4, tetsukiba: 4, zuregami: 4 },
  hexclaw: { horimaga: 4, chibimaga: 2, oomaga: 4, madowashi: 4, karayoroi: 4, yoroimaga: 4, kuchihakishi: 4, kageasobi: 4 },
});

/** LEARNERS に、弾のファイル（data/waves/）の trick を足したもの @type {Readonly<Record<string, Readonly<Record<string, number>>>>} */
export const TRICK_LEARNERS = Object.freeze(Object.fromEntries(Object.entries(LEARNERS).map(([id, learners]) => [id, { ...learners, ...waveLearners(id) }])));
