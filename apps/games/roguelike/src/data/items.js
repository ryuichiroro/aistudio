// アイテムと装備品（GD 9 章・9.1）。増やすときはここに 1 件足し、絵を data/sprites に足す。効果の種類ごとの処理は core/items.js・core/equipment.js。

/**
 * @typedef {"heal" | "healFull" | "healParty" | "food" | "throw" | "blast" | "sleep" | "boost" | "warp" | "recruit" | "reveal" | "equip"
 *   | "cure" | "guard" | "weaken" | "poisonFog" | "pierce" | "bomb" | "banish" | "exp" | "allyExp" | "refresh" | "lure"} ItemEffect
 * heal: HP +amount / healFull: HP 全回復 / healParty: 自分と仲間全員の HP +amount / food: 満腹度 +amount /
 * throw: 方向を選んで投げ、直線上（range マスまで）の最初の敵に amount ダメージ（仲間は飛び越える） / blast: 見えている敵すべてに amount ダメージ /
 * sleep: 見えている敵すべてが turns ターン動けない / boost: turns ターン、自分と仲間の攻撃 ×amount / warp: 同じ階の空いた床へ跳ぶ /
 * recruit: この階の仲間率 +amount / reveal: この階の地形をすべて表示 / equip: 装備品（slot に着ける） /
 * （P16）cure: 自分と仲間の状態異常を治す / guard: turns ターン、自分と仲間の防御 ×amount / weaken: 見えている敵の攻撃を turns ターン ×amount /
 * poisonFog: 見えている敵すべてを turns ターン毒に / pierce: 投げて直線上（range マスまで）の敵すべてに amount ダメージ /
 * bomb: 投げて最初に当たった敵とその周り radius マスの敵に amount ダメージ / banish: 見えている敵（中ボス・ボスを除く）を同じ階のどこかへ飛ばす /
 * exp: 経験値 +amount / allyExp: 仲間全員の経験値 +amount / refresh: 自分と仲間のスキルをすぐ使えるようにする /
 * （P27）lure: この階の間、ぬしの出現率 ×amount（GD 32 章）
 */
/**
 * @typedef {"slowHunger" | "regen" | "recruit" | "drain" | "poisonHit" | "crit" | "armorBreak" | "thorns" | "evade" | "ailWard" | "expUp" | "endure"} Special
 * 装備の特殊効果（量は amount）。slowHunger: 満腹度の減りが 1/amount / regen: 自然回復 amount 倍 / recruit: 仲間率 +amount /
 * （P16・通常の攻撃だけ）drain: 与えたダメージの amount 倍を回復 / poisonHit: amount の確率で相手を turns ターン毒に / crit: amount の確率でダメージ 2 倍 / armorBreak: 相手の防御を amount 割だけ無視 /
 * （P16・敵の通常の攻撃に）thorns: 受けたダメージの amount 倍を返す / evade: amount の確率でかわす /
 * ailWard: 状態異常にならない / expUp: 得る経験値 ×amount / endure: HP が最大の amount 以上あれば、倒れるほどの一撃を HP 1 で耐える
 */

/**
 * @typedef {object} ItemKind
 * @property {string} id state に入る識別子
 * @property {string} name 表示名
 * @property {string} description 効果の説明（持ち物のツールチップに出す。数値を変えたらここも直す）
 * @property {ItemEffect} effect 効果の種類
 * @property {number} amount 効果の量（意味は effect ごと。使わないものは 0）
 * @property {number} weight 出現の重み
 * @property {number} [minFloor] この階から出る（既定 1）
 * @property {number} [turns] 続くターン数（sleep・boost）
 * @property {number} [range] 届くマス数（throw・pierce・bomb）
 * @property {number} [radius] 巻き込む範囲（bomb）
 * @property {"rare"} [rarity] 装備の段階（省略はふつう。レアは名前の色を変える）
 * @property {"weapon" | "armor" | "accessory"} [slot] 装備の枠（equip）
 * @property {{ atk?: number, def?: number, hp?: number }} [bonus] 能力値の補正（equip）
 * @property {Special} [special] 装備の特殊効果（equip。量は amount）
 */

