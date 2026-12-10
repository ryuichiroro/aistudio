// アイテムと装備品（GD 9 章・9.1）。増やすときはここに 1 件足し、絵を data/sprites に足す。効果の種類ごとの処理は core/items.js・core/equipment.js。

/**
 * @typedef {"heal" | "healFull" | "healParty" | "food" | "throw" | "blast" | "sleep" | "boost" | "warp" | "recruit" | "reveal" | "equip"} ItemEffect
 * heal: HP +amount / healFull: HP 全回復 / healParty: 自分と仲間全員の HP +amount / food: 満腹度 +amount /
 * throw: 方向を選んで投げ、直線上（range マスまで）の最初の敵に amount ダメージ（仲間は飛び越える） / blast: 見えている敵すべてに amount ダメージ /
 * sleep: 見えている敵すべてが turns ターン動けない / boost: turns ターン、自分と仲間の攻撃 ×amount / warp: 同じ階の空いた床へ跳ぶ /
 * recruit: この階の仲間率 +amount / reveal: この階の地形をすべて表示 / equip: 装備品（slot に着ける）
 */
/** @typedef {"slowHunger" | "regen" | "recruit"} Special アクセサリの特殊効果（slowHunger: 満腹度の減りが 1/amount、regen: 自然回復 amount 倍、recruit: 仲間率 +amount） */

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
 * @property {number} [range] 届くマス数（throw）
 * @property {"weapon" | "armor" | "accessory"} [slot] 装備の枠（equip）
 * @property {{ atk?: number, def?: number }} [bonus] 能力値の補正（equip）
 * @property {Special} [special] アクセサリの特殊効果（equip。量は amount）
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
  Object.freeze({ id: "greatsword", name: "黒鉄の大剣", description: "武器。攻撃 +10", effect: "equip", slot: "weapon", bonus: Object.freeze({ atk: 10 }), amount: 0, weight: 3, minFloor: 4 }),
  Object.freeze({ id: "vest", name: "革の胸当て", description: "防具。防御 +3", effect: "equip", slot: "armor", bonus: Object.freeze({ def: 3 }), amount: 0, weight: 7 }),
  Object.freeze({ id: "scale", name: "鱗の鎧", description: "防具。防御 +6", effect: "equip", slot: "armor", bonus: Object.freeze({ def: 6 }), amount: 0, weight: 5, minFloor: 2 }),
  Object.freeze({ id: "ironmail", name: "黒鉄の鎧", description: "防具。防御 +10", effect: "equip", slot: "armor", bonus: Object.freeze({ def: 10 }), amount: 0, weight: 3, minFloor: 4 }),
  Object.freeze({ id: "sash", name: "腹持ちの帯", description: "装飾。満腹度の減りが半分になる（自分が着けたときだけ）", effect: "equip", slot: "accessory", special: "slowHunger", amount: 2, weight: 4, minFloor: 2 }),
  Object.freeze({ id: "bangle", name: "癒やしの腕輪", description: "装飾。着けた者の自然回復が 2 倍になる", effect: "equip", slot: "accessory", special: "regen", amount: 2, weight: 4, minFloor: 2 }),
  Object.freeze({ id: "pendant", name: "絆の首飾り", description: "装飾。パーティの誰かが着けていれば仲間になりやすくなる（+10%）", effect: "equip", slot: "accessory", special: "recruit", amount: 0.1, weight: 3, minFloor: 3 }),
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
]);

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
