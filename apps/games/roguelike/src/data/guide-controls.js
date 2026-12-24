// 遊び方の「操作」の章（GD 230 章）: PC とスマホの操作の一覧。キーは KEY_BINDINGS の code で書き、表示の名前は keyName で作る。
import { SKILL_KEY_LABELS } from "./keys.js";
import { RECRUIT } from "./rules.js";
import { SLOT_LABELS } from "./view.js";

/**
 * 押すものの 1 つのまとまり: keys はキーの code（並べて出す）、range なら最初と最後だけを「〜」でつなぐ、head はキーの前に付ける名前、text はキーでないもの（押す場所など）
 * @typedef {{ keys?: readonly string[], range?: boolean, head?: string, text?: string }} Step
 */
/** @typedef {{ name: string, ways: readonly (readonly Step[])[], note?: string }} Operation 操作名、押し方（「または」で並べる。1 つの中の Step は続けて押す）、条件や補足 */
/** @typedef {{ title: string, operations: readonly Operation[] }} OperationGroup */
/** @typedef {{ lead: Step[], tips: readonly string[], groups: readonly OperationGroup[] }} ControlsPage lead はおすすめの操作の先頭の行 */
/** @typedef {"pc" | "touch"} Device */

const KEY_NAMES = /** @type {Readonly<Record<string, string>>} */ (Object.freeze({
  ArrowUp: "↑", ArrowLeft: "←", ArrowDown: "↓", ArrowRight: "→", Space: "スペース", Enter: "Enter", NumpadEnter: "Enter", Escape: "Esc", Slash: "?", Minus: "-", Equal: "=",
}));

/** キーの表示の名前 @param {string} code KeyboardEvent.code @returns {string} */
export const keyName = (code) => KEY_NAMES[code] ?? code.replace(/^(Key|Digit|Numpad)/, "");

/** @param {...string} keys @returns {Step} */
const key = (...keys) => ({ keys });
/** @param {...string} digits @returns {Step} */
const numpad = (...digits) => ({ head: "テンキー", keys: digits.map((d) => `Numpad${d}`) });
/** @param {string} text @returns {Step} */
const at = (text) => ({ text });
/** 持ち物の番号キー（1〜0 は続けて、- と = は別に出す） */
const DIGITS = SLOT_LABELS.slice(0, 10).map((d) => `Digit${d}`);

/** 操作の章の文言 */
export const CONTROLS_TEXT = Object.freeze({
  devices: Object.freeze({ pc: "PC", touch: "スマホ" }),
  device: "操作を見る端末",
  lead: "おすすめ",
  or: "または",
  then: "続けて",
  to: "〜",
});

const NOTES = Object.freeze({
  walk: "敵が見えた・アイテムに乗った・階段・ダメージで止まる",
  foe: "攻撃・スキル・調べる。離れていれば近づく",
  self: "足踏み・スキル・足元・ステータス",
  foot: "拾う / 交換する / そのまま。アイテムに乗っているときだけ。自分で置いたものは、自動では拾わない",
  bag: "使う / 装備する / 投げる / 置く。2 個以上なら、まとめても置ける。足元がふさがっていれば近くに置く。乗せる・長押しで説明",
  skill: "向きが要るものは向きを選ぶ。周りに当たるものは範囲を見て、もう一度押す。数字はクールタイムの残り",
  tactic: "戦う / ついて / 自由",
  settings: "「ぶつかると攻撃」と「アイテムに乗ったとき」（自動で拾う / 確認する / 拾わない）を変えられる",
  look: "離すと元に戻る。ターンは進まない",
  bumpOff: "設定「ぶつかると攻撃」が OFF なら向きを変えるだけ",
});

/** まとまりの名前。どちらの端末も同じ 3 つ */
const GROUPS = Object.freeze({ move: "動く・戦う", party: "持ち物・仲間・技", open: "画面を開く" });

