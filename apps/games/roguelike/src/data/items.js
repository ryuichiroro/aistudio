// アイテムと装備品（GD 9 章・9.1）。増やすときはここに 1 件足し、絵を data/sprites に足す。効果の種類ごとの処理は core/items.js・core/equipment.js。

import { GUARD_GEAR, LUCK_GEAR, MORE_GEAR, TRADE_GEAR } from "./gear-more.js";
import { NUSHI_GEAR } from "./nushi-gear.js";
import { LORD_GEAR } from "./lord-gear.js";

/**
 * @typedef {"heal" | "healFull" | "healParty" | "food" | "throw" | "blast" | "sleep" | "boost" | "warp" | "recruit" | "reveal" | "equip"
 *   | "cure" | "guard" | "weaken" | "poisonFog" | "pierce" | "bomb" | "banish" | "exp" | "allyExp" | "refresh" | "lure"
 *   | "callback" | "revive" | "snare" | "charm" | "snack" | "lull"} ItemEffect
 * heal: HP +amount / healFull: HP 全回復 / healParty: 自分と仲間全員の HP +amount / food: 満腹度 +amount /
 * throw: 方向を選んで投げ、直線上（range マスまで）の最初の敵に amount ダメージ（仲間は飛び越える） / blast: 見えている敵すべてに amount ダメージ /
 * sleep: 見えている敵すべてが turns ターン動けない / boost: turns ターン、自分と仲間の攻撃 ×amount / warp: 同じ階の空いた床へ跳ぶ /
 * recruit: この階の仲間率 +amount / reveal: この階の地形をすべて表示し、大ボスの部屋を地図で赤くする / equip: 装備品（slot に着ける） /
 * （P16）cure: 自分と仲間の状態異常を治す / guard: turns ターン、自分と仲間の防御 ×amount / weaken: 見えている敵の攻撃を turns ターン ×amount /
 * poisonFog: 見えている敵すべてを turns ターン毒に / pierce: 投げて直線上（range マスまで）の敵すべてに amount ダメージ /
 * bomb: 投げて最初に当たった敵とその周り radius マスの敵に amount ダメージ / banish: 見えている敵（中ボス・ボスを除く）を同じ階のどこかへ飛ばす /
 * exp: 次の Lv までの幅 × amount の経験値 / allyExp: 仲間全員がそれぞれ同じだけ得る / refresh: 自分と仲間のスキルをすぐ使えるようにする /
 * （P27）lure: この階の間、ぬしの出現率 ×amount（GD 32 章） /
 * （P33b。GD 40 章）callback: いちばん最後に倒れた仲間を HP amount 倍で呼び戻す / revive: 持っているだけで、倒れたとき一度だけ HP amount 倍で立ち上がる /
 * snare: 投げて最初の敵を turns ターン足止め / charm: 次に倒した敵が必ず仲間になりたがる /
 * （GD 142 章）snack: 主人公の HP と満腹度を +amount / lull: 投げて最初の敵を turns ターン眠らせる（攻撃で覚める）
 */
