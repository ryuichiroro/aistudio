// 特性（GD 86 章）: 種族が生まれつき持つ力。種族の talent に id を書く。

/** @typedef {"rebirth" | "mirror" | "wrath" | "leech" | "carapace1" | "carapace2" | "windread1" | "windread2" | "cocoon1" | "cocoon2" | "cocoon3" | "feast1" | "feast2" | "pressure1" | "pressure2" | "formationGuard" | "formationLink" | "formationDive" | "formationCover" | "formationShelter" | "formationFang" | "formationVeil" | "formationShade" | "formationWeb" | "formationLure" | "formationHeal" | "formationCheer" | "formationLight" | "formationGather" | "magnetPull" | "rootRest" | "laurelLead" | "sunRush" | "waveVeil" | "marbleStand" | "oliveGift" | "lyreBeat" | "nightGuide" | "starLink" | "graveWatch" | "dawnOath"} TalentId */
/** @typedef {"carapace" | "windread" | "cocoon" | "feast" | "pressure"} BossTalentKind 仲間になった大ボスの固有特性（形態ごとに量が違う。GD 183 章。効き目は core/boss-talents.js） */

/** @param {number} n */
const pct = (n) => `${Math.round(n * 100)}%`;
/** 隊列先頭で、敵から何マス近くにいるものとして狙われるか */
export const FORMATION_TAUNT = 1.5;
const FORMATION = Object.freeze({ guard: 0.15, link: 0.2, dive: 0.25, cover: 0.2, shelter: 0.15, fang: 0.2, veil: 1.5, shade: 2, lure: 1, heal: 1, cheer: 0.15, light: 1, gather: 1 });
export const FORMATION_HEAL_INTERVAL = 6;
export const ROOT_REST_INTERVAL = 6;
export const LEGEND = Object.freeze({
  laurel: 0.2, sunSpeed: 3, sunInterval: 3, wave: 0.18, marble: 0.25,
  oliveInterval: 6, oliveHeal: 2, oliveDef: 0.15, oliveTurns: 2,
  lyreInterval: 5, lyreCut: 1, lyreMin: 1,
  nightThemes: Object.freeze(["sunkenRuins", "boneVale"]), nightHit: 0.15, star: 0.12,
  graveDamage: 0.25, graveHp: 0.2, dawn: 0.4, dawnBelow: 0.4, dawnParty: 3,
});
const MAGNET_PULL = 1;
const ROOT_REST_HEAL = 1;
/** 通路に残す糸の持続時間と、踏んだ敵を止める時間（設置・発動ターンを含む）。 */
export const FORMATION_WEB = Object.freeze({ turns: 4, bind: 2 });
/** @param {number} amount */
const carapace = (amount) => Object.freeze({ name: "王の甲殻", kind: /** @type {const} */ ("carapace"), amount, desc: `敵の攻撃とスキルで受けるダメージを ${pct(amount)} 減らす` });
/** @param {number} amount */
const windread = (amount) => Object.freeze({ name: "風読み", kind: /** @type {const} */ ("windread"), amount, desc: `敵の攻撃とスキルを ${pct(amount)} の確率でかわす（運の回避に足す。眠っている間は効かない）` });
/** @param {number} amount */
const cocoon = (amount) => Object.freeze({ name: "繭の加護", kind: /** @type {const} */ ("cocoon"), amount, desc: `起きている敵が見えている間、毎ターン自分と隣の味方の HP を最大の ${pct(amount)} 回復する` });
/** @param {number} amount */
const feast = (amount) => Object.freeze({ name: "灯喰らい", kind: /** @type {const} */ ("feast"), amount, cut: 2, desc: `敵を倒すと HP を最大の ${pct(amount)} 回復し、全スキルのクールタイムを 2 縮める` });
/** @param {number} amount */
const pressure = (amount) => Object.freeze({ name: "深海の重圧", kind: /** @type {const} */ ("pressure"), amount, desc: `隣にいる敵が攻撃とスキルで味方に与えるダメージを ${pct(amount)} 減らす` });

/**
 * amount は量: rebirth 立ち上がる HP の割合 / mirror はね返す割合 / wrath 攻撃の倍率（HP が最大の below 以下のとき） / leech 回復する割合 /
 * 大ボスの固有特性（kind つき）: carapace・pressure 減らすダメージの割合 / windread かわす確率 / cocoon・feast 回復する割合（feast の cut は縮めるクールタイム）
 * @type {Readonly<Record<TalentId, Readonly<{ name: string, amount: number, below?: number, kind?: BossTalentKind, cut?: number, desc: string }>>>}
 */