/** 操作の一覧。よく使う順 @type {Readonly<Record<Device, ControlsPage>>} */
export const CONTROLS = Object.freeze({
  pc: {
    lead: [{ head: "移動は", keys: ["KeyW", "KeyA", "KeyS", "KeyD"] }, at("ほかはクリック")],
    tips: ["敵の方へ動くと攻撃。敵をクリックすると攻撃や技を選べる", "持ち物・仲間・地図・ボタンもクリックで使える"],
    groups: [
      { title: GROUPS.move, operations: [
        { name: "移動", ways: [[key("KeyW", "KeyA", "KeyS", "KeyD")], [key("ArrowUp", "ArrowLeft", "ArrowDown", "ArrowRight")], [numpad("8", "4", "2", "6")]], note: "隣のマスのクリックでも 1 歩。仲間のいるマスへ動くと入れ替わる" },
        { name: "斜めに移動", ways: [[key("KeyQ", "KeyE", "KeyZ", "KeyC")], [numpad("7", "9", "1", "3")]] },
        { name: "攻撃", ways: [[at("敵の方へ動く")], [key("KeyF")]], note: `F は向いている方の隣へ。${NOTES.bumpOff}` },
        { name: "足踏み", ways: [[key("Space")], [numpad("5")]], note: "その場で 1 ターン待つ" },
        { name: "自動で歩く", ways: [[at("床をクリック")]], note: `${NOTES.walk}。もう一度で止める` },
        { name: "敵を選ぶ", ways: [[at("モンスターをクリック")]], note: NOTES.foe },
        { name: "自分のメニュー", ways: [[at("自分をクリック")]], note: NOTES.self },
        { name: "階段を降りる", ways: [[key("Enter")]], note: "階段の上で。テンキーの Enter でもよい" },
        { name: "向きだけ変える", ways: [[key("KeyX"), at("移動キー")]] },
        { name: "周りを見渡す", ways: [[at("盤面を右ボタンでドラッグ")]], note: NOTES.look },
      ] },
      { title: GROUPS.party, operations: [
        { name: "スキル 1〜6", ways: [[key(...SKILL_KEY_LABELS.map((k) => `Key${k}`))], [at("スキルのボタン")]], note: NOTES.skill },
        { name: "向きを選ぶ", ways: [[at("移動キー")], [at("盤面のマスか敵をクリック")]], note: "投げる向き・スキルの向き" },
        { name: "持ち物を使う", ways: [[key("KeyI"), { keys: DIGITS, range: true }, key("Minus", "Equal")], [at("持ち物をクリック")]], note: `番号キーは持ち物の並び順。クリックなら ${NOTES.bag}` },
        { name: "足元", ways: [[key("KeyG")], [at("足元ボタン")]], note: NOTES.foot },
        { name: "作戦（全員）", ways: [[key("KeyR")], [at("「全員」のボタン")]], note: NOTES.tactic },
        { name: "作戦（1 体）", ways: [[key("KeyP"), { keys: DIGITS.slice(0, RECRUIT.maxAllies) }], [at("カードの作戦のボタン")]] },
      ] },
      { title: GROUPS.open, operations: [
        { name: "全体マップ", ways: [[key("KeyM")], [at("右上の地図")]] },
        { name: "ステータス", ways: [[key("KeyT")], [at("上の Lv や HP")], [at("仲間のカード")]] },
        { name: "記録", ways: [[key("KeyB")]], note: "仲間・図鑑・実績・記録を見る" },
        { name: "設定", ways: [[key("KeyO")]], note: NOTES.settings },
        { name: "遊び方", ways: [[key("KeyH")], [key("Slash")]] },
        { name: "決める・閉じる", ways: [[key("Enter")], [key("Escape")]], note: "確認の画面では Enter が決める、Esc がやめる。仲間の申し出は Esc では閉じず、番号キーかボタンで選ぶ" },
        { name: "メニュー", ways: [[key("Escape")]], note: "何も開いていないとき" },
      ] },
    ],
  },
  touch: {
    lead: [at("床や敵を押すだけで遊べる")],
    tips: ["敵の方へ動くと攻撃。敵を押すと攻撃や技を選べる", "スキル・持ち物・効果・パッシブは、長押しで説明"],
    groups: [
      { title: GROUPS.move, operations: [
        { name: "自動で歩く", ways: [[at("床を押す")]], note: `${NOTES.walk}。もう一度押すと止まる` },
        { name: "1 歩動く", ways: [[at("隣のマスを押す")], [at("盤面をなぞる")]], note: "仲間のいるマスへ動くと入れ替わる" },
        { name: "攻撃", ways: [[at("敵の方へ動く")], [at("モンスターを押す")]], note: `押すと、${NOTES.foe}。${NOTES.bumpOff}` },
        { name: "自分のメニュー", ways: [[at("自分を押す")]], note: NOTES.self },
        { name: "周りを見渡す", ways: [[at("盤面を 2 本指でなぞる")]], note: NOTES.look },
      ] },
      { title: GROUPS.party, operations: [
        { name: "スキル", ways: [[at("スキルのボタン")]], note: NOTES.skill },
        { name: "向きを選ぶ", ways: [[at("盤面のマスか敵を押す")]], note: "投げる向き・スキルの向き" },
        { name: "持ち物", ways: [[at("持ち物を押す")]], note: NOTES.bag },
        { name: "足元", ways: [[at("足元ボタン")]], note: NOTES.foot },
        { name: "作戦（1 体）", ways: [[at("カードの作戦のボタン")]], note: NOTES.tactic },
        { name: "作戦（全員）", ways: [[at("「全員」のボタン")]], note: "まとめて切り替える" },
      ] },
      { title: GROUPS.open, operations: [
        { name: "全体マップ", ways: [[at("ログの右の地図")]] },
        { name: "ステータス", ways: [[at("上の Lv や HP")], [at("仲間のカード")]] },
        { name: "設定", ways: [[at("設定ボタン")]], note: NOTES.settings },
        { name: "記録・遊び方", ways: [[at("それぞれのボタン")]], note: "「記録」では、仲間・図鑑・実績・記録を見られる" },
      ] },
    ],
  },
});