/**
 * @typedef {"slowHunger" | "regen" | "recruit" | "drain" | "poisonHit" | "crit" | "armorBreak" | "thorns" | "evade" | "ailWard" | "expUp" | "endure" | "hunter" | "slayer" | "haste"
 *   | "sleepHit" | "bindHit" | "doubleHit" | "desperate" | "cleave" | "shell" | "bindBack" | "resolve" | "counter" | "killHeal" | "potionUp" | "firstStrike" | "leadUp" | "skillUp" | "retaliate"} Special
 * 装備の特殊効果（量は amount）。slowHunger: 満腹度の減りが 1/amount（パーティの誰が着けてもよい） / regen: 自然回復 amount 倍 / recruit: 仲間率 +amount /
 * （P16・攻撃スキルも含む）drain: 与えたダメージの amount 倍を回復 / poisonHit: amount の確率で相手を turns ターン毒に / crit: amount の確率でダメージ 2 倍 / armorBreak: 相手の防御を amount 割だけ無視 /
 * （P16・敵の通常の攻撃に）thorns: 受けたダメージの amount 倍を返す / evade: amount の確率でかわす /
 * ailWard: 状態異常にならない / expUp: 得る経験値 ×amount / endure: HP が最大の amount 以上あれば、倒れるほどの一撃を HP 1 で耐える /
 * （P33b。hunter・slayer は攻撃スキルも含む）hunter: 普通の敵へのダメージ ×amount / slayer: 中ボス・大ボス・ぬしへのダメージ ×amount / haste: スキルのクールタイム −amount（最低 1） /
 * （GD 70 章・攻撃スキルも含む）sleepHit・bindHit: amount の確率で相手を turns（強敵は strongTurns）ターン眠り・足止めに / doubleHit: ダメージの amount 倍でもう一度 / desperate: HP が半分以下ならダメージ ×amount /
 * cleave: 隣のほかの敵にもダメージの amount 倍 / firstStrike: HP が満タンの敵へのダメージ ×amount /
 * （敵の通常の攻撃に）shell: HP が満タンなら受けるダメージ −amount / resolve: HP が半分以下なら −amount / bindBack: 受けると amount の確率で相手を足止め / counter: 外れると攻撃 ×amount で反撃 / retaliate: 当たると自分の防御 ×amount のダメージで反撃（GD 171 章） /
 * killHeal: 敵を倒すと最大 HP の amount 倍を回復 / potionUp: 量の決まった回復アイテム ×amount（誰が着けてもよい） / leadUp: 仲間の攻撃とスキル +amount（誰が着けてもよい） / skillUp: 攻撃するスキル +amount
 */

/**
 * @typedef {object} ItemKind
 * @property {string} id state に入る識別子
 * @property {boolean} [quick] 使ってもターンが進まないなら true（乱数を使わない効果だけ。GD 148 章）
 * @property {string} name 表示名
 * @property {string} description 効果の説明（持ち物のツールチップに出す。数値を変えたらここも直す）
 * @property {ItemEffect} effect 効果の種類
 * @property {number} amount 効果の量（意味は effect ごと。使わないものは 0）
 * @property {number} weight 同じレア度の中での出現の重み（0 なら床には出ない）
 * @property {number} [turns] 続くターン数（sleep・boost・snare など）
 * @property {number} [strongTurns] 中ボス・大ボスに効くターン数（sleep・snare）
 * @property {number} [range] 届くマス数（throw・pierce・bomb）
 * @property {number} [radius] 巻き込む範囲（bomb）
 * @property {"rare" | "legendary" | "epic"} [rarity] レア度: レア / レジェンダリー / エピック（省略はコモン。GD 71 章。名前の色が変わる）
 * @property {"weapon" | "armor" | "accessory"} [slot] 装備の枠（equip）
 * @property {{ atk?: number, def?: number, hp?: number, spd?: number, luk?: number }} [bonus] 能力値の補正（equip）
 * @property {Special} [special] 装備の特殊効果（equip。量は amount）
 * @property {boolean} [heroOnly] 主人公だけが着けられる装備なら true（仲間には着けられない。GD 156 章）
 */

