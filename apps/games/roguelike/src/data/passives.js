// 主人公のパッシブ（GD 47 章）: レベルアップで選ぶと、ずっと効く。同じものを max まで重ねられ、量は足し算。足すときは PASSIVES に 1 件足す（新しい効果なら core で passiveAmount を読む）。

/**
 * @typedef {"atk" | "def" | "hp" | "regen" | "fortune" | "shieldcraft" | "haste" | "recruit" | "lead" | "harvest" | "leech" | "ailHunt" | "ailGuard" | "nushiCall" | "plague" | "wildfire" | "slam" | "bastion" | "fervor" | "chain" | "brink" | "rhythm"} PassiveEffect
 * atk・def・hp: 能力値 ×(1 + 量)（装備込み） / regen: 自然回復 ×(1 + 量)、主人公が使う回復の技とアイテム ×(1 + side) / fortune: 運 +量（会心と回避に効く運の上限も LUCK.capUp 上がる。GD 170 章） / shieldcraft: 攻撃 +防御（装備・パッシブ・一時効果込み）×量（GD 171 章） /
 * haste: スキルのクールタイム −量（最低 1） / recruit: 仲間率 +量 / lead: 仲間の攻撃とスキルの威力 ×(1 + 量) / harvest: 自分で敵を倒すと HP を最大の量だけ、仲間が倒すと side だけ回復 /
 * （GD 158 章）leech: 与えたダメージの量だけ回復 / ailHunt: 状態異常の敵へのダメージ ×(1 + 量) / ailGuard: 状態異常の敵から受けるダメージ ×(1 − 量) / nushiCall: ぬしの出現率 ×(1 + 量)
 * （GD 165・265 章。処理は core/hero-synergy.js と core/skill-chain.js）plague: 毒の敵を倒すと隣の敵も毒 / wildfire: 炎上の敵を倒すと隣の敵も炎上（GD 262 章） / slam: 押した敵がぶつかると攻撃 ×量のダメージ / bastion: 防御が上がっている間、ダメージ ×(1 + 量) / fervor: 回復の技のあと、次の攻撃の技 +量、回復を受けた仲間の次の攻撃 +side / chain: 技を続けると、CHAIN.up の割合 ×量だけ与えるダメージが上がる / brink: HP が半分以下で、与えるダメージ ×(1 + 量)、敵から受けるダメージ ×(1 − side) / rhythm: 決め技のあと、ほかの技の待ちが縮む
 * @typedef {{ id: string, name: string, desc: string, short: string, total: TotalText | null, effect: PassiveEffect, amount: number, side?: number, full?: number, max: number }} Passive amount は 1 つ分の量、side は 2 つめの効果の 1 つ分の量（早い治りは回復の技とアイテム、勝ちどきは仲間が倒したとき。GD 264 章）、full は max 個そろえたときだけ足す量（腕力は会心率、体力は受ける回復。GD 265 章）、max は重ねられる数。desc は選ぶ画面と説明に出す全文
 * short と total はステータスの表（GD 235 章）: short は短い効果（数字を入れない。全角 17 字まで）、total は今の合計（core/passive-effects.js の passiveTotal と passiveSide）の書き方。数字のないものは null
 */

/** 小数 1 桁まで @param {number} n */
const fine = (n) => `${Math.round(n * 1000) / 10}%`;
const percent = (/** @type {number} */ n) => `${Math.round(n * 100)}%`;
/** 合計の数字の書き方（side は 2 つめの効果の合計、full は全部そろえたときの量。どちらもなければ 0） @typedef {(n: number, side: number, full: number) => string} TotalText */
const PLUS = /** @type {(n: number) => string} */ ((n) => `+${percent(n)}`);
const MINUS = /** @type {(n: number) => string} */ ((n) => `−${percent(n)}`);
const RATE = /** @type {TotalText} */ ((n) => percent(n));
const POINTS = /** @type {TotalText} */ ((n) => `+${n}`);
const TURNS = /** @type {TotalText} */ ((n) => `−${n} ターン`);
const TIMES = /** @type {TotalText} */ ((n) => `${n} 倍`);
/** 「攻撃の 140%」のように、何に対する割合かも書く @param {string} of @returns {TotalText} */
const ofRate = (of) => (n) => `${of}の ${percent(n)}`;

/** 技つなぎ（GD 265 章）: up は 1 個あたりの、連続 2 回目・3 回目・4 回目からの、与えるダメージに足す割合。extend は技を続けるたびに延びるターン（2 回目はこの長さで始まる）、most は残りの上限 */
export const CHAIN = Object.freeze({ up: Object.freeze([0.1, 0.15, 0.2]), extend: 2, most: 6 });

