// 遊び心地の画面の文言（GD 35 章）: レベルアップ、スキルの入れ替え、アイテムに乗ったときの確認、操作の設定。
import { WAYPOINTS } from "./rules.js";

/** 仲間のレベルアップをカードに出しておく時間（ms） */
export const ALLY_NEWS_MS = 4000;

/**
 * レベルアップの札（GD 240 章）: ms 出しておく時間、moves 主人公がこの手数を進めたら ms より前でも消す、minMs それでも出しておく時間、pollMs 残り時間を確かめる間隔（ミリ秒）。
 * top は盤面の上からの位置（px。自分の効果の札の下）、closeRoom は右上の「×」の幅（px）、fontSize は文字の大きさ（画面上で 12px 以上）
 */
export const ALLY_GROWTH = Object.freeze({ ms: 4000, moves: 2, minMs: 1000, pollMs: 100, top: 68, closeRoom: 24, fontSize: "max(0.82em, calc(12 * var(--px, 1px)))" });

/** レベルアップの選択の窓の文字の大きさ。入りきるまで、左から順に試す */
export const LEVEL_PICK_SIZES = Object.freeze(["1em", "0.94em", "0.88em", "0.82em"]);

/** スキルの種類 → 範囲の文（n は届くマス数。主人公の状態異常はまっすぐ届く: GD 21.1） @type {Readonly<Record<import("./skills.js").SkillKind, (n: number, hero: boolean) => string>>} */
const RANGES = Object.freeze({
  strike: () => "隣の敵 1 体",
  ranged: (n) => `まっすぐ ${n} マス先まで`,
  area: (n) => (n > 1 ? `${n} マス以内の敵すべて` : "周り 8 マスの敵すべて"),
  heal: (n) => `自分か ${n} マス以内の味方`,
  buff: (n) => (n > 0 ? `自分と ${n} マス以内の味方` : "自分"),
  status: (n, hero) => (hero ? `まっすぐ ${n} マス先まで` : `${n} マス以内の敵 1 体`),
  cure: (n) => `自分か ${n} マス以内の味方`,
  hex: (n) => `${n} マス以内の敵 1 体`,
  partyHeal: () => "自分と仲間全員",
  summon: (n) => `${n} マスより離れた仲間`,
  dash: (n) => `まっすぐ ${n} マスまで跳ぶ`,
  swap: (n) => `${n} マス以内の仲間 1 体`,
  daunt: (n) => `${n} マス以内の敵すべて`,
  incite: (n) => `${n} マス以内の敵 1 体`,
});