/** @type {readonly Readonly<ItemKind>[]} */
export const ITEMS = Object.freeze([
  Object.freeze({ id: "herb", name: "薬草", description: "HP を 30 回復する（仲間にも使える）", effect: "heal", amount: 30, weight: 22 }),
  Object.freeze({ id: "highherb", name: "上薬草", description: "HP を 60 回復する（仲間にも使える）", effect: "heal", amount: 60, weight: 14 }),
  Object.freeze({ id: "fruit", name: "命の果実", description: "HP を全回復する（仲間にも使える）", effect: "healFull", amount: 0, weight: 5, rarity: "legendary" }),
  Object.freeze({ id: "tonic", name: "分かち薬", description: "自分と仲間全員の HP を 50 回復する", effect: "healParty", amount: 50, weight: 10, rarity: "rare" }),
  Object.freeze({ id: "bread", name: "保存パン", description: "満腹度を 50 回復する", effect: "food", amount: 50, weight: 7 }),
  Object.freeze({ id: "porridge", name: "山盛り粥", description: "満腹度を 100 回復する", effect: "food", amount: 100, weight: 3, rarity: "rare" }),
  Object.freeze({ id: "pebble", name: "つぶて石", description: "向きを選んで投げる。まっすぐ 10 マスまでの最初の敵に 15 ダメージ（仲間は飛び越える）", effect: "throw", amount: 15, range: 10, weight: 7 }),
  Object.freeze({ id: "honeycake", name: "蜜餅", description: "自分の HP と満腹度を 20 ずつ回復する", effect: "snack", amount: 20, weight: 6 }),
  Object.freeze({ id: "dozeball", name: "うたた寝玉", description: "向きを選んで投げる。まっすぐ 10 マスまでの最初の敵を 4 ターン眠らせる（攻撃を受けると起きるが、その一撃はダメージ 1.5 倍。中ボス・ボスは 2 ターン。仲間は飛び越える）", effect: "lull", amount: 0, turns: 4, strongTurns: 2, range: 10, weight: 6 }),
  Object.freeze({ id: "thunder", name: "轟きの札", description: "見えている敵すべてに 20 ダメージ", effect: "blast", amount: 20, weight: 4, rarity: "legendary" }),
  Object.freeze({ id: "dust", name: "眠り粉", description: "見えている敵すべてを 5 ターン眠らせる（攻撃を受けると起きるが、その一撃はダメージ 1.5 倍。中ボス・ボスは 2 ターン）", effect: "sleep", amount: 0, turns: 5, strongTurns: 2, weight: 4, rarity: "legendary" }),
  Object.freeze({ id: "incense", name: "奮い立ちの香", description: "30 ターンの間、自分と仲間の攻撃が 1.5 倍になる", effect: "boost", amount: 1.5, turns: 30, weight: 6, rarity: "rare" }),
  Object.freeze({ id: "leap", name: "跳び札", description: "同じ階の空いた床へどこかに跳ぶ（仲間はあとで追いつく）", effect: "warp", amount: 0, weight: 3 }),
  Object.freeze({ id: "flute", name: "招き笛", description: "この階にいる間、倒したモンスターが仲間になりやすくなる（+25%）", effect: "recruit", amount: 0.25, weight: 5, rarity: "rare" }),
  Object.freeze({ id: "chart", name: "見通しの紙", description: "この階の地形をすべて明らかにする。大ボスの部屋は地図に赤く出る", effect: "reveal", amount: 0, weight: 3 }),
  Object.freeze({ id: "club", name: "樫の棍", description: "武器。攻撃 +3", effect: "equip", slot: "weapon", bonus: Object.freeze({ atk: 3 }), amount: 0, weight: 4 }),
  Object.freeze({ id: "dagger", name: "鋼の短刀", description: "武器。攻撃 +6", effect: "equip", slot: "weapon", bonus: Object.freeze({ atk: 6 }), amount: 0, weight: 12, rarity: "rare" }),
  Object.freeze({ id: "greatsword", name: "黒鉄の大剣", description: "武器。攻撃 +11", effect: "equip", slot: "weapon", bonus: Object.freeze({ atk: 11 }), amount: 0, weight: 3, rarity: "legendary" }),
  Object.freeze({ id: "vest", name: "革の胸当て", description: "防具。防御 +3", effect: "equip", slot: "armor", bonus: Object.freeze({ def: 3 }), amount: 0, weight: 4 }),
  Object.freeze({ id: "scale", name: "鱗の鎧", description: "防具。防御 +6", effect: "equip", slot: "armor", bonus: Object.freeze({ def: 6 }), amount: 0, weight: 12, rarity: "rare" }),
  Object.freeze({ id: "ironmail", name: "黒鉄の鎧", description: "防具。防御 +11", effect: "equip", slot: "armor", bonus: Object.freeze({ def: 11 }), amount: 0, weight: 3, rarity: "legendary" }),
  Object.freeze({ id: "sash", name: "腹持ちの帯", description: "装飾。パーティの誰かが着けていれば、満腹度の減りが半分になる", effect: "equip", slot: "accessory", special: "slowHunger", amount: 2, weight: 3, rarity: "rare" }),
  Object.freeze({ id: "bangle", name: "癒やしの腕輪", description: "装飾。着けた者の自然回復が 2 倍になる", effect: "equip", slot: "accessory", special: "regen", amount: 2, weight: 3, rarity: "rare" }),
  Object.freeze({ id: "pendant", name: "絆の首飾り", description: "装飾。パーティの誰かが着けていれば仲間になりやすくなる（+10%）", effect: "equip", slot: "accessory", special: "recruit", amount: 0.1, weight: 3, rarity: "legendary" }),
  // P16 で足したアイテム（GD 19 章）
  Object.freeze({ id: "clearleaf", name: "清めの葉", description: "自分と仲間の毒・眠り・足止めを治す", effect: "cure", amount: 0, weight: 4 }),
  Object.freeze({ id: "hardincense", name: "堅めの香", description: "20 ターンの間、自分と仲間の防御が 1.5 倍になる", effect: "guard", amount: 1.5, turns: 20, weight: 6, rarity: "rare" }),
  Object.freeze({ id: "witherfog", name: "萎えの霧", description: "見えている敵すべての攻撃が 10 ターンの間 0.6 倍になる", effect: "weaken", amount: 0.6, turns: 10, weight: 6, rarity: "rare" }),
  Object.freeze({ id: "bitterball", name: "苦よもぎ玉", description: "見えている敵すべてを 8 ターン毒にする", effect: "poisonFog", amount: 0, turns: 8, weight: 6, rarity: "rare" }),
  Object.freeze({ id: "piercer", name: "貫き矢", description: "向きを選んで放つ。まっすぐ 10 マスまでの敵すべてに 18 ダメージ（仲間は飛び越える）", effect: "pierce", amount: 18, range: 10, weight: 3, rarity: "rare" }),
  Object.freeze({ id: "clearbell", name: "澄み鈴", description: "自分と仲間のスキルをすぐにまた使えるようにする。使ってもターンは進まない", effect: "refresh", quick: true, amount: 0, weight: 4, rarity: "rare" }),
  Object.freeze({ id: "burstball", name: "はぜ玉", description: "向きを選んで投げる。最初に当たった敵とその周り 1 マスの敵に 25 ダメージ", effect: "bomb", amount: 25, range: 10, radius: 1, weight: 4, rarity: "legendary" }),
  Object.freeze({ id: "nushilure", name: "主寄せの香炉", description: "焚くと、この階の間ぬしが 8 倍現れやすくなる", effect: "lure", amount: 8, weight: 2, rarity: "legendary" }),
  Object.freeze({ id: "banishcard", name: "払い札", description: "見えている敵（中ボス・ボスを除く）を同じ階のどこかへ飛ばす", effect: "banish", amount: 0, weight: 4, rarity: "legendary" }),
  Object.freeze({ id: "oldnotes", name: "古老の手記", description: "読むと経験値を得る（今の Lv から次の Lv までの幅の 80%。仲間にも使える）", effect: "exp", amount: 0.8, weight: 3, rarity: "legendary" }),
  Object.freeze({ id: "growdrop", name: "育ての雫", description: "仲間全員が経験値を得る（それぞれ、今の Lv から次の Lv までの幅の 80%）", effect: "allyExp", amount: 0.8, weight: 3, rarity: "legendary" }),
  // P16 で足した装備（GD 19 章）。攻める効果は攻撃スキルにも効く
  Object.freeze({ id: "fangknife", name: "吸い牙の小刀", description: "武器。攻撃 +4。攻撃で与えたダメージの 25% を回復する", effect: "equip", slot: "weapon", bonus: Object.freeze({ atk: 4 }), special: "drain", amount: 0.25, weight: 4, rarity: "rare" }),
  Object.freeze({ id: "venomsickle", name: "毒草の鎌", description: "武器。攻撃 +5。攻撃が当たると 30% で相手を 4 ターン毒にする", effect: "equip", slot: "weapon", bonus: Object.freeze({ atk: 5 }), special: "poisonHit", amount: 0.3, turns: 4, weight: 4, rarity: "rare" }),
  Object.freeze({ id: "thunderspear", name: "雷鳴の槍", description: "武器。攻撃 +8。攻撃が 20% で 2 倍のダメージになる", effect: "equip", slot: "weapon", bonus: Object.freeze({ atk: 8 }), special: "crit", amount: 0.2, weight: 3, rarity: "legendary" }),
  Object.freeze({ id: "starsplitter", name: "星砕きの斧", description: "武器。攻撃 +16。攻撃で相手の防御を 70% 無視する", effect: "equip", slot: "weapon", bonus: Object.freeze({ atk: 16 }), special: "armorBreak", amount: 0.7, weight: 1, rarity: "epic" }),
  Object.freeze({ id: "thorncloak", name: "茨の外套", description: "防具。防御 +4。敵の通常の攻撃で受けたダメージの 30% を返す", effect: "equip", slot: "armor", bonus: Object.freeze({ def: 4 }), special: "thorns", amount: 0.3, weight: 4, rarity: "rare" }),
  Object.freeze({ id: "mistrobe", name: "霧織りの衣", description: "防具。防御 +3。敵の通常の攻撃とスキルを 15% でかわす", effect: "equip", slot: "armor", bonus: Object.freeze({ def: 3 }), special: "evade", amount: 0.15, weight: 4, rarity: "rare" }),
  Object.freeze({ id: "dragonmail", name: "竜骨の鎧", description: "防具。防御 +16、最大 HP +30。状態異常にならない", effect: "equip", slot: "armor", bonus: Object.freeze({ def: 16, hp: 30 }), special: "ailWard", amount: 1, weight: 1, rarity: "epic" }),
  Object.freeze({ id: "anklet", name: "健脚の足輪", description: "装飾。最大 HP +20", effect: "equip", slot: "accessory", bonus: Object.freeze({ hp: 20 }), amount: 0, weight: 4, rarity: "rare" }),
  Object.freeze({ id: "earring", name: "学びの耳飾り", description: "装飾。着けた者が得る経験値が 1.5 倍になる", effect: "equip", slot: "accessory", special: "expUp", amount: 1.5, weight: 3, rarity: "legendary" }),
  Object.freeze({ id: "talisman", name: "不屈の護符", description: "装飾。防御 +4、最大 HP +30。HP が最大の 30% 以上あれば、倒れるほどの一撃を HP 1 で耐える", effect: "equip", slot: "accessory", bonus: Object.freeze({ def: 4, hp: 30 }), special: "endure", amount: 0.3, weight: 1, rarity: "epic" }),
  // P33b で足したアイテムと装備（GD 40 章）
  Object.freeze({ id: "snare", name: "縛り縄", description: "向きを選んで投げる。まっすぐ 10 マスまでの最初の敵を 4 ターン足止めする（中ボス・ボスは 2 ターン。仲間は飛び越える）", effect: "snare", amount: 0, turns: 4, strongTurns: 2, range: 10, weight: 5, rarity: "rare" }),
  Object.freeze({ id: "charmdango", name: "なつき団子", description: "次に倒した敵が必ず仲間になりたがる（ぬし・中ボス・ボスを除く）", effect: "charm", amount: 0, weight: 3, rarity: "legendary" }),
  Object.freeze({ id: "homebell", name: "帰り鈴", description: "いちばん最後に倒れた仲間を HP 50% で呼び戻す（仲間に空きがあるとき）", effect: "callback", amount: 0.5, weight: 3, rarity: "legendary" }),
  Object.freeze({ id: "lifelamp", name: "命つなぎの灯", description: "持っているだけでよい。倒れたとき一度だけ HP 50% で立ち上がる（使うと消える）", effect: "revive", amount: 0.5, weight: 1, rarity: "epic" }),
  Object.freeze({ id: "hatchet", name: "狩人の鉈", description: "武器。攻撃 +4。攻撃で普通の敵へのダメージが 1.3 倍になる", effect: "equip", slot: "weapon", bonus: Object.freeze({ atk: 4 }), special: "hunter", amount: 1.3, weight: 4, rarity: "rare" }),
  Object.freeze({ id: "kingblade", name: "王討ちの剣", description: "武器。攻撃 +6。攻撃で中ボス・ボス・ぬしへのダメージが 1.3 倍になる", effect: "equip", slot: "weapon", bonus: Object.freeze({ atk: 6 }), special: "slayer", amount: 1.3, weight: 3, rarity: "legendary" }),
  Object.freeze({ id: "swiftsocks", name: "疾風の足袋", description: "装飾。速さ +4（素早い敵に 2 回動かれにくい。仲間なら 2 回動きやすい）", effect: "equip", slot: "accessory", bonus: Object.freeze({ spd: 4 }), amount: 0, weight: 3, rarity: "legendary" }),
  Object.freeze({ id: "hourring", name: "時縮めの指輪", description: "装飾。着けた者のスキルのクールタイムが 1 短くなる（最低 1）", effect: "equip", slot: "accessory", special: "haste", amount: 1, weight: 3, rarity: "legendary" }),
  // 運が上がる装飾（GD 54 章。説明の % は LUCK から）
  Object.freeze({ id: "cloverclasp", name: "四つ葉の留め具", description: "装飾。運 +6（会心と回避 +6%、命中 +3%）", effect: "equip", slot: "accessory", bonus: Object.freeze({ luk: 6 }), amount: 0, weight: 3, rarity: "rare" }),
  Object.freeze({ id: "starshard", name: "流れ星のかけら", description: "装飾。運 +12（会心と回避 +12%、命中 +6%）", effect: "equip", slot: "accessory", bonus: Object.freeze({ luk: 12 }), amount: 0, weight: 3, rarity: "legendary" }),
  ...TRADE_GEAR, // 何かを犠牲にするコモンの装備（GD 151 章）
  ...MORE_GEAR, // 個性のある装備（GD 70 章）
  ...LUCK_GEAR, // 運を伸ばす武器と防具（GD 170 章）
  ...GUARD_GEAR, // 鉄壁反撃の防具（GD 171 章）
  ...Object.values(NUSHI_GEAR), // ぬしだけが落とす装備（GD 53 章）
  ...LORD_GEAR, // ぬし専用モンスターが落とす装備（GD 91 章）
]);

