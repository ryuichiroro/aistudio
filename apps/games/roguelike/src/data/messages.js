// ログの日本語の文言（GD 7 章）。core はここから文を作る。

import { STAT_KEYS } from "./rules.js";

/** @typedef {import("./monsters.js").StatKey} StatKey */

/** 能力の名前（レベルアップの表示とログ） @type {Readonly<Record<StatKey, string>>} */
export const STAT_NAMES = Object.freeze({ hp: "最大 HP", atk: "攻撃", def: "防御", spd: "速さ", luk: "運" });

/** 色違いの印（名前の横） */
export const SHINY_MARK = "✦";

/** 中ボスの印（名前の横） */
export const MIDBOSS_MARK = "◆";

export const MESSAGES = Object.freeze({
  /** @param {number} floor */
  /** @param {number} floor @param {string} theme 景色の名前 */
  arrive: (floor, theme) => `${floor}F ${theme}に降り立った。`,
  /** @param {string} name @param {number} damage */
  playerHit: (name, damage) => `${name}に ${damage} のダメージ。`,
  /** @param {string} name */
  playerMiss: (name) => `${name}に攻撃をかわされた。`,
  /** @param {string} name */
  defeat: (name) => `${name}を倒した！`,
  /** @param {string} name @param {number} damage */
  enemyHit: (name, damage) => `${name}の攻撃。${damage} のダメージを受けた。`,
  /** @param {string} name */
  enemyMiss: (name) => `${name}の攻撃をかわした。`,
  /** @param {string} who */
  playerDown: (who) => `${who}は力尽きた……`,
  restock: "どこかで、何かが落ちる音がした。",
  nushiOmen: "ただならぬ気配がする……",
  /** @param {string} item */
  nushiLure: (item) => `${item}を焚いた。この階に大物が引き寄せられる……`,
  /** @param {string} name */
  wake: (name) => `${name}が目を覚ました！`,
  /** @param {string} name */
  flee: (name) => `${name}は逃げ出した！`,
  bossArrive: "奥から重い足音が響く。この階の主がいる……",
  /** @param {string} name */
  /** @param {string} name */
  cleared: (name) => `${name}を打ち倒した！ ダンジョンを踏破した！`,
  /** @param {number} level */
  levelUp: (level) => `レベルが上がった！ Lv ${level} になった。`,
  hungry: "お腹が空いてきた。",
  starving: "お腹が空きすぎて体力が削れていく……",
  /** 満腹度が 10% を切った（GD 67 章） @param {string | null} food 持っている食べ物 @param {string | null} ally そばの仲間 */
  famished: (food, ally) => `お腹が空いて倒れそうだ……${food ? `持っている${food}を食べよう。` : ally ? "" : "早く食べ物を探さないと。"}`,
  /** @param {string} ally */
  famishedAlly: (ally) => `……${ally}が、おいしそうに見えてきた。（仲間のカードから「食べる」を選べる）`,
  starveDown: "空腹のまま力尽きた……",
  /** @param {string} name */
  pickUp: (name) => `${name}を拾った。`,
  /** @param {string} name */
  dropItem: (name) => `${name}を足元に置いた。`,
  /** @param {string} name */
  bagFull: (name) => `足元に${name}がある。持ち物がいっぱい。`,
  /** @param {string} name */
  footNotice: (name) => `足元に${name}がある。`,
  /** @param {string} given @param {string} taken */
  swapped: (given, taken) => `${given}を置いて、${taken}を拾った。`,
  /** @param {string} name @param {number} amount */
  healed: (name, amount) => `${name}を使った。HP が ${amount} 回復した。`,
  /** @param {string} item @param {string} who @param {number} amount */
  healedAlly: (item, who, amount) => `${item}を${who}に使った。HP が ${amount} 回復した。`,
  /** @param {string} name @param {number} amount */
  fed: (name, amount) => `${name}を食べた。満腹度が ${amount} 回復した。`,
  /** @param {string} name */
  recruitUp: (name) => `${name}を吹いた。この階のモンスターが心を開きやすくなった。`,
  /** @param {string} name */
  revealed: (name) => `${name}を広げた。この階の地形が分かった。`,
  /** @param {string} ally @param {string} enemy @param {number} damage */
  allyHit: (ally, enemy, damage) => `${ally}の攻撃。${enemy}に ${damage} のダメージ。`,
  /** @param {string} name @param {string} skill */
  learned: (name, skill) => `${name}は${skill}を覚えた。`,
  /** @param {string} name @param {string} skill */
  learnFull: (name, skill) => `${name}は${skill}を覚えたがっている。忘れるスキルを選んでください。`,
  /** @param {string} skill */
  learnSkipped: (skill) => `${skill}は覚えなかった。`,
  /** @param {string} old @param {string} skill */
  learnReplaced: (old, skill) => `${old}を忘れて${skill}を覚えた。`,
  /** @param {string} user @param {string} skill */
  skillUsed: (user, skill) => `${user}の${skill}！`,
  /** @param {string} target @param {number} damage */
  skillHit: (target, damage) => `${target}に ${damage} のダメージ。`,
  /** @param {string} target */
  skillMiss: (target) => `${target}には当たらなかった。`,
  /** @param {string} target @param {number} amount */
  skillHeal: (target, amount) => `${target}の HP が ${amount} 回復した。`,
  /** @param {string} target */
  skillBuff: (target) => `${target}の力がみなぎる。`,
  /** @param {string} target @param {string} ail */
  skillAil: (target, ail) => `${target}は${ail}。`,
  ailText: Object.freeze({ sleep: "眠ってしまった", poison: "毒におかされた", bind: "足を止められた", enchant: "魅了された", haze: "目がかすんだ" }),
  /** @param {string} name */
  enchanted: (name) => `${name}は見とれて手が出せない。`,
  /** @param {string} from @param {string} to @param {number} damage */
  enchantHit: (from, to, damage) => `魅了された${from}は${to}を攻撃した。${damage} のダメージ。`,
  /** @param {string} name */
  asleep: (name) => `${name}は眠っていて動けない。`,
  /** @param {string} name */
  bound: (name) => `${name}は足を止められていて動けない。`,
  /** @param {string} name */
  woke: (name) => `${name}は目を覚ました。`,
  /** @param {string} ally @param {string} enemy @param {number} damage */
  allySupport: (ally, enemy, damage) => `${ally}が後ろから援護。${enemy}に ${damage} のダメージ。`,
  /** @param {string} ally @param {string} enemy */
  allyMiss: (ally, enemy) => `${ally}の攻撃は${enemy}にかわされた。`,
  /** @param {string} enemy @param {string} ally @param {number} damage */
  enemyHitAlly: (enemy, ally, damage) => `${enemy}の攻撃。${ally}が ${damage} のダメージを受けた。`,
  /** @param {string} enemy @param {string} ally */
  enemyMissAlly: (enemy, ally) => `${ally}は${enemy}の攻撃をかわした。`,
  /** @param {string} ally */
  allyDown: (ally) => `${ally}は倒れて、冒険から離れていった……`,
  /** @param {string} item */
  graveDrop: (item) => `墓のそばに${item}が落ちた。`,
  /** @param {string} ally @param {number} level @param {string} gains statGains の文（なければ空） */
  allyLevelUp: (ally, level, gains) => `${ally}は Lv ${level} になった${gains ? `（${gains}）` : ""}。`,
  /** 上がった能力だけを並べる（例: 攻撃 +2・防御 +1） @param {Readonly<Record<StatKey, number>>} before @param {Readonly<Record<StatKey, number>>} after */
  statGains: (before, after) => STAT_KEYS.filter((k) => after[k] > before[k]).map((k) => `${STAT_NAMES[k]} +${after[k] - before[k]}`).join("・"),
  attackNobody: "向いている先に相手がいない。",
  /** @param {string} name */
  recruitOffer: (name) => `${name}が仲間に加わりたそうだ。`,
  /** @param {string} name */
  recruitJoin: (name) => `${name}が仲間に加わった！`,
  /** @param {string} name */
  recruitDecline: (name) => `${name}を見送った。`,
  /** @param {string} name */
  recruitOfferFull: (name) => `${name}が仲間に加わりたそうだ。仲間はいっぱいだ。`,
  /** @param {string} name */
  farewell: (name) => `${name}と別れた。`,
  /** @param {string} who @param {string} name */
  ateAlly: (who, name) => `${who}は${name}を食べた……。`,
  ateBad: "体が受けつけない！　目の前が暗くなった。",
  /** @param {number} hp @param {number} satiety */
  ateWell: (hp, satiety) => `力がみなぎる。HP が ${hp}、満腹度が ${satiety} 回復した。`,
  /** @param {string} name */
  allyWarp: (name) => `${name}が追いついてきた。`,
  /** 名前を決めていない主人公の呼び名（GD 58 章） */
  you: "あなた",
  /** @param {readonly string[]} names 宝箱から出たアイテム（GD 108 章） */
  chestOpen: (names) => names.length > 0 ? `宝箱を開けた！ ${names.join("・")}が飛び出した。` : "宝箱は空だった。",
  /** @param {number} n */
  waypointLit: (n) => `道しるべ ${n} に灯がともり、周りの地図が開いた。地図からいつでも飛べる。`,
  /** @param {number} n */
  waypointWarp: (n) => `道しるべ ${n} へ飛んだ。`,
  retried: "道しるべの灯に導かれ、最後に触れた道しるべで目を覚ました。（やり直しはこれきり）",
  restHealed: "道しるべの灯があたたかく包む。みんなの傷がいえ、お腹も少し満たされた。",
  /** @param {string} name */
  restRevived: (name) => `道しるべの灯に呼ばれて、${name}がよみがえった！`,
  waypointUnlit: "まだ灯していない",
  waypointHere: "今いる場所",
  waypointBound: "足止めされていて飛べない",
  waypointFoe: "敵が見えている間は飛べない",
  stairsSealed: "階段は封印されている。そばを守る者を倒さなければ進めない。",
  /** @param {string} name @param {string} item */
  treasure: (name, item) => `${name}は${item}を落とした。`,
  /** @param {number} floor */
  midbossArrive: (floor) => `${floor}F の階段を何かが守っている……`,
  /** @param {string} who @param {string} item */
  equipped: (who, item) => `${who}は${item}を装備した。`,
  /** @param {string} who @param {string} item */
  unequipped: (who, item) => `${who}は${item}を外した。`,
  /** @param {string} item */
  unequipFull: (item) => `持ち物がいっぱいで${item}を外せない。`,
  /** @param {string} item */
  droppedNear: (item) => `持ち物がいっぱいなので${item}を足元に置いた。`,
  /** @param {string} item */
  healedFull: (item) => `${item}を食べた。HP がすべて回復した。`,
  /** @param {string} item @param {number} amount */
  healedParty: (item, amount) => `${item}を飲んだ。みんなの HP が ${amount} 回復した。`,
  /** @param {string} item */
  thrown: (item) => `${item}を投げた。`,
  /** @param {string} item */
  thrownMiss: (item) => `${item}は何にも当たらなかった。`,
  /** @param {string} enemy @param {number} damage */
  itemHit: (enemy, damage) => `${enemy}に ${damage} のダメージ。`,
  /** @param {string} item */
  blasted: (item) => `${item}を掲げた。轟音が響く！`,
  /** @param {string} item */
  nothingSeen: (item) => `${item}を使ったが、近くに敵はいなかった。`,
  /** @param {string} item @param {number} count */
  slept: (item, count) => `${item}をまいた。${count} 体の敵が眠りに落ちた。`,
  /** @param {string} item @param {number} turns */
  boosted: (item, turns) => `${item}を焚いた。${turns} ターンの間、みんなの力がみなぎる！`,
  boostEnd: "みなぎっていた力が収まった。",
  /** @param {string} item */
  leapt: (item) => `${item}を破いた。体がどこかへ跳んだ！`,
  // P17 主人公のスキル
  /** @param {string} skill */
  skillNoTarget: (skill) => `${skill}が届く相手がいない。`,
  partyCleansed: "澄んだ風が吹き抜け、みんなの体が軽くなった。",
  /** @param {string} name */
  passiveGained: (name) => `パッシブ「${name}」を身につけた。`,
  partyHealed: "温かな灯がみんなを包み、傷が癒えた。",
  /** @param {number} count */
  summoned: (count) => count > 0 ? `${count} 体の仲間がそばに駆けつけた。` : "呼んだが、駆けつける場所がなかった。",
  /** @param {number} count */
  daunted: (count) => `${count} 体の敵がひるんだ！`,
  // P16 のアイテムと装備
  /** @param {string} item */
  cured: (item) => `${item}を使った。みんなの体から悪いものが抜けた。`,
  /** @param {string} item @param {number} turns */
  guarded: (item, turns) => `${item}を焚いた。${turns} ターンの間、みんなの守りが固くなる！`,
  /** @param {string} item @param {number} count */
  weakened: (item, count) => `${item}が広がった。${count} 体の敵の力が萎えた。`,
  /** @param {string} item @param {number} count */
  poisonedAll: (item, count) => `${item}を割った。${count} 体の敵が毒におかされた。`,
  /** @param {string} item @param {number} count */
  banished: (item, count) => `${item}を掲げた。${count} 体の敵がどこかへ飛ばされた！`,
  /** @param {string} item @param {number} amount */
  studied: (item, amount) => `${item}を読んだ。経験値を ${amount} 得た。`,
  /** @param {string} item @param {string} who @param {number} amount */
  studiedAlly: (item, who, amount) => `${item}を${who}に読み聞かせた。経験値を ${amount} 得た。`,
  /** @param {string} item */
  alliesGrew: (item) => `${item}を分け与えた。仲間たちが経験値を得た。`,
  /** @param {string} item */
  noAllies: (item) => `${item}を使ったが、分け与える仲間がいなかった。`,
  /** @param {string} item */
  refreshed: (item) => `${item}が澄んだ音を響かせた。みんなのスキルがまた使えるようになった。`,
  /** @param {string} name @param {number} amount */
  drained: (name, amount) => `${name}は HP を ${amount} 吸い取った。`,
  /** @param {string} enemy */
  sleepStrike: (enemy) => `${enemy}の眠りの隙をついた！`,
  /** @param {string} enemy @param {string} skill */
  preyStrike: (enemy, skill) => `弱った${enemy}に${skill}がよく効いた！`,
  /** @param {string} name */
  critical: (name) => `${name}の会心の一撃！`,
  /** @param {string} name */
  evaded: (name) => `${name}はひらりと身をかわした。`,
  /** @param {string} enemy @param {number} damage */
  doubleHit: (enemy, damage) => `続けざまに${enemy}をもう一度。${damage} のダメージ。`,
  /** @param {string} enemy @param {number} damage */
  cleave: (enemy, damage) => `旋風が${enemy}を巻き込んだ。${damage} のダメージ。`,
  /** @param {string} enemy @param {number} damage */
  counter: (enemy, damage) => `すきをついて${enemy}に反撃。${damage} のダメージ。`,
  /** @param {string} enemy @param {number} damage */
  thorns: (enemy, damage) => `茨が${enemy}を刺した。${damage} のダメージ。`,
  /** @param {string} name */
  endured: (name) => `${name}は踏みとどまった！`,
  /** @param {string} name */
  warded: (name) => `${name}には効かなかった。`,
  // P33b のアイテム（GD 40 章）
  /** @param {string} who @param {string} item */
  revived: (who, item) => `${item}が燃え上がり、${who}は立ち上がった！ 灯は消えた。`,
  /** @param {string} item */
  reviveHeld: (item) => `${item}は、持っているだけで倒れたときに助けてくれる。`,
  callbackNobody: "呼び戻せる仲間がいない。",
  callbackFull: "仲間がいっぱいで、呼び戻せない。",
  /** @param {string} item @param {string} name */
  calledBack: (item, name) => `${item}の音をたどって、${name}が帰ってきた！`,
  /** @param {string} name */
  snared: (name) => `${name}の足に縄が絡んだ！`,
  /** @param {string} item */
  charmReady: (item) => `${item}の甘いにおいが漂う。次に倒した敵がなついてきそうだ。`,
  charmAlready: "もう甘いにおいが漂っている。",
  omen: "強い気配がする……",
  /** @param {string} name @param {string} line */
  bossLine: (name, line) => `${name}「${line}」`,
  /** @param {string} name */
  bossOmen: (name) => `${name}が大きく息を吸い込んだ。足元に赤い光が走る！`,
  /** @param {string} name */
  bossBlast: (name) => `${name}の突風が吹き荒れた！`,
  /** @param {string} name @param {string} into */
  bossPhase: (name, into) => `${name}の繭が裂け、${into}が姿を現した！`,
  candleLit: "燭台に火が灯った。闇が少し薄れた。",
  /** @param {string} name */
  candleSnuff: (name) => `${name}が燭台の火を吸い込んだ！`,
  /** @param {string} name @param {string} line */
  midbossLine: (name, line) => `${name}「${line}」`,
  /** @param {string} name */
  midbossSplit: (name) => `${name}は 2 つに分かれた！`,
  /** @param {string} name */
  midbossSummon: (name) => `${name}が手下を呼んだ！`,
  /** @param {string} name */
  midbossBlink: (name) => `${name}はゆらりと消え、離れた所に現れた。`,
  alliesRetreat: "仲間が後に続いた。",
  alliesStuck: "仲間が敵に近づけない",
  /** @param {string} name @param {string} tactic */
  tacticSet: (name, tactic) => `${name}の作戦: ${tactic}`,
  /** @param {string} tactic */
  tacticAll: (tactic) => `全員の作戦: ${tactic}`,
});

/**
 * 仲間の作戦の名前（GD 26.6）。short はカードのボタンに出す短い名前
 * @type {Readonly<Record<import("./rules.js").Tactic, { name: string, short: string }>>}
 */
export const TACTIC_NAMES = Object.freeze({
  together: Object.freeze({ name: "いっしょに戦う", short: "戦う" }),
  follow: Object.freeze({ name: "ついてきて", short: "ついて" }),
  free: Object.freeze({ name: "自由に戦う", short: "自由" }),
});

/** 作戦の画面まわりの文言 */
export const TACTIC_TEXT = Object.freeze({
  /** @param {string} tactic */
  cardTip: (tactic) => `作戦: ${tactic}（押すと切り替え）`,
  /** @param {string} tactic */
  allButton: (tactic) => `全員: ${tactic}`,
  allTip: "全員の作戦をまとめて切り替える{（R キー。P のあと番号キーで 1 体ずつ）}",
});
