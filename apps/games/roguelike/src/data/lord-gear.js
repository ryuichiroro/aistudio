// ぬし専用モンスターの装備（GD 91 章）: 倒すと必ず落とす。床には落ちていない（weight 0）。items.js の ITEMS に入る。

/** @param {Pick<import("./items.js").ItemKind, "id" | "name" | "description" | "slot" | "bonus" | "special" | "amount">} item @returns {Readonly<import("./items.js").ItemKind>} */
const gear = (item) => Object.freeze({ ...item, bonus: Object.freeze({ ...item.bonus }), effect: "equip", weight: 0, rarity: "epic" });

/** @type {readonly Readonly<import("./items.js").ItemKind>[]} */
export const LORD_GEAR = Object.freeze([
  gear({ id: "lordblade", name: "獄焔の竜剣", description: "バルグレアの武器。攻撃 +28。攻撃が当たると、攻撃対象外の隣の敵にも 1 行動に 1 回、 80% のダメージを与える", slot: "weapon", bonus: { atk: 28 }, special: "cleave", amount: 0.8 }),
  gear({ id: "lordscythe", name: "冥王の魂鎌", description: "ネクロヴァスの武器。攻撃 +26。攻撃で与えたダメージの 60% を回復する", slot: "weapon", bonus: { atk: 26 }, special: "drain", amount: 0.6 }),
  gear({ id: "lordscale", name: "深淵の大鱗", description: "アビスガルの防具。防御 +26、最大 HP +60。敵の通常の攻撃で受けたダメージの 80% を返す", slot: "armor", bonus: { def: 26, hp: 60 }, special: "thorns", amount: 0.8 }),
  gear({ id: "lordmantle", name: "魔皇の星套", description: "ディアゼルの防具。防御 +22、攻撃 +14。敵の通常の攻撃とスキルを 40% でかわす", slot: "armor", bonus: { def: 22, atk: 14 }, special: "evade", amount: 0.4 }),
  gear({ id: "lordheart", name: "機神の天核", description: "アルガドンの装飾。攻撃 +16、防御 +10。着けた者のスキルのクールタイムが 3 短くなる（最低 1）", slot: "accessory", bonus: { atk: 16, def: 10 }, special: "haste", amount: 3 }),
]);