export const PLAY_TEXT = Object.freeze({
  // 道しるべの加護（GD 59 章）
  restTitle: "道しるべの加護",
  restNote: "この灯籠がくれる助けを、どちらか 1 つ選べる。使えるのは道しるべ 1 つにつき 1 回（1 ターン使う）",
  restHeal: `自分と仲間の HP を全回復する（満腹度も +${WAYPOINTS.satiety}）`,
  restHealFull: "自分と仲間の HP を全回復する（減っていない）",
  restRevive: "倒れた仲間を 1 体よみがえらせる",
  restReviveNobody: "倒れた仲間を 1 体よみがえらせる（倒れた仲間がいない）",
  restReviveFull: "倒れた仲間を 1 体よみがえらせる（仲間がいっぱい）",
  restItem: "足元のアイテム",
  restLater: "あとにする",
  reviveTitle: "だれをよみがえらせる？",
  /** @param {string} name @param {number} level @param {string} rank */
  reviveOption: (name, level, rank) => `${name}　Lv ${level}　ランク ${rank}`,
  /** @param {number} from @param {number} to */
  levelTitle: (from, to) => `レベルアップ！　Lv ${from} → ${to}`,
  /** 能力の変化の表（ui/stat-changes.js）の、前と後の間と、差 */
  arrow: "→",
  /** @param {number} n */
  gain: (n) => (n > 0 ? `+${n}` : `−${-n}`),
  /** @param {string} name @param {number} from @param {number} to */
  allyLevelTitle: (name, from, to) => `${name}　Lv ${from} → ${to}`,
  growthCloseMark: "×",
  growthClose: "レベルアップの知らせをすべて閉じる",
  /** @param {string} skill */
  allyLearned: (skill) => `新しいスキル「${skill}」`,
  /** @param {number} level @param {string} gains */
  allyNews: (level, gains) => `Lv ${level}！${gains ? ` ${gains}` : ""}`,

  /** @param {string} name @param {string} skill */
  learnTitle: (name, skill) => `${name}が「${skill}」を覚えたがっている`,
  learnHint: "忘れるスキルを選ぶ{（番号キー / Esc で覚えない）}",
  /** @param {number} level */
  choiceTitle: (level) => `Lv ${level}: 身につけるものを 1 つ選ぶ`,
  /** レベルアップの画面（能力の変化と選択を 1 枚にしたもの）の見出しの下 @param {number} left 続けて選ぶ残りの回数 @param {boolean} full スキルの枠が埋まっているか */
  levelHint: (left, full) => `身につけるものを 1 つ選ぶ{（番号キー）}${left > 0 ? `　このあと ${left} 回` : ""}${full ? "　スキルなら忘れるものも選ぶ" : ""}`,
  /** @param {number} left 続けて選ぶ残りの回数 @param {boolean} full スキルの枠が埋まっているか */
  choiceHint: (left, full) => `選ぶまでターンは進まない{（番号キー）}${left > 0 ? `　このあと ${left} 回` : ""}${full ? "　スキルを選ぶと、忘れるものを選ぶ" : ""}`,
  /** @param {number} n 今の数 @param {number} max */
  choiceRank: (n, max) => `ずっと効く　今 ${n} / 最大 ${max} 回`,
  passiveTitle: "パッシブ",
  passiveNone: "まだない。レベルアップと授けの石で身につく",
  /** 重ねた数。上限なら言葉で @param {number} n @param {number} max */
  passiveCount: (n, max) => (n >= max ? "最大" : `${n}/${max}`),
  /** 行の全文（乗せる・押す・キーで選ぶ） @param {string} name @param {number} n @param {number} max @param {string} desc @param {string} total 数字のないものは空 */
  passiveTip: (name, n, max, desc, total) => `${name}（${n}/${max}）\n${desc}${total && n > 1 ? `\n今の合計: ${total}` : ""}`,
  learnNew: "新しいスキル",
  learnCurrent: "今のスキル",
  /** @param {number} i @param {string} skill */
  learnForget: (i, skill) => `{${i + 1}. }${skill}を忘れる`,
  learnSkip: "覚えない{（Esc）}",
  ranges: RANGES,
  /** @param {string} text */
  range: (text) => `範囲: ${text}`,
  /** @param {string} text */
  power: (text) => `威力: ${text}`,
  /** @param {number} turns */
  cooldown: (turns) => `クールタイム: ${turns} ターン`,
  /** @param {number} rate */
  powerAttack: (rate) => `攻撃 ×${rate.toFixed(1)}`,
  /** @param {number} rate @param {number} hits */
  powerHits: (rate, hits) => `攻撃 ×${rate} を ${hits} 回`,
  /** @param {number} ratio */
  powerHeal: (ratio) => `最大 HP の ${Math.round(ratio * 100)}% 回復`,
  /** @param {{ atk: number, def: number }} buff @param {number} turns */
  powerBuff: (buff, turns) => `${buff.atk !== 1 ? `攻撃 ×${buff.atk}` : `防御 ×${buff.def}`}（${turns} ターン）`,
  /** @param {string} ail @param {number} turns */
  powerAil: (ail, turns) => `${ail} ${turns} ターン`,
  /** @param {number} turns */
  powerDaunt: (turns) => `ひるませる ${turns} ターン`,
  /** @param {number} rate @param {number} turns */
  powerIncite: (rate, turns) => `仲間のダメージ +${Math.round(rate * 100)}%・${turns} ターン`,
  powerNone: "なし",

  /** @param {string} item */
  askTitle: (item) => `足元: ${item}`,
  askHint: "番号キー / ↑↓ と Enter / Esc で拾わない",
  askLeave: "拾わない",
  askAuto: "今後表示しない",
  askAutoNote: "自動で拾う・設定で戻せる",
  askAutoName: "今後表示しない（自動で拾う・設定で戻せる）",
  /** @param {string} item */
  askWorn: (item) => `今の装備: ${item}`,
  /** @param {string} diff */
  askDiff: (diff) => `付け替えると: ${diff}`,
  askSame: "能力の差はない",
  /** @param {string} name @param {number} before @param {number} after */
  compareStat: (name, before, after) => `${name} ${before} → ${after}`,
  /** @param {string} name @param {number} n */
  diff: (name, n) => `${name} ${n > 0 ? "+" : "−"}${Math.abs(n)}`,

  /** 設定のセーブの行（GD 90 章） */
  leaveSetting: "冒険を中断する",
  leave: "セーブしてタイトルへ",
  /** 全体マップの右上のボタン（GD 84 章） */
  // 別れる前に食べる（GD 82 章）
  partOrEat: "食べると HP と満腹度が戻ります（まれに倒れます）",

  /** @param {string} name アイテムかスキル */
  giveWho: (name) => `${name}をだれに使う？`,
  /** @param {string} name @param {string} note HP か、届かないこと */
  giveOption: (name, note) => `${name}　${note}`,
  giveFar: "届かない",

  turnTitle: "向きを選ぶ",
  turnHint: "盤面のマス{ / 移動キー} / スワイプ（ターンは使わない）",
  bumpSetting: "ぶつかると攻撃",
  foeHpSetting: "敵の HP バー",
  itemStepSetting: "アイテムに乗ったとき",
  itemSteps: Object.freeze({ ask: "確認する", auto: "自動で拾う", leave: "拾わない" }),
});
