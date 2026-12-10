// ログの日本語の文言（GD 7 章）。core はここから文を作る。

/** 色違いの印（名前の横） */
export const SHINY_MARK = "✦";

/** 中ボスの印（名前の横） */
export const MIDBOSS_MARK = "◆";

export const MESSAGES = Object.freeze({
  /** @param {number} floor */
  arrive: (floor) => `${floor}F に降り立った。`,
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
  playerDown: "あなたは力尽きた……",
  bossArrive: "奥から重い足音が響く。この階の主がいる……",
  /** @param {string} name */
  bossRoomEnter: (name) => `${name}が鉄の羽を震わせた。「小さき者よ、ここで錆びて眠れ」`,
  /** @param {string} name */
  cleared: (name) => `${name}を打ち倒した！ ダンジョンを踏破した！`,
  /** @param {number} level */
  levelUp: (level) => `レベルが上がった！ Lv ${level} になった。`,
  /** @param {number} satiety 20 か 0 */
  hunger: (satiety) => (satiety === 0 ? "お腹が空きすぎて体力が削れていく……" : "お腹が空いてきた。"),
  starveDown: "空腹のまま力尽きた……",
  /** @param {string} name */
  pickUp: (name) => `${name}を拾った。`,
  /** @param {string} name */
  dropItem: (name) => `${name}を足元に置いた。`,
  /** @param {string} name */
  bagFull: (name) => `持ち物がいっぱいで${name}を拾えない。`,
  /** @param {string} name @param {number} amount */
  healed: (name, amount) => `${name}を使った。HP が ${amount} 回復した。`,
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
  ailText: Object.freeze({ sleep: "眠ってしまった", poison: "毒におかされた", bind: "足を止められた" }),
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
  /** @param {string} ally @param {number} level */
  allyLevelUp: (ally, level) => `${ally}は Lv ${level} になった。`,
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
  /** @param {string} name */
  allyWarp: (name) => `${name}が追いついてきた。`,
  you: "あなた",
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
});