/** @type {readonly Readonly<Passive>[]} */
export const PASSIVES = Object.freeze(/** @type {Passive[]} */ ([
  { id: "might", name: "腕力", desc: "攻撃 +8%。3 個で、会心率 +5%", short: "攻撃", total: (n, _, full) => PLUS(n) + (full > 0 ? `・会心 ${PLUS(full)}` : ""), effect: "atk", amount: 0.08, full: 0.05, max: 3 },
  { id: "guard", name: "頑丈", desc: "防御 +8%", short: "防御", total: PLUS, effect: "def", amount: 0.08, max: 3 },
  { id: "vigor", name: "体力", desc: "最大 HP +10%。3 個で、自分が受ける回復 +20%（自然回復・食べ物・全回復・復活・道しるべの休憩は除く）", short: "最大 HP", total: (n, _, full) => PLUS(n) + (full > 0 ? `・回復 ${PLUS(full)}` : ""), effect: "hp", amount: 0.1, full: 0.2, max: 3 },
  { id: "recovery", name: "早い治り", desc: "自然回復が 50% 速くなる。自分が使う回復の技と、HP を決まった量だけ回復するアイテムの効き目も 15% 上がる（吸収と食べ物は除く）", short: "自然回復の速さ・回復の効き目", total: (n, side) => `${PLUS(n)}・${PLUS(side)}`, effect: "regen", amount: 0.5, side: 0.15, max: 2 },
  { id: "fortune", name: "幸運", desc: "運 +6（会心と回避 +6%）。運で上がる会心と回避の上限も 14% ずつ伸びる", short: "運（会心と回避に効く）", total: POINTS, effect: "fortune", amount: 6, max: 5 },
  { id: "shieldcraft", name: "盾の心得", desc: "現在の防御（能力アップ・ダウン込み）の 10% を攻撃に足す", short: "今の防御から攻撃に足す量", total: ofRate("防御"), effect: "shieldcraft", amount: 0.1, max: 3 },
  { id: "focus", name: "集中", desc: "スキルのクールタイムが 1 短くなる（最低 1）", short: "スキルのクールタイム", total: TURNS, effect: "haste", amount: 1, max: 1 },
  { id: "kindly", name: "人なつこさ", desc: "仲間になりやすくなる（+5%）", short: "敵が仲間になる確率", total: PLUS, effect: "recruit", amount: 0.05, max: 2 },
  { id: "leader", name: "導き手", desc: "仲間の攻撃とスキルの威力 +10%", short: "仲間の攻撃とスキルの威力", total: PLUS, effect: "lead", amount: 0.1, max: 3 },
  { id: "harvest", name: "勝ちどき", desc: "自分で敵を倒すと HP を最大の 5% 回復する。仲間が敵を倒したときも、自分の HP を最大の 2.5% 回復する", short: "倒したときの HP 回復（自分・仲間）", total: (n, side) => `${fine(n)}・${fine(side)}`, effect: "harvest", amount: 0.05, side: 0.025, max: 2 },
  { id: "leech", name: "回復攻撃", desc: "攻撃本体で与えたダメージの 15% だけ HP を回復する", short: "与えたダメージから HP を回復", total: RATE, effect: "leech", amount: 0.15, max: 3 },
  { id: "ailHunt", name: "弱みを突く", desc: "状態異常の敵へのダメージ +10%", short: "状態異常の敵へのダメージ", total: PLUS, effect: "ailHunt", amount: 0.1, max: 5 },
  { id: "ailGuard", name: "乱れを見切る", desc: "状態異常の敵から受けるダメージ −10%", short: "状態異常の敵から受けるダメージ", total: MINUS, effect: "ailGuard", amount: 0.1, max: 5 },
  { id: "nushiCall", name: "ぬし寄せ", desc: "ぬしが出やすくなる（1 つで 2 倍、2 つで 3 倍）", short: "ぬしの出やすさ", total: TIMES, effect: "nushiCall", amount: 1, max: 2 },
  { id: "chain", name: "技つなぎ", desc: `毎ターン続けて技を使うと、自分の攻撃と攻撃の技のダメージが上がる（2 回目 ${PLUS(CHAIN.up[0])}、3 回目 ${PLUS(CHAIN.up[1])}、4 回目から ${PLUS(CHAIN.up[2])}）。${CHAIN.extend} ターン続き、3 回目からは続けるたびに ${CHAIN.extend} ターン延びる（最大 ${CHAIN.most} ターン）`, short: "技を続けたときのダメージ", total: (n) => `${PLUS(CHAIN.up[0] * n)}〜${percent(CHAIN.up[2] * n)}`, effect: "chain", amount: 1, max: 3 },
  { id: "brink", name: "背水", desc: "HP が半分以下の間、与えるダメージ +20%、敵から受けるダメージ −10%、回復攻撃で回復する量 1.5 倍", short: "HP が半分以下の間の、攻めと守り", total: (n, side) => `${PLUS(n)}・${MINUS(side)}`, effect: "brink", amount: 0.2, side: 0.1, max: 2 },
  { id: "plague", name: "毒の連鎖", desc: "毒の敵を自分の攻撃か毒で倒すと、まだ毒でない隣の敵が 5 ターン毒になる", short: "毒の敵を倒すと、隣の敵も毒になる", total: null, effect: "plague", amount: 1, max: 1 },
  { id: "wildfire", name: "燃え広がり", desc: "炎上の敵を自分の攻撃か炎上で倒すと、隣の敵が炎上 +1（同じ敵へは 1 ターンに 1 回）", short: "炎上の敵を倒すと、隣の敵も燃える", total: null, effect: "wildfire", amount: 1, max: 1 },
  { id: "slam", name: "壁当て", desc: "突き飛ばしや風きり刃で押した敵が壁や駒にぶつかると、攻撃の 70% のダメージ。ぶつけられた敵にも同じ威力のダメージと足止めを与え、押した敵の毒と炎上を 3 ターン移す。仲間にぶつけると、その仲間が追撃する", short: "ぶつけたとき、両方へのダメージ", total: ofRate("攻撃"), effect: "slam", amount: 0.7, max: 2 },
  { id: "bastion", name: "攻防一体", desc: "自分の防御が上がっている間、与えるダメージ +20%", short: "防御が上がっている間のダメージ", total: PLUS, effect: "bastion", amount: 0.2, max: 2 },
  { id: "fervor", name: "癒やしの高ぶり", desc: "回復の技を使うか、命すすりを当てると、次の攻撃の技のダメージ +40%。自分の回復の技を受けた仲間も、次の攻撃 1 回のダメージ +20%", short: "回復のあとの攻撃（自分・仲間）", total: (n, side) => `${PLUS(n)}・${PLUS(side)}`, effect: "fervor", amount: 0.4, side: 0.2, max: 2 },
  { id: "rhythm", name: "会心の呼吸", desc: "弱った敵への決め技を使うと、ほかの技の待ちが 1 ターン縮む（縮まない技を除く）", short: "決め技のあと、ほかの技の待ち", total: TURNS, effect: "rhythm", amount: 1, max: 1 },
]).map((p) => Object.freeze(p)));

