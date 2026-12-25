// 一時的な効果（バフ・デバフ）の表示（GD 62 章）: 名前・説明・色と、盤面の印の大きさ。
import { COLOR } from "@kit/styles";
import { BURN_TEXT } from "./burn.js";
import { SKILL_RULES } from "./skills.js";

const rate = (/** @type {number} */ n) => `${Math.round(n * 1000) / 10}%`;

/**
 * 効果の名前と説明。good は良い効果か、color は盤面の印と枠の色、brief は盤面で乗せたときと敵のメニューに出す短い効果、tip は詳しい説明。どちら の引数も量（倍率・割合・毒のダメージ）、2 つ目は、炎上なら受けるダメージの増える割合、かすみなら受ける会心の増える割合（どちらも敵だけ。味方は 0）。
 * @type {Readonly<Record<"boost" | "atkUp" | "defUp" | "atkDown" | "defDown" | "sleep" | "poison" | "bind" | "enchant" | "haze" | "burn" | "charm" | "recruit" | "lure" | "gale" | "quarry" | "beat" | "breath" | "ward" | "fervor" | "spur" | "chain", Readonly<{ name: string, good: boolean, color: string, brief: (amount: number, hurt: number) => string, tip: (amount: number, hurt: number) => string }>>>}
 */
export const EFFECTS = Object.freeze({
  boost: { name: "奮い立ち", good: true, color: COLOR.hot, brief: (n) => `攻撃 ${n} 倍`, tip: (n) => `攻撃が ${n} 倍（自分と仲間）` },
  atkUp: { name: "攻撃↑", good: true, color: COLOR.success, brief: (n) => `攻撃 ${n} 倍`, tip: (n) => `攻撃が ${n} 倍` },
  defUp: { name: "防御↑", good: true, color: COLOR.cold, brief: (n) => `防御 ${n} 倍`, tip: (n) => `防御が ${n} 倍` },
  atkDown: { name: "攻撃↓", good: false, color: COLOR.danger, brief: (n) => `攻撃 ${n} 倍`, tip: (n) => `攻撃が ${n} 倍に下がっている` },
  defDown: { name: "防御↓", good: false, color: COLOR.danger, brief: (n) => `防御 ${n} 倍`, tip: (n) => `防御が ${n} 倍に下がっている` },
  sleep: { name: "眠り", good: false, color: COLOR.cold, brief: () => "動けない。攻撃で起きる", tip: () => "動けない。攻撃を受けると起きる" },
  poison: { name: "毒", good: false, color: COLOR.rare, brief: (n) => `毎ターン ${n} ダメージ`, tip: (n) => `毎ターン ${n} のダメージ（最大 HP の、自分と仲間 ${rate(SKILL_RULES.poison.party)}、ふつうの敵 ${rate(SKILL_RULES.poison.foe)}、中ボスとボス ${rate(SKILL_RULES.poison.strong)}。ちがう毒が重なると 2 つ目から半分ずつ増える）。HP が尽きると倒れる` },
  bind: { name: "足止め", good: false, color: COLOR.earth, brief: () => "移動できない", tip: () => "移動できない。攻撃はできる" },
  enchant: { name: "魅了", good: false, color: COLOR.rare, brief: () => "敵味方を間違えて攻撃", tip: () => "敵と味方を間違えて攻撃する（通常の攻撃だけ）" },
  haze: { name: "かすみ", good: false, color: COLOR.muted, brief: (_, crit) => `通常攻撃の命中 −${rate(SKILL_RULES.hazeHit)}${crit > 0 ? "。会心を受けやすい" : ""}`, tip: (_, crit) => `通常の攻撃の命中率が ${rate(SKILL_RULES.hazeHit)} 下がる${crit > 0 ? `。会心を受けやすい（主人公と仲間の会心率 +${rate(crit)}）` : ""}` },
  burn: { name: "炎上", good: false, color: COLOR.hot, brief: BURN_TEXT.brief, tip: BURN_TEXT.tip },
  charm: { name: "なつき", good: true, color: COLOR.accent, brief: () => "次に倒した敵が仲間になりたがる", tip: () => "次に倒した普通の敵が、必ず仲間になりたがる" },
  recruit: { name: "招き笛", good: true, color: COLOR.accent, brief: (n) => `仲間になる確率 +${rate(n)}`, tip: (n) => `この階にいる間、仲間になる確率 +${rate(n)}` },
  lure: { name: "ぬし寄せ", good: true, color: COLOR.rare, brief: (n) => `ぬしの出現率 ${n} 倍`, tip: (n) => `この階にいる間、ぬしの出現率が ${n} 倍` },
  gale: { name: "風の交代", good: true, color: COLOR.success, brief: (n) => `次の攻撃 +${rate(n)}`, tip: (n) => `次の攻撃 1 回のダメージが ${rate(n)} 増える（外れても使い切る）` },
  beat: { name: "群れの鼓動", good: true, color: COLOR.hot, brief: (n) => `最大 HP ${n} 倍`, tip: (n) => `最大 HP と今の HP が ${n} 倍。切れると、減り具合の割合のまま元に戻る` },
  breath: { name: "若葉の息吹", good: true, color: COLOR.success, brief: (n) => `ターンの終わりに HP ${rate(n)} 回復`, tip: (n) => `ターンの終わりに、自分と仲間全員の HP が最大の ${rate(n)} 回復する` },
  ward: { name: "清め", good: true, color: COLOR.cold, brief: () => "状態異常にかからない", tip: () => "毒・眠り・足止め・かすみ・魅了・炎上にかからない" },
  fervor: { name: "高ぶり", good: true, color: COLOR.hot, brief: (n) => `次の攻撃の技 +${rate(n)}`, tip: (n) => `次の攻撃の技のダメージが ${rate(n)} 増える（使うまで残り、外れても使い切る）` },
  spur: { name: "高ぶり", good: true, color: COLOR.hot, brief: (n) => `次の攻撃 +${rate(n)}`, tip: (n) => `次の攻撃 1 回のダメージが ${rate(n)} 増える（使うまで残り、外れても使い切る）` },
  chain: { name: "技つなぎ", good: true, color: COLOR.accent, brief: (n) => `攻撃と攻撃の技 +${rate(n)}`, tip: (n) => `自分の攻撃と攻撃の技のダメージが ${rate(n)} 増える` },
  quarry: { name: "標的", good: false, color: COLOR.hot, brief: (n) => `仲間が狙う。ダメージ +${rate(n)}`, tip: (n) => `仲間が優先して狙い、与えるダメージが ${rate(n)} 増える` },
});