export const TALENTS = Object.freeze({
  rebirth: Object.freeze({ name: "暁のよみがえり", amount: 0.5, desc: "倒れても 1 度だけ、最大 HP の半分で立ち上がる（仲間は階ごとに 1 度）" }),
  mirror: Object.freeze({ name: "鏡の肌", amount: 0.35, desc: "通常の攻撃で受けたダメージの 35% を相手にはね返す" }),
  wrath: Object.freeze({ name: "逆鱗", amount: 1.5, below: 0.5, desc: "HP が半分以下の間、攻撃が 1.5 倍になる" }),
  leech: Object.freeze({ name: "夜の渇き", amount: 0.35, desc: "攻撃で与えたダメージの 35% だけ HP を回復する" }),
  carapace1: carapace(0.15), carapace2: carapace(0.2),
  windread1: windread(0.15), windread2: windread(0.2),
  cocoon1: cocoon(0.02), cocoon2: cocoon(0.03), cocoon3: cocoon(0.04),
  feast1: feast(0.15), feast2: feast(0.2),
  pressure1: pressure(0.1), pressure2: pressure(0.15),
  formationGuard: Object.freeze({ name: "先陣の構え", amount: FORMATION.guard, desc: `仲間の並びの先頭では敵に狙われやすく、受ける攻撃とスキルのダメージが ${pct(FORMATION.guard)} 減る` }),
  formationLink: Object.freeze({ name: "挟撃の呼吸", amount: FORMATION.link, desc: `並びの前後にいる仲間が両方とも隣接していると、攻撃と攻撃スキルのダメージが ${pct(FORMATION.link)} 増える` }),
  formationDive: Object.freeze({ name: "最後尾の奇襲", amount: FORMATION.dive, desc: `仲間 2 体以上の並びの最後尾では、飛び込んで攻撃するスキルのダメージが ${pct(FORMATION.dive)} 増える` }),
  formationCover: Object.freeze({ name: "通路の援護射撃", amount: FORMATION.cover, desc: `通路で並びの先頭以外にいると、離れた敵への攻撃と射撃スキルのダメージが ${pct(FORMATION.cover)} 増える` }),
  formationShelter: Object.freeze({ name: "灯槍の護り", amount: FORMATION.shelter, desc: `通路にいると、並びのひとつ前で隣接する仲間が受ける攻撃とスキルのダメージを ${pct(FORMATION.shelter)} 減らす` }),
  formationFang: Object.freeze({ name: "最後尾の牙", amount: FORMATION.fang, desc: `仲間 2 体以上の並びの最後尾では、隣への攻撃と飛び込み技のダメージが ${pct(FORMATION.fang)} 増える` }),
  formationVeil: Object.freeze({ name: "隣を隠す帳", amount: FORMATION.veil, desc: "隊列でひとつ前か後ろにいる、隣接した仲間が敵に狙われにくくなる" }),
  formationShade: Object.freeze({ name: "気配消し", amount: FORMATION.shade, desc: "仲間 2 体以上の並びの最後尾では敵に狙われにくくなる" }),
  formationWeb: Object.freeze({ name: "通路に張る糸", amount: FORMATION_WEB.turns, desc: "隊列の先頭以外で通路を歩くと、通った床に糸を残す。糸を踏んだ通常の敵は 1 ターン動けない。糸は隊で 1 本まで" }),
  formationLure: Object.freeze({ name: "先陣の誘い込み", amount: FORMATION.lure, desc: `仲間の並びの先頭では、引き寄せるスキルで敵を ${FORMATION.lure} マス余分に引き寄せる` }),
  formationHeal: Object.freeze({ name: "おすそわけ", amount: FORMATION.heal, desc: `${FORMATION_HEAL_INTERVAL} ターンごとに、並びのひとつ前か後ろで手が届く仲間の HP を ${FORMATION.heal} 回復する` }),
  formationCheer: Object.freeze({ name: "まんなかの応援", amount: FORMATION.cheer, desc: `並びの真ん中にいると、手が届く前後の仲間が攻撃と攻撃スキルで与えるダメージが ${pct(FORMATION.cheer)} 増える` }),
  formationLight: Object.freeze({ name: "先導の星明かり", amount: FORMATION.light, desc: `並びの先頭で主人公の隣にいると、暗闇を使う大ボスの部屋で主人公の視界が ${FORMATION.light} マス広がる` }),
  formationGather: Object.freeze({ name: "先頭の拾い手", amount: FORMATION.gather, desc: `並びの先頭で主人公の隣にいると、自動で拾う移動で足元に道具がないとき、主人公の隣の床から道具を拾う（${FORMATION.gather} か所まで）` }),
  magnetPull: Object.freeze({ name: "磁鉄の引力", amount: MAGNET_PULL, desc: `仲間になっていると、飛び道具のスキルが当たった機械系の敵を ${MAGNET_PULL} マス引き寄せる。引き寄せ技なら距離が ${MAGNET_PULL} マス伸びる。中ボス・大ボスは動かない` }),
  rootRest: Object.freeze({ name: "根ざしの休息", amount: ROOT_REST_HEAL, desc: `仲間になっていると、${ROOT_REST_INTERVAL} ターンごとに、ターンの初めと終わりが同じマスなら手が届く味方の HP を ${ROOT_REST_HEAL} 回復する` }),
  laurelLead: Object.freeze({ name: "月桂の号令", amount: LEGEND.laurel, desc: `先頭にいると、手が届くひとつ後ろの仲間の攻撃と攻撃スキルのダメージが ${pct(LEGEND.laurel)} 増える` }),
  sunRush: Object.freeze({ name: "日輪の早駆け", amount: LEGEND.sunSpeed, desc: `${LEGEND.sunInterval} ターンごとに、最後尾でひとつ前の仲間に手が届くなら、2 回行動の判定に速さを ${LEGEND.sunSpeed} 足す。1 ターンに最大 2 回行動` }),
  waveVeil: Object.freeze({ name: "白波のたてがみ", amount: LEGEND.wave, desc: `手が届くひとつ前の仲間が受ける攻撃とスキルのダメージを ${pct(LEGEND.wave)} 減らす` }),
  marbleStand: Object.freeze({ name: "神殿の台座", amount: LEGEND.marble, desc: `先頭でターン開始時と同じマスにいると、受ける攻撃とスキルのダメージが ${pct(LEGEND.marble)} 減る` }),
  oliveGift: Object.freeze({ name: "銀葉の献杯", amount: LEGEND.oliveHeal, desc: `${LEGEND.oliveInterval} ターンごとに、手が届くひとつ前の仲間が負傷していれば HP を ${LEGEND.oliveHeal} 回復し、防御を ${LEGEND.oliveTurns} ターン ${pct(LEGEND.oliveDef)} 上げる` }),
  lyreBeat: Object.freeze({ name: "金弦の拍子", amount: LEGEND.lyreCut, desc: `${LEGEND.lyreInterval} ターンごとに、手が届くひとつ前の仲間の残りクールタイムが最も長いスキルを ${LEGEND.lyreCut} ターン早める（最低 ${LEGEND.lyreMin}）` }),
  nightGuide: Object.freeze({ name: "夜羽の道標", amount: LEGEND.nightHit, desc: `沈みの遺跡と骨の谷で、最後尾から手が届くひとつ前の仲間と自分の攻撃・攻撃スキルの命中率を ${pct(LEGEND.nightHit)} 分上げる` }),
  starLink: Object.freeze({ name: "星座の結び目", amount: LEGEND.star, desc: `並びの真ん中で前後両方の仲間に手が届くと、その 2 体の攻撃とスキルのダメージが ${pct(LEGEND.star)} 増え、受ける攻撃とスキルのダメージが ${pct(LEGEND.star)} 減る` }),
  graveWatch: Object.freeze({ name: "門鍵の番", amount: LEGEND.graveDamage, desc: `先頭で仲間の墓の隣にいると、攻撃と攻撃スキルのダメージが ${pct(LEGEND.graveDamage)} 増える。その墓の仲間を呼び戻すと、復帰時の HP に最大 HP の ${pct(LEGEND.graveHp)} が加わる` }),
  dawnOath: Object.freeze({ name: "曙の誓い", amount: LEGEND.dawn, desc: `HP が ${pct(LEGEND.dawnBelow)} 以下で、仲間 ${LEGEND.dawnParty} 体が並び順に手の届く間隔でつながり、自分が最後尾なら、攻撃と攻撃スキルのダメージが ${pct(LEGEND.dawn)} 増える` }),
});

export const TALENT_TEXT = Object.freeze({
  /** @param {string} name @param {number} amount */
  feast: (name, amount) => `${name}は灯を喰らい、HP を ${amount} 回復した。`,
  /** スキルの列・図鑑に出す札 @param {string} name */
  chip: (name) => `特性: ${name}`,
  /** @param {string} name @param {string} desc */
  tip: (name, desc) => `特性: ${name}\n${desc}`,
  /** @param {string} name @param {string} desc */
  dex: (name, desc) => `特性: ${name} — ${desc}`,
  /** @param {string} name */
  rebirth: (name) => `${name}は炎に包まれ、灰の中から立ち上がった！`,
  /** @param {string} to @param {number} damage */
  mirror: (to, damage) => `鏡の肌が${to}の攻撃をはね返した。${damage} のダメージ。`,
});
