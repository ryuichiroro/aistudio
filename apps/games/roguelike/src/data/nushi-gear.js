// ぬしの装備（GD 53 章）: ぬしを倒すと必ず落とす、系統ごとに 1 つの装備。床には落ちていない（weight 0）。items.js の ITEMS に入る。

/** @typedef {import("./items.js").ItemKind} ItemKind */

/**
 * @param {Pick<ItemKind, "id" | "name" | "description" | "slot" | "bonus" | "special" | "amount" | "turns">} gear
 * @returns {Readonly<ItemKind>}
 */
const gear = (gear) => Object.freeze({ ...gear, bonus: Object.freeze({ ...gear.bonus }), effect: "equip", weight: 0, minFloor: 4, rarity: "epic" });

/** 系統の id（data/lineages.js）→ その系統のぬしが落とす装備 */
export const NUSHI_GEAR = Object.freeze({
  beast: gear({ id: "nushiclaw", name: "主獣の大爪", description: "ぬしの武器。攻撃 +13。通常の攻撃が 30% で 2 倍のダメージになる", slot: "weapon", bonus: { atk: 13 }, special: "crit", amount: 0.3 }),
  insect: gear({ id: "nushisting", name: "主蟲の毒針", description: "ぬしの武器。攻撃 +12。通常の攻撃が当たると 50% で相手を 5 ターン毒にする", slot: "weapon", bonus: { atk: 12 }, special: "poisonHit", amount: 0.5, turns: 5 }),
  spirit: gear({ id: "nushiscythe", name: "主霊の大鎌", description: "ぬしの武器。攻撃 +11。通常の攻撃で与えたダメージの 35% を回復する", slot: "weapon", bonus: { atk: 11 }, special: "drain", amount: 0.35 }),
  bird: gear({ id: "nushiplume", name: "主鳥の羽衣", description: "ぬしの防具。防御 +8、速さ +3（素早い敵に 2 回動かれにくい。仲間なら 2 回動きやすい）。敵の通常の攻撃を 25% でかわす", slot: "armor", bonus: { def: 8, spd: 3 }, special: "evade", amount: 0.25 }),
  stone: gear({ id: "nushirock", name: "主岩の大鎧", description: "ぬしの防具。防御 +13、最大 HP +15。敵の通常の攻撃で受けたダメージの 40% を返す", slot: "armor", bonus: { def: 13, hp: 15 }, special: "thorns", amount: 0.4 }),
  plant: gear({ id: "nushicrown", name: "主樹の花冠", description: "ぬしの装飾。最大 HP +25。着けた者の自然回復が 3 倍になる", slot: "accessory", bonus: { hp: 25 }, special: "regen", amount: 3 }),
  water: gear({ id: "nushipearl", name: "主水の宝珠", description: "ぬしの装飾。防御 +4、最大 HP +20。毒・眠り・足止めにならない", slot: "accessory", bonus: { def: 4, hp: 20 }, special: "ailWard", amount: 1 }),
  machine: gear({ id: "nushicore", name: "主機の炉心", description: "ぬしの装飾。攻撃 +4、速さ +3（素早い敵に 2 回動かれにくい。仲間なら 2 回動きやすい）。着けた者のスキルのクールタイムが 2 短くなる（最低 1）", slot: "accessory", bonus: { atk: 4, spd: 3 }, special: "haste", amount: 2 }),
});
