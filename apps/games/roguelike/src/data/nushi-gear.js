// ぬしの装備（GD 53 章）: ぬしを倒すと必ず落とす、系統ごとに 1 つの装備。床には落ちていない（weight 0）。items.js の ITEMS に入る。

/** @typedef {import("./items.js").ItemKind} ItemKind */

/**
 * @param {Pick<ItemKind, "id" | "name" | "description" | "slot" | "bonus" | "special" | "amount" | "turns">} gear
 * @returns {Readonly<ItemKind>}
 */
const gear = (gear) => Object.freeze({ ...gear, bonus: Object.freeze({ ...gear.bonus }), effect: "equip", weight: 0, rarity: "epic" });

/** 系統の id（data/lineages.js）→ その系統のぬしが落とす装備 */
export const NUSHI_GEAR = Object.freeze({
  beast: gear({ id: "nushiclaw", name: "主獣の大爪", description: "ぬしの武器。攻撃 +18。通常の攻撃が 40% で 2 倍のダメージになる", slot: "weapon", bonus: { atk: 18 }, special: "crit", amount: 0.4 }),
  insect: gear({ id: "nushisting", name: "主蟲の毒針", description: "ぬしの武器。攻撃 +17。通常の攻撃が当たると 80% で相手を 5 ターン毒にする", slot: "weapon", bonus: { atk: 17 }, special: "poisonHit", amount: 0.8, turns: 5 }),
  spirit: gear({ id: "nushiscythe", name: "主霊の大鎌", description: "ぬしの武器。攻撃 +16。通常の攻撃で与えたダメージの 40% を回復する", slot: "weapon", bonus: { atk: 16 }, special: "drain", amount: 0.4 }),
  bird: gear({ id: "nushiplume", name: "主鳥の羽衣", description: "ぬしの防具。防御 +14、速さ +4（素早い敵に 2 回動かれにくい。仲間なら 2 回動きやすい）。敵の通常の攻撃を 30% でかわす", slot: "armor", bonus: { def: 14, spd: 4 }, special: "evade", amount: 0.3 }),
  stone: gear({ id: "nushirock", name: "主岩の大鎧", description: "ぬしの防具。防御 +18、最大 HP +30。敵の通常の攻撃で受けたダメージの 60% を返す", slot: "armor", bonus: { def: 18, hp: 30 }, special: "thorns", amount: 0.6 }),
  plant: gear({ id: "nushicrown", name: "主樹の花冠", description: "ぬしの装飾。最大 HP +50。着けた者の自然回復が 4 倍になる", slot: "accessory", bonus: { hp: 50 }, special: "regen", amount: 4 }),
  water: gear({ id: "nushipearl", name: "主水の宝珠", description: "ぬしの装飾。防御 +8、最大 HP +40。毒・眠り・足止めにならない", slot: "accessory", bonus: { def: 8, hp: 40 }, special: "ailWard", amount: 1 }),
  demon: gear({ id: "nushicloak", name: "主魔の黒衣", description: "ぬしの防具。防御 +15、攻撃 +6。通常の攻撃で与えたダメージの 25% を回復する", slot: "armor", bonus: { def: 15, atk: 6 }, special: "drain", amount: 0.25 }),
  machine: gear({ id: "nushicore", name: "主機の炉心", description: "ぬしの装飾。攻撃 +10、速さ +5（素早い敵に 2 回動かれにくい。仲間なら 2 回動きやすい）。着けた者のスキルのクールタイムが 2 短くなる（最低 1）", slot: "accessory", bonus: { atk: 10, spd: 5 }, special: "haste", amount: 2 }),
});