/** レア度の低い順 */
export const RARITIES = Object.freeze(/** @type {const} */ (["common", "rare", "legendary", "epic"]));

/** 階ごとのレア度の出やすさ（%。どの階でも全部のレア度が出て、高いものほど出にくい。GD 73・143 章。RARITIES の順、1 階から。表より深い階は最後の行）。先にレア度を決め、その中で weight に従って 1 つ選ぶ */
export const RARITY_RATES = Object.freeze([
  Object.freeze([70, 25, 4.5, 0.5]),
  Object.freeze([60, 32, 7.2, 0.8]),
  Object.freeze([50, 37, 11.5, 1.5]),
  Object.freeze([44, 38, 16, 2]),
  Object.freeze([40, 39, 18.5, 2.5]),
]);

/** 階によって出やすさが変わるアイテムの割合（重みに掛ける。1 階から。表より深い階は最後の値。GD 119 章）: handy 序盤を助けるコモン（GD 142 章） / early すぐ力不足になる基本の品 / middle 2〜3 階でいちばん出る +6 の装備 / mild 威力が決まっていて、敵の HP に追いつかれる攻撃の品 / herb 2 階までの薬草 / late 3 階から薬草の代わりに出る上薬草（GD 130 章） */
export const ITEM_FADES = Object.freeze({
  handy: Object.freeze({ ids: Object.freeze(["honeycake", "dozeball"]), rates: Object.freeze([1, 0.85, 0.7, 0.5, 0.35]) }),
  early: Object.freeze({ ids: Object.freeze(["pebble", "club", "vest", ...TRADE_GEAR.map((g) => g.id)]), rates: Object.freeze([1, 0.7, 0.45, 0.25, 0.15]) }),
  middle: Object.freeze({ ids: Object.freeze(["dagger", "scale"]), rates: Object.freeze([1, 1, 0.8, 0.5, 0.3]) }),
  mild: Object.freeze({ ids: Object.freeze(["piercer", "thunder", "burstball"]), rates: Object.freeze([1, 1, 0.75, 0.5, 0.35]) }),
  herb: Object.freeze({ ids: Object.freeze(["herb"]), rates: Object.freeze([1, 1, 0, 0, 0]) }),
  late: Object.freeze({ ids: Object.freeze(["highherb"]), rates: Object.freeze([0, 0, 1, 1, 1]) }),
});