/** 外したパッシブ → 置き換え先（途中セーブの読み込みで使う。GD 170 章） @type {Readonly<Record<string, string>>} */
export const RETIRED_PASSIVES = Object.freeze({ keen: "fortune", nimble: "fortune" });

/** 重ねたときの限り（GD 158 章）: guardMin 乱れを見切るで受けるダメージの倍率の下限、nushiMax ぬし寄せの倍率の上限 */
export const PASSIVE_LIMITS = Object.freeze({ guardMin: 0.5, nushiMax: 3 });

/**
 * 探索で手に入るパッシブ（GD 158 章）: ダンジョンごとの、1 階あたりの平均の数。from の階から次の段までその値（深い段ほど後ろ）。
 * まだ作っていないダンジョン（deep・trial・endless）は、作るときにこの値を使う。今の冒険は current のダンジョン。
 */
export const PASSIVE_FINDS = Object.freeze({
  current: "cave",
  dungeons: Object.freeze({
    cave: Object.freeze([Object.freeze({ from: 1, perFloor: 2 })]),
    deep: Object.freeze([Object.freeze({ from: 1, perFloor: 1.5 })]),
    trial: Object.freeze([Object.freeze({ from: 1, perFloor: 2.5 })]),
    endless: Object.freeze([Object.freeze({ from: 1, perFloor: 1 }), Object.freeze({ from: 11, perFloor: 0.5 })]),
  }),
  /** 触れたときの候補の数 */
  choices: 3,
  /** 選択肢の Lv の代わりに使う印（レベルアップでなく授けの石の選択） */
  level: 0,
});

/** 授けの石の文言 */
export const SHRINE_TEXT = Object.freeze({
  touched: "授けの石に触れた。力が流れこんでくる……",
  empty: "授けの石に触れたが、もう身につけられる力は残っていない。",
  title: "授けの石: 身につける力を 1 つ選ぶ",
});

/**
 * dungeon の floor 階での、探索で手に入るパッシブの 1 階あたりの平均の数。
 * @param {keyof typeof PASSIVE_FINDS.dungeons} dungeon
 * @param {number} floor
 * @returns {number}
 */
export function passivesPerFloor(dungeon, floor) {
  return PASSIVE_FINDS.dungeons[dungeon].filter((s) => s.from <= floor).at(-1)?.perFloor ?? 0;
}

/** レベルアップの選択肢の数: スキルとパッシブ（足りなければ、もう片方で埋める） */
export const LEVEL_CHOICE = Object.freeze({ skills: 2, passives: 2 });

/**
 * id からパッシブを引く。
 * @param {string} id
 * @returns {Readonly<Passive>}
 */
export function passiveById(id) {
  const found = PASSIVES.find((p) => p.id === id);
  if (!found) throw new Error(`passiveById: 不明なパッシブ ${id}`);
  return found;
}
