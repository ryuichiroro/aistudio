// クリア記録とモンスターのストック（GD 12.2）。ivGain はクリア後の更新 1 回で、ストックの個体値が能力ごとに上がる上限。departSlots は出発時に連れて行ける数（実績で増える。data/achievements.js）。
export const EXPEDITIONS = Object.freeze({ key: "aistudio.roguelike.expeditions", version: 1, stockLimit: 10, startLevel: 1, ivGain: 2, departSlots: 1 });

const register = "仲間をストックに入れる";
export const EXPEDITION_TEXT = Object.freeze({
  history: "クリア記録",
  stock: "モンスターのストック",
  openRecords: "記録",
  openStock: "ストック",
  register,
  registrationAction: { available: register, unknownIvs: register, alreadyStocked: "すでにストックにいます", update: "ストックの個体値を更新する" },
  registerTitle: "残しておきたい仲間を1体選ぶ",
  /** @param {number} level */
  registerHint: (level) => `新しく登録する仲間は、加入時の個体値とLv${level}の状態で連れて行けます。`,
  /** @param {string} gains */
  updateNote: (gains) => `ストックに残る個体値: ${gains}（1 回の更新で各能力 +${EXPEDITIONS.ivGain} まで）`,
  /** @param {string} label @param {number} before @param {number} after */
  ivGain: (label, before, after) => `${label} ${before} → ${after}`,
  registerUnknownIvs: "仲間になった時点の個体値の記録がないため、今回は登録できません。",
  skipRegister: "入れずに戻る",
  replaceYes: "入れ替える",
  stockFull: "ストックがいっぱいです。入れ替える仲間を選んでください。",
  noStock: "ストックに仲間がいません。",
  noClears: "まだクリア記録がありません。",
  depart: "一緒に冒険に行く仲間を選ぶ",
  /** @param {number} slots */
  departHint: (slots) => `${slots}体まで同行できます。連れて行く仲間は3枠のうち${slots}枠を使います。`,
  /** @param {string} names @param {number} left */
  departPicked: (names, left) => `同行する仲間 ${names}（あと${left}体）`,
  departReady: "この仲間で出発",
  departAlone: "ひとりで出発",
  pickAlly: "連れて行く",
  seeAlly: "ステータスを見る",
  saved: "仲間をストックに入れました。",
  updated: "ストックの個体値を更新しました。",
  saveFailed: "保存できませんでした。ブラウザのサイトデータの設定や空き容量を確認してください。",
  historySaveFailed: "今回のクリア記録を保存できませんでした。",
  cannotPlace: "仲間を置ける場所がありません。別の方法で出発してください。",
  unnamedBoss: "大ボス",
  none: "なし",
  /** @param {number} count @param {number} max */
  stockCount: (count, max) => `ストック ${count} / ${max} 体`,
  /** @param {number} count @param {number} max */
  bossCount: (count, max) => `撃破した大ボス ${count} / ${max} 体`,
  /** @param {string} name */
  defeated: (name) => `${name}を撃破`,
  /** @param {number} level @param {number} turns @param {number} seed */
  result: (level, turns, seed) => `Lv${level}　${turns}ターン　シード ${seed}`,
  /** @param {string} duration */
  duration: (duration) => `ダンジョン時間 ${duration}`,
  /** @param {string} names */
  companions: (names) => `同行した仲間 ${names}`,
  /** @param {string} names */
  equipment: (names) => `装備 ${names}`,
  /** @param {string} oldName @param {string} newName */
  replace: (oldName, newName) => `${oldName}とお別れし、${newName}をストックに入れますか？`,
});