/** 技つなぎの札（GD 265 章） */
export const CHAIN_TEXT = Object.freeze({
  /** 札に出す今の倍率 @param {number} n */
  rate: (n) => `+${rate(n)}`,
  /** @param {string} name @param {number} n @param {number} turns */
  head: (name, n, turns) => `${name} +${rate(n)}・あと ${turns} ターン`,
  /** 今の連続の回数と、次に続けたとき @param {import("../core/skill-chain.js").ChainView} v */
  view: ({ count, rate: n, turns, held }) => (count === 0 ? "。連続は途切れていて、次の技は 1 回目から"
    : `。今は連続 ${count} 回。${held ? "次に技を続けても、倍率とターンは変わらない" : `次に技を続けると +${rate(n)}・あと ${turns} ターン`}`),
});

/** 毒のダメージの文言（GD 121 章） */
export const POISON_TEXT = Object.freeze({
  /** ログの 1 人分 @param {string} name @param {number} amount @param {number | null} left 残りターン（この毒で倒れるなら null） @param {number} [count] 重なっている毒の数 */
  part: (name, amount, left, count = 1) => `${name}に ${amount}${count > 1 ? `〔毒 ×${count}〕` : ""}${left === null ? "" : left > 0 ? `（あと ${left} ターン）` : "（毒が消えた）"}`,
  /** ログの 1 行 @param {readonly string[]} parts */
  log: (parts) => `毒のダメージ: ${parts.join("、")}`,
  /** 説明に足す、重なっている数 @param {number} count */
  stack: (count) => (count > 1 ? `。ちがう毒が ${count} つ重なっている` : ""),
  /** マスの説明に足す短い文 @param {number} amount */
  chip: (amount) => `（毎ターン −${amount}）`,
});

export const EFFECT_TEXT = Object.freeze({
  title: "一時的な効果",
  /** 重なっているときの合わせた倍率 @param {number} total */
  total: (total) => `。重ねて合計 ${total} 倍`,
  /** マスの説明に出す短い文 @param {string} name @param {number | null} turns 残りターン（ターンで切れないものは null） */
  chip: (name, turns) => (turns === null ? name : `${name} ${turns}`),
  /** 盤面で乗せたときと、敵のメニューの 1 行 @param {string} name @param {number | null} turns @param {string} brief */
  line: (name, turns, brief) => `${name}${turns === null ? "" : `（残り ${turns} ターン）`}: ${brief}`,
  /** 乗せたときの説明 @param {string} name @param {number | null} turns @param {string} tip */
  tip: (name, turns, tip) => `${name}${turns === null ? "" : `（残り ${turns} ターン）`}\n${tip}`,
  /** ステータス画面の 1 行 @param {string} name @param {number | null} turns @param {string} tip */
  row: (name, turns, tip) => `${name}${turns === null ? "" : `（残り ${turns} ターン）`} — ${tip}`,
});

/** 札のアイコンの拡大率 */
export const EFFECT_ICON_SCALE = 2;

/** 盤面のキャラの左上に出す印（ドット）: 三角の大きさと間隔、上の端からのすき間（上のマスの HP バーと離す）、縁の色 */
export const EFFECT_MARK = Object.freeze({ size: 4, gap: 1, top: 0.5, rim: COLOR.void });