/** @type {readonly Readonly<ItemKind>[]} */
export const ITEMS = Object.freeze([
  Object.freeze({ id: "herb", name: "癒し草", description: "HP を 30 回復する", effect: "heal", amount: 30, weight: 30 }),
  Object.freeze({ id: "fruit", name: "命の果実", description: "HP を全回復する", effect: "healFull", amount: 0, weight: 6 }),
  Object.freeze({ id: "tonic", name: "分かち薬", description: "自分と仲間全員の HP を 20 回復する", effect: "healParty", amount: 20, weight: 10 }),
  Object.freeze({ id: "bread", name: "保存パン", description: "満腹度を 50 回復する", effect: "food", amount: 50, weight: 25 }),
  Object.freeze({ id: "porridge", name: "山盛り粥", description: "満腹度を 100 回復する", effect: "food", amount: 100, weight: 8 }),
  Object.freeze({ id: "pebble", name: "つぶて石", description: "向きを選んで投げる。まっすぐ 10 マスまでの最初の敵に 15 ダメージ（仲間は飛び越える）", effect: "throw", amount: 15, range: 10, weight: 14 }),
  Object.freeze({ id: "thunder", name: "轟きの札", description: "見えている敵すべてに 20 ダメージ", effect: "blast", amount: 20, weight: 6 }),
  Object.freeze({ id: "dust", name: "眠り粉", description: "見えている敵すべてが 5 ターン動けなくなる", effect: "sleep", amount: 0, turns: 5, weight: 8 }),
  Object.freeze({ id: "incense", name: "奮い立ちの香", description: "30 ターンの間、自分と仲間の攻撃が 1.5 倍になる", effect: "boost", amount: 1.5, turns: 30, weight: 8 }),
  Object.freeze({ id: "leap", name: "跳び札", description: "同じ階の空いた床へどこかに跳ぶ（仲間はあとで追いつく）", effect: "warp", amount: 0, weight: 10 }),
  Object.freeze({ id: "flute", name: "招き笛", description: "この階にいる間、倒したモンスターが仲間になりやすくなる（+25%）", effect: "recruit", amount: 0.25, weight: 12 }),
  Object.freeze({ id: "chart", name: "見通しの紙", description: "この階の地形をすべて明らかにする", effect: "reveal", amount: 0, weight: 15 }),
  Object.freeze({ id: "club", name: "樫の棍", description: "武器。攻撃 +3", effect: "equip", slot: "weapon", bonus: Object.freeze({ atk: 3 }), amount: 0, weight: 7 }),
  Object.freeze({ id: "dagger", name: "鋼の短刀", description: "武器。攻撃 +6", effect: "equip", slot: "weapon", bonus: Object.freeze({ atk: 6 }), amount: 0, weight: 5, minFloor: 2 }),
  Object.freeze({ id: "greatsword", name: "黒鉄の大剣", description: "武器。攻撃 +10", effect: "equip", slot: "weapon", bonus: Object.freeze({ atk: 10 }), amount: 0, weight: 3, minFloor: 4, rarity: "rare" }),
  Object.freeze({ id: "vest", name: "革の胸当て", description: "防具。防御 +3", effect: "equip", slot: "armor", bonus: Object.freeze({ def: 3 }), amount: 0, weight: 7 }),
  Object.freeze({ id: "scale", name: "鱗の鎧", description: "防具。防御 +6", effect: "equip", slot: "armor", bonus: Object.freeze({ def: 6 }), amount: 0, weight: 5, minFloor: 2 }),
  Object.freeze({ id: "ironmail", name: "黒鉄の鎧", description: "防具。防御 +10", effect: "equip", slot: "armor", bonus: Object.freeze({ def: 10 }), amount: 0, weight: 3, minFloor: 4, rarity: "rare" }),
  Object.freeze({ id: "sash", name: "腹持ちの帯", description: "装飾。満腹度の減りが半分になる（自分が着けたときだけ）", effect: "equip", slot: "accessory", special: "slowHunger", amount: 2, weight: 4, minFloor: 2 }),
  Object.freeze({ id: "bangle", name: "癒やしの腕輪", description: "装飾。着けた者の自然回復が 2 倍になる", effect: "equip", slot: "accessory", special: "regen", amount: 2, weight: 4, minFloor: 2 }),
  Object.freeze({ id: "pendant", name: "絆の首飾り", description: "装飾。パーティの誰かが着けていれば仲間になりやすくなる（+10%）", effect: "equip", slot: "accessory", special: "recruit", amount: 0.1, weight: 3, minFloor: 3, rarity: "rare" }),
  // P16 で足したアイテム（GD 19 章）
  Object.freeze({ id: "clearleaf", name: "清めの葉", description: "自分と仲間の毒・眠り・足止めを治す", effect: "cure", amount: 0, weight: 10 }),
  Object.freeze({ id: "hardincense", name: "堅めの香", description: "20 ターンの間、自分と仲間の防御が 1.5 倍になる", effect: "guard", amount: 1.5, turns: 20, weight: 7, minFloor: 2 }),
  Object.freeze({ id: "witherfog", name: "萎えの霧", description: "見えている敵すべての攻撃が 10 ターンの間 0.6 倍になる", effect: "weaken", amount: 0.6, turns: 10, weight: 7, minFloor: 2 }),
  Object.freeze({ id: "bitterball", name: "苦よもぎ玉", description: "見えている敵すべてを 8 ターン毒にする", effect: "poisonFog", amount: 0, turns: 8, weight: 6, minFloor: 2 }),
  Object.freeze({ id: "piercer", name: "貫き矢", description: "向きを選んで放つ。まっすぐ 10 マスまでの敵すべてに 18 ダメージ（仲間は飛び越える）", effect: "pierce", amount: 18, range: 10, weight: 7, minFloor: 2 }),
  Object.freeze({ id: "clearbell", name: "澄み鈴", description: "自分と仲間のスキルをすぐにまた使えるようにする", effect: "refresh", amount: 0, weight: 6, minFloor: 2 }),
  Object.freeze({ id: "burstball", name: "はぜ玉", description: "向きを選んで投げる。最初に当たった敵とその周り 1 マスの敵に 25 ダメージ", effect: "bomb", amount: 25, range: 10, radius: 1, weight: 5, minFloor: 3 }),
  Object.freeze({ id: "nushilure", name: "主寄せの香炉", description: "焚くと、この階の間ぬしが 8 倍現れやすくなる", effect: "lure", amount: 8, weight: 2, minFloor: 2 }),
  Object.freeze({ id: "banishcard", name: "払い札", description: "見えている敵（中ボス・ボスを除く）を同じ階のどこかへ飛ばす", effect: "banish", amount: 0, weight: 5, minFloor: 3 }),
  Object.freeze({ id: "oldnotes", name: "古老の手記", description: "読むと経験値を 50 得る", effect: "exp", amount: 50, weight: 4, minFloor: 3 }),
  Object.freeze({ id: "growdrop", name: "育ての雫", description: "仲間全員が経験値を 50 得る", effect: "allyExp", amount: 50, weight: 4, minFloor: 3 }),
  // P16 で足した装備（GD 19 章）。特殊効果は通常の攻撃（と敵の通常の攻撃）にだけ効く
  Object.freeze({ id: "fangknife", name: "吸い牙の小刀", description: "武器。攻撃 +4。通常の攻撃で与えたダメージの 25% を回復する", effect: "equip", slot: "weapon", bonus: Object.freeze({ atk: 4 }), special: "drain", amount: 0.25, weight: 4, minFloor: 2 }),
  Object.freeze({ id: "venomsickle", name: "毒草の鎌", description: "武器。攻撃 +5。通常の攻撃が当たると 30% で相手を 4 ターン毒にする", effect: "equip", slot: "weapon", bonus: Object.freeze({ atk: 5 }), special: "poisonHit", amount: 0.3, turns: 4, weight: 4, minFloor: 2 }),
  Object.freeze({ id: "thunderspear", name: "雷鳴の槍", description: "武器。攻撃 +8。通常の攻撃が 20% で 2 倍のダメージになる", effect: "equip", slot: "weapon", bonus: Object.freeze({ atk: 8 }), special: "crit", amount: 0.2, weight: 3, minFloor: 3, rarity: "rare" }),
  Object.freeze({ id: "starsplitter", name: "星砕きの斧", description: "武器。攻撃 +12。通常の攻撃で相手の防御を 50% 無視する", effect: "equip", slot: "weapon", bonus: Object.freeze({ atk: 12 }), special: "armorBreak", amount: 0.5, weight: 2, minFloor: 4, rarity: "rare" }),
  Object.freeze({ id: "thorncloak", name: "茨の外套", description: "防具。防御 +4。敵の通常の攻撃で受けたダメージの 30% を返す", effect: "equip", slot: "armor", bonus: Object.freeze({ def: 4 }), special: "thorns", amount: 0.3, weight: 4, minFloor: 2 }),
  Object.freeze({ id: "mistrobe", name: "霧織りの衣", description: "防具。防御 +3。敵の通常の攻撃を 15% でかわす", effect: "equip", slot: "armor", bonus: Object.freeze({ def: 3 }), special: "evade", amount: 0.15, weight: 3, minFloor: 3 }),
  Object.freeze({ id: "dragonmail", name: "竜骨の鎧", description: "防具。防御 +12。毒・眠り・足止めにならない", effect: "equip", slot: "armor", bonus: Object.freeze({ def: 12 }), special: "ailWard", amount: 1, weight: 2, minFloor: 4, rarity: "rare" }),
  Object.freeze({ id: "anklet", name: "健脚の足輪", description: "装飾。最大 HP +20", effect: "equip", slot: "accessory", bonus: Object.freeze({ hp: 20 }), amount: 0, weight: 4 }),
  Object.freeze({ id: "earring", name: "学びの耳飾り", description: "装飾。着けた者が得る経験値が 1.5 倍になる", effect: "equip", slot: "accessory", special: "expUp", amount: 1.5, weight: 3, minFloor: 2 }),
  Object.freeze({ id: "talisman", name: "不屈の護符", description: "装飾。HP が最大の 50% 以上あれば、倒れるほどの一撃を HP 1 で耐える", effect: "equip", slot: "accessory", special: "endure", amount: 0.5, weight: 2, minFloor: 4, rarity: "rare" }),
]);

/** 中ボスが落とす物（GD 4.1）: アイテム id と重み。装備品かレアなアイテム */
export const MIDBOSS_DROPS = Object.freeze([
  Object.freeze({ id: "greatsword", weight: 3 }),
  Object.freeze({ id: "ironmail", weight: 3 }),
  Object.freeze({ id: "pendant", weight: 2 }),
  Object.freeze({ id: "dagger", weight: 2 }),
  Object.freeze({ id: "scale", weight: 2 }),
  Object.freeze({ id: "fruit", weight: 2 }),
  Object.freeze({ id: "incense", weight: 1 }),
  Object.freeze({ id: "thunderspear", weight: 2 }),
  Object.freeze({ id: "starsplitter", weight: 1 }),
  Object.freeze({ id: "dragonmail", weight: 1 }),
  Object.freeze({ id: "talisman", weight: 1 }),
]);

/** 使うときに向きを選ぶ効果 */
const AIMED = Object.freeze(["throw", "pierce", "bomb"]);

/**
 * 使うときに向きを選ぶアイテムか（投げる・放つもの）。
 * @param {Readonly<ItemKind>} item
 * @returns {boolean}
 */
export function isAimed(item) {
  return AIMED.includes(item.effect);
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