/** 階に置くコモンの装備の数の倍率（整数。増えた分は別の床に足す。GD 152 章） */
export const PLAIN_GEAR_RATE = 2;

/** 深い階で余るコモンと、そのまま出る割合（1 階から。表より深い階は最後の値）。残りは、食べ物以外のレアの使うアイテムに替わる（ほかのコモンを増やさないため。GD 131 章）。コモンの装備は 3 階から出ず、レアの装備に替わる（GD 150 章） */
export const ITEM_SWAPS = Object.freeze(/** @type {Record<string, readonly number[]>} */ ({
  bread: Object.freeze([1, 0.9, 0.8, 0.7, 0.6]),
  clearleaf: Object.freeze([1, 0.65, 0.45, 0.35, 0.3]),
  club: Object.freeze([1, 1, 0, 0, 0]),
  vest: Object.freeze([1, 1, 0, 0, 0]),
  ...Object.fromEntries(TRADE_GEAR.map((g) => [g.id, Object.freeze([1, 1, 0, 0, 0])])),
}));

/**
 * その階での、アイテムの出現の重み（同じレア度の中で比べる）。
 * @param {Readonly<ItemKind>} item
 * @param {number} floor
 * @returns {number}
 */
export function itemWeight(item, floor) {
  const fade = Object.values(ITEM_FADES).find((f) => f.ids.includes(item.id));
  return item.weight * (fade ? fade.rates[Math.min(fade.rates.length, Math.max(1, floor)) - 1] : 1);
}

