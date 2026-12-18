// 個性のある装備 15 個（GD 70 章。武器・防具・装飾を 5 つずつ。どれもほかの装備にない特殊効果を持つ）と、運の武器・防具 3 個（GD 170 章）。items.js の ITEMS に入る。

/** @typedef {import("./items.js").ItemKind} ItemKind */

/** @param {Omit<ItemKind, "effect">} item @returns {Readonly<ItemKind>} */
const gear = (item) => Object.freeze({ ...item, ...(item.bonus ? { bonus: Object.freeze({ ...item.bonus }) } : {}), effect: "equip" });

/** 何かを犠牲にして、ほかのコモンより強いコモンの装備（GD 151 章。1〜2 階だけに出る。data/items.js の ITEM_SWAPS） @type {readonly Readonly<ItemKind>[]} */
export const TRADE_GEAR = Object.freeze([
  gear({ id: "stonemaul", name: "石くれの大槌", description: "武器。攻撃 +5、速さ −2（素早い敵に 2 回動かれやすくなる）", slot: "weapon", bonus: { atk: 5, spd: -2 }, amount: 0, weight: 2 }),
  gear({ id: "rustsword", name: "錆びた大剣", description: "武器。攻撃 +5、運 −6（会心と回避 −6%、命中 −3%）", slot: "weapon", bonus: { atk: 5, luk: -6 }, amount: 0, weight: 2 }),
  gear({ id: "platevest", name: "鉄板の胴着", description: "防具。防御 +5、速さ −2（素早い敵に 2 回動かれやすくなる）", slot: "armor", bonus: { def: 5, spd: -2 }, amount: 0, weight: 2 }),
  gear({ id: "patchcoat", name: "継ぎはぎの厚着", description: "防具。防御 +3、最大 HP +12、運 −6（会心と回避 −6%、命中 −3%）", slot: "armor", bonus: { def: 3, hp: 12, luk: -6 }, amount: 0, weight: 2 }),
  gear({ id: "weightband", name: "重り石の腕輪", description: "装飾。最大 HP +15、速さ −2（素早い敵に 2 回動かれやすくなる）", slot: "accessory", bonus: { hp: 15, spd: -2 }, amount: 0, weight: 2 }),
]);

