// 身につけるものを選ぶ画面（レベルアップ・最初の技・授けの石・主人公のスキルの入れ替え）の短い文と文言（GD 241 章）。
// 主人公が覚える技（skills.js の HERO_SKILLS.learn）かパッシブを足したら、ここにも 1 文ずつ足す。全文は desc、ステータスの表の短い効果は passives.js の short。
import { HERO_ONLY_BRIEFS } from "./heroes.js";
import { CHAIN } from "./passives.js";

/** @param {number} n */
const percent = (n) => `${Math.round(n * 100)}%`;

/** 短い文の長さの目安（全角で数える。半角は 0.5 文字） */
export const BRIEF_MAX = 22;

/** 技の id → 何が起きるか。届く範囲もこの文で伝える @type {Readonly<Record<string, string>>} */
export const SKILL_BRIEFS = Object.freeze({
  ...HERO_ONLY_BRIEFS,
  rockbreak: "隣の敵に力をためた一撃を放つ",
  frostlance: "まっすぐ 3 マス先までの敵を突く",
  shove: "隣の敵を 3 マスまで押し、ぶつけると足止め",
  crimsoncut: "隣の敵を斬り、毒か炎上なら 1.5 倍",
  flamethrust: "隣の敵を突き、炎上 +2",
  detonate: "炎上を使い切り、段階の分だけ強く打つ",
  venomstab: "隣の敵を突き、5 ターン毒にする",
  legsweep: "隣の敵を打ち、4 ターン足を止める",
  shell: "自分の防御を 5 ターン 1.5 倍にする",
  whirl: "周りの敵すべてを打つ",
  glare: "周りの敵すべてを 2 ターン眠らせる",
  kinship: "自分と仲間全員の HP を 20% 回復",
  leechfang: "隣の敵を打ち、与えた半分だけ HP を回復",
  mistcut: "隣の敵を斬り、外しやすく会心を受けやすくする",
  windblade: "まっすぐ 5 マス先までの敵を切り、奥へ押す",
  boltthrust: "まっすぐ 2 マス先までの敵をすべて貫く",
  lullblow: "隣の敵を打ち、4 ターン眠らせる",
  rally: "自分と 2 マス以内の味方の攻撃を 1.5 倍",
  soothe: "自分か 2 マス以内の味方の HP を 35% 回復",
  firering: "2 マス以内の敵すべてを焼き、炎上 +1",
  bulwark: "自分と 3 マス以内の味方の防御を 1.4 倍",
  allout: "隣の敵を全力で打つ（命中 80%）",
  purebreeze: "全員の状態異常を治して 5 ターン防ぎ、回復も",
  lancelight: "まっすぐ 5 マス先までの敵をすべて貫く",
});

/** パッシブの id → 1 つ取ると何が起きるか @type {Readonly<Record<string, string>>} */
export const PASSIVE_BRIEFS = Object.freeze({
  might: "攻撃 +8%、3 個で会心率 +5%",
  guard: "防御が 8% 上がる",
  vigor: "最大 HP +10%、3 個で受ける回復 +20%",
  recovery: "自然回復 +50%、回復の技とアイテム +15%",
  fortune: "運 +6 で、会心と回避が 6% 上がる",
  shieldcraft: "今の防御の 10% を攻撃に足す",
  focus: "スキルの待ちが 1 ターン短くなる",
  kindly: "敵が 5% 仲間になりやすくなる",
  leader: "仲間の攻撃とスキルの威力が 10% 上がる",
  harvest: "敵を倒すと HP 5%、仲間が倒すと 2.5% 回復",
  leech: "与えたダメージの 15% だけ HP を回復",
  ailHunt: "状態異常の敵へのダメージが 10% 上がる",
  ailGuard: "状態異常の敵から受けるダメージが 10% 減る",
  nushiCall: "ぬしが 2 倍出やすくなる",
  chain: `技を続けると、ダメージ +${percent(CHAIN.up[0])}〜${percent(CHAIN.up[2])}`,
  brink: "HP 半分以下、ダメージ +20%・被ダメージ −10%",
  plague: "毒の敵を倒すと、隣の敵も毒になる",
  wildfire: "炎上の敵を倒すと、隣の敵も炎上 +1",
  slam: "押してぶつけると、両方に攻撃 70% のダメージ",
  bastion: "防御が上がっている間、ダメージ +20%",
  fervor: "回復のあと、次の攻撃の技 +40%・仲間は +20%",
  rhythm: "弱った敵への決め技で、ほかの待ちが 1 縮む",
});

/** 全部そろうと効果が増えるパッシブの id → あと 1 個でそろうときに、上の代わりに出す文（GD 265 章） @type {Readonly<Record<string, string>>} */
export const PASSIVE_LAST_BRIEFS = Object.freeze({
  might: "攻撃 +8%、次でそろって会心率 +5%",
  vigor: "最大 HP +10%、次でそろい回復 +20%",
});

/** 画面の文言 */
export const PICK_TEXT = Object.freeze({
  /** 種類の札 */
  kinds: Object.freeze({ skill: "スキル", passive: "パッシブ" }),
  /** 名前。番号キーの案内を出すときは、頭に番号を付ける @param {string} name @param {number | null} index */
  name: (name, index) => (index === null ? name : `{${index + 1}. }${name}`),
  /** 右端の札 @param {number} rate */
  power: (rate) => `威力 ×${rate.toFixed(1)}`,
  /** @param {number} turns */
  wait: (turns) => `待ち ${turns}`,
  /** @param {number} n 今の数 @param {number} max */
  count: (n, max) => `${n}/${max}`,
  /** 好相性の札 @param {readonly string[]} names 今持っている相手 */
  pairs: (names) => `◎ ${names.join("・")}と好相性`,
  /** 1 行に入らないとき @param {readonly string[]} names 2 つ以上 */
  pairsShort: (names) => `◎ ${names[0]} ほか ${names.length - 1} つと好相性`,
  /** 詳しい説明の見出し @param {string} kind @param {string} name */
  detail: (kind, name) => `${kind}「${name}」`,
  /** 詳しい説明の出し方 */
  more: Object.freeze({ phone: "長押しで詳しく", pc: "乗せると詳しく" }),
});