/** 使うときに向きを選ぶ効果 */
const AIMED = Object.freeze(["throw", "pierce", "bomb", "snare", "lull"]);

/**
 * 使うときに向きを選ぶアイテムか（投げる・放つもの）。
 * @param {Readonly<ItemKind>} item
 * @returns {boolean}
 */
export function isAimed(item) {
  return AIMED.includes(item.effect);
}

/** 使う相手（自分か仲間 1 体）を選べる効果（GD 45 章） */
const GIVEN = Object.freeze(["heal", "healFull", "exp"]);

/**
 * 使う相手（自分か仲間 1 体）を選べるアイテムか。
 * @param {Readonly<ItemKind>} item
 * @returns {boolean}
 */
export function isGiven(item) {
  return GIVEN.includes(item.effect);
}

/**
 * id からアイテムを引く。
 * @param {string} id
 * @returns {Readonly<ItemKind>}
 */
export function itemById(id) {
  const found = ITEMS.find((i) => i.id === id);
  if (!found) throw new Error(`itemById: 不明なアイテム ${id}`);
  return found;
}

/**
 * 個数を添えた名前（1 つなら名前だけ）。
 * @param {string} name
 * @param {number} n
 * @returns {string}
 */
export const withCount = (name, n) => (n > 1 ? `${name} ×${n}` : name);