/** @type {readonly Readonly<ItemKind>[]} */
export const MORE_GEAR = Object.freeze([
  // 武器
  gear({ id: "dreammallet", name: "夢見の木槌", description: "武器。攻撃 +4。攻撃が当たると 15% で相手を 3 ターン眠らせる（中ボス・ボスは 1 ターン）", slot: "weapon", bonus: { atk: 4 }, special: "sleepHit", amount: 0.15, turns: 3, strongTurns: 1, weight: 3, rarity: "rare" }),
  gear({ id: "frostwhip", name: "凍て糸の鞭", description: "武器。攻撃 +5。攻撃が当たると 25% で相手を 3 ターン足止めする（中ボス・ボスは 1 ターン）", slot: "weapon", bonus: { atk: 5 }, special: "bindHit", amount: 0.25, turns: 3, strongTurns: 1, weight: 3, rarity: "rare" }),
  gear({ id: "twinblades", name: "追い風の双剣", description: "武器。攻撃 +5。攻撃が当たるたびに、35% の威力でもう一度斬る", slot: "weapon", bonus: { atk: 5 }, special: "doubleHit", amount: 0.35, weight: 2, rarity: "legendary" }),
  gear({ id: "lastblade", name: "背水の刀", description: "武器。攻撃 +7。HP が半分以下の間、攻撃のダメージが 1.5 倍になる", slot: "weapon", bonus: { atk: 7 }, special: "desperate", amount: 1.5, weight: 2, rarity: "legendary" }),
  gear({ id: "galehalberd", name: "旋風の戟", description: "武器。攻撃 +16。攻撃が当たると、攻撃対象外の隣の敵にも 1 行動に 1 回、 60% のダメージを与える", slot: "weapon", bonus: { atk: 16 }, special: "cleave", amount: 0.6, weight: 1, rarity: "epic" }),
  // 防具
  gear({ id: "cloudcoat", name: "綿雲の羽織", description: "防具。防御 +3。HP が満タンのとき、敵の通常の攻撃のダメージを 50% 減らす", slot: "armor", bonus: { def: 3 }, special: "shell", amount: 0.5, weight: 3, rarity: "rare" }),
  gear({ id: "frostmail", name: "霜降りの鎧", description: "防具。防御 +4。敵の通常の攻撃を受けると 30% で相手を 2 ターン足止めする（中ボス・ボスは 1 ターン）", slot: "armor", bonus: { def: 4 }, special: "bindBack", amount: 0.3, turns: 2, strongTurns: 1, weight: 3, rarity: "rare" }),
  gear({ id: "steadfast", name: "不動の胴丸", description: "防具。防御 +6。HP が半分以下の間、敵の通常の攻撃のダメージを 30% 減らす", slot: "armor", bonus: { def: 6 }, special: "resolve", amount: 0.3, weight: 2, rarity: "legendary" }),
  gear({ id: "tumblersuit", name: "軽業師の装束", description: "防具。防御 +4、運 +12（会心と回避 +12%、命中 +6%）。敵の通常の攻撃が外れるたびに、攻撃の 100% のダメージで反撃する", slot: "armor", bonus: { def: 4, luk: 12 }, special: "counter", amount: 1, weight: 2, rarity: "legendary" }),
  gear({ id: "dawnmail", name: "暁の聖鎧", description: "防具。防御 +15、最大 HP +20。着けた者が敵を倒すたびに、最大 HP の 25% を回復する", slot: "armor", bonus: { def: 15, hp: 20 }, special: "killHeal", amount: 0.25, weight: 1, rarity: "epic" }),
  // 装飾
  gear({ id: "healring", name: "薬師の指輪", description: "装飾。パーティの誰かが着けていれば、HP を決まった量だけ回復するアイテムの効き目が 1.5 倍になる", slot: "accessory", special: "potionUp", amount: 1.5, weight: 2, rarity: "rare" }),
  gear({ id: "vanfeather", name: "一番槍の羽根飾り", description: "装飾。HP が減っていない敵への攻撃のダメージが 1.5 倍になる", slot: "accessory", special: "firstStrike", amount: 1.5, weight: 2, rarity: "rare" }),
  gear({ id: "ogremask", name: "荒鬼の面", description: "装飾。攻撃 +8、防御 −4。守りを捨てて攻める者の面", slot: "accessory", bonus: { atk: 8, def: -4 }, amount: 0, weight: 2, rarity: "legendary" }),
  gear({ id: "warfan", name: "軍師の扇", description: "装飾。パーティの誰かが着けていれば、仲間全員の攻撃とスキルの威力が 15% 上がる", slot: "accessory", special: "leadUp", amount: 0.15, weight: 2, rarity: "legendary" }),
  gear({ id: "twinstar", name: "双星の首飾り", description: "装飾。攻撃 +6。着けた者の攻撃するスキルの威力が 50% 上がる", slot: "accessory", bonus: { atk: 6 }, special: "skillUp", amount: 0.5, weight: 1, rarity: "epic" }),
]);

/** 運を伸ばす武器と防具（GD 170 章） @type {readonly Readonly<ItemKind>[]} */
export const LUCK_GEAR = Object.freeze([
  gear({ id: "luckmallet", name: "福招きの小槌", description: "武器。攻撃 +3、運 +6（会心と回避 +6%、命中 +3%）", slot: "weapon", bonus: { atk: 3, luk: 6 }, amount: 0, weight: 3, rarity: "rare" }),
  gear({ id: "dicedagger", name: "賽の目の短剣", description: "武器。攻撃 +5、運 +10（会心と回避 +10%、命中 +5%）", slot: "weapon", bonus: { atk: 5, luk: 10 }, amount: 0, weight: 3, rarity: "legendary" }),
  gear({ id: "luckcoat", name: "福招きの半纏", description: "防具。防御 +3、運 +6（会心と回避 +6%、命中 +3%）", slot: "armor", bonus: { def: 3, luk: 6 }, amount: 0, weight: 3, rarity: "rare" }),
]);

/** 防御で戦う構成の防具（GD 171 章） @type {readonly Readonly<ItemKind>[]} */
export const GUARD_GEAR = Object.freeze([
  gear({ id: "vengemail", name: "報いの鋼鎧", description: "防具。防御 +8。敵の通常の攻撃を受けるたびに、自分の防御の 80% のダメージで反撃する", slot: "armor", bonus: { def: 8 }, special: "retaliate", amount: 0.8, weight: 2, rarity: "legendary" }),
]);
