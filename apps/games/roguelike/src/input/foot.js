// 足元の画面の選択肢（GD 26.2・26.3）。DOM を使わない。表示は ui/foot.js、入力の振り分けは main.js。
import { currentChoice } from "../core/choices.js";
import { EQUIP_SLOTS, RECRUIT } from "../data/rules.js";
import { skillById } from "../data/skills.js";
import { itemById, withCount } from "../data/items.js";
import { TEXT } from "../data/view.js";
import { PLAY_TEXT } from "../data/play-text.js";
import { countAt } from "../core/bag.js";
import { canPickUp, isOwnFoot, itemAt } from "../core/items.js";
import { monsterName } from "../core/monster.js";
import { rankOf } from "../core/stats.js";
import { canRest, needsRest, restAllowed } from "../core/rest.js";
import { recruitLevel } from "../core/allies.js";
import { lostAllies } from "../core/revive.js";
import { canSwap, canWear, footInBag } from "../core/footing.js";

/** @typedef {import("../core/reduce.js").GameState} GameState */
/** @typedef {import("../core/reduce.js").Action} Action */
/** @typedef {{ step: "menu" | "swap" | "rest" | "revive", cursor: number, asked?: boolean, offerAuto?: boolean }} FootView 足元の画面（menu: 拾う / 交換する / そのまま、swap: 手放すものを選ぶ、rest: 道しるべの加護、revive: よみがえらせる仲間を選ぶ。GD 59 章）。asked は乗った直後の確認（GD 35.5）、offerAuto は「今後表示しない」（これからは自動で拾う）を出すか */
/**
 * 1 つの選択肢。use なら足元のアイテムをその場で使う（向きや相手を選ぶものはその画面へ。GD 156 章）。action があれば選ぶとそれを渡して閉じる。next ならその画面へ、close なら閉じるだけ、back なら最初の選択へ戻る。equip なら持ち物からと同じ、装備する相手を選ぶ画面を開く（GD 78 章）。auto なら、その場で拾い、設定も「自動で拾う」に変える（GD 35.5）。
 * @typedef {{ label: string, disabled: boolean, action?: Action, next?: FootView["step"], close?: true, back?: true, equip?: true, use?: true, auto?: true }} FootOption
 */

/**
 * 足元に何かあるか（アイテムか、加護の残った道しるべ。足元のボタンを出すか）。
 * @param {GameState} state
 * @returns {boolean}
 */
export function hasFoot(state) {
  return hasFootItem(state) || canRest(state);
}

/**
 * 1 手のあとに、道しるべの加護を使うか聞くか: 加護の残った道しるべへ移ったとき。
 * @param {GameState} prev
 * @param {GameState} next
 * @returns {boolean}
 */
export function asksRest(prev, next) {
  return canRest(next) && (prev.floor !== next.floor || prev.player.x !== next.player.x || prev.player.y !== next.player.y);
}

/**
 * 開くときの足元の画面。加護の残った道しるべの上なら加護が先。
 * @param {GameState} state
 * @param {boolean} [asked] 乗った直後の確認か
 * @param {import("../ui/control-settings.js").ItemStep} [itemStep] 設定「アイテムに乗ったとき」。もう自動なら、自動で拾う案内を出さない
 * @returns {FootView}
 */
export function openingFoot(state, asked = false, itemStep = "auto") {
  const foot = /** @type {FootView} */ ({ step: canRest(state) ? "rest" : "menu", cursor: 0, ...(asked ? { asked } : {}), ...(asked && itemStep !== "auto" ? { offerAuto: true } : {}) });
  return foot.step === "rest" ? { ...foot, cursor: footOptions(state, foot).findIndex((o) => !o.disabled) } : foot;
}

/**
 * 足元にアイテムがあるか。
 * @param {GameState} state
 * @returns {boolean}
 */
export function hasFootItem(state) {
  return state.status === "playing" && itemAt(state, state.player) !== null;
}

/**
 * 持ち物がいっぱいで、足元にアイテムがあるか（足元のボタンを目立たせる）。
 * @param {GameState} state
 * @returns {boolean}
 */
export function footNeedsAttention(state) {
  return hasFootItem(state) && !canPickUp(state);
}

/**
 * 1 手のあとに、乗ったアイテムの確認を出すか（GD 35.5）: 移動で別のマスに移り、そこにアイテムがあるとき。「自動で拾う」なら、持ち物がいっぱいで拾えなかったときだけ（GD 219 章。自分で置いたものでは出さない。GD 229 章）。
 * @param {GameState} prev
 * @param {GameState} next
 * @param {Action} action
 * @param {import("../ui/control-settings.js").ItemStep} [itemStep] 設定「アイテムに乗ったとき」
 * @returns {boolean}
 */
export function asksFoot(prev, next, action, itemStep = "ask") {
  if (itemStep === "leave" || (itemStep === "auto" && (!footNeedsAttention(next) || isOwnFoot(next)))) return false;
  const used = action.type === "skill" ? prev.player.skills[action.slot] : undefined;
  const steps = action.type === "move" || (used && (skillById(used.id).stepIn || skillById(used.id).kind === "swap")); // 踏み込む技と入れ替わる技も、歩いて乗ったのと同じ（GD 249 章）
  return Boolean(steps) && prev.floor === next.floor && (prev.player.x !== next.player.x || prev.player.y !== next.player.y) && hasFootItem(next);
}

/**
 * ほかの確認（レベルアップの選択・スキルの入れ替え・仲間の申し出・階段）に答えるのを待っているか。その間は足元の画面を出さない。
 * @param {GameState} state
 * @returns {boolean}
 */
export function awaitsAnswer(state) {
  return currentChoice(state) !== null;
}

/**
 * 画面の見出し（足元のアイテムの名前）。キーの案内は ui/key-text.js の印つき。
 * @param {GameState} state
 * @param {FootView} foot
 * @returns {string}
 */
export function footTitle(state, foot) {
  if (foot.step === "rest") return PLAY_TEXT.restTitle;
  if (foot.step === "revive") return PLAY_TEXT.reviveTitle;
  const kind = itemAt(state, state.player);
  const pile = state.items.find((it) => it.x === state.player.x && it.y === state.player.y)?.n ?? 1;
  const name = kind ? withCount(itemById(kind).name, pile) : "";
  if (foot.asked && foot.step === "menu") return `${PLAY_TEXT.askTitle(name)}{\n（${PLAY_TEXT.askHint}）}`;
  return foot.step === "menu" ? TEXT.footTitle(name) : TEXT.footSwapTitle(name);
}

/**
 * 選択肢の並び。menu は 拾う（いっぱいなら選べない）/ 交換する（手放せるものがなければ選べない）/ そのまま。
 * 乗った直後の確認（asked）では 拾う（ターンを使わない。いっぱいなら代わりに 交換する）/ 拾わない / 今後表示しない（その場で拾い、これからは自動で拾う。offerAuto で、いっぱいでないとき）。
 * 足元が装備品なら、どちらも 2 番目に 装備する（持ち物がいっぱいでも選べる）が入る（相手を選ぶ画面へ）。
 * rest は みんなの HP を回復 / 仲間をよみがえらせる / （アイテムもあれば）足元のアイテム / あとで。revive は倒れた仲間（新しい順）→ 戻る。
 * swap は持ち物（位置の順）→ 装備しているもの（枠の順）→ 戻る。選べないものは disabled。
 * @param {GameState} state
 * @param {FootView} foot
 * @returns {FootOption[]}
 */
export function footOptions(state, foot) {
  if (foot.step === "rest" || foot.step === "revive") return restOptions(state, foot.step);
  /** @type {FootOption[]} */
  const swaps = [
    ...state.inventory.map((kind, index) => ({ label: TEXT.footGive(withCount(itemById(kind).name, countAt(state, index))), disabled: !canSwap(state, { index }), action: /** @type {Action} */ ({ type: "swap", give: { index } }) })),
    ...EQUIP_SLOTS.filter((slot) => state.player.equipment[slot]).map((slot) => ({
      label: TEXT.footGiveWorn(itemById(/** @type {string} */ (state.player.equipment[slot])).name),
      disabled: !canSwap(state, { slot }),
      action: /** @type {Action} */ ({ type: "swap", give: { slot } }),
    })),
  ];
  if (foot.step === "swap") return [...swaps, { label: TEXT.footBack, disabled: false, back: true }];
  /** @type {FootOption[]} 装備品だけに出す（GD 42 章） */
  const wear = canWear(state) ? [{ label: TEXT.footWear, disabled: false, equip: true }] : [];
  /** @type {FootOption[]} 使うものだけに出す（GD 156 章） */
  const use = footInBag(state) ? [{ label: TEXT.footUse, disabled: false, use: true }] : [];
  if (foot.asked) {
    const full = !canPickUp(state);
    return [
      full ? { label: TEXT.footSwap, disabled: !swaps.some((o) => !o.disabled), next: "swap" } : { label: TEXT.footPickup, disabled: false, action: { type: "pickup", free: true } },
      ...use,
      ...wear,
      { label: PLAY_TEXT.askLeave, disabled: false, close: true },
      ...(foot.offerAuto && !full ? [/** @type {FootOption} */ ({ label: PLAY_TEXT.askAuto, disabled: false, auto: true, action: { type: "pickup", free: true } })] : []),
    ];
  }
  return [
    { label: TEXT.footPickup, disabled: !canPickUp(state), action: { type: "pickup" } },
    ...use,
    ...wear,
    { label: TEXT.footSwap, disabled: !swaps.some((o) => !o.disabled), next: "swap" },
    { label: TEXT.footLeave, disabled: false, close: true },
  ];
}

/**
 * 道しるべの加護の選択肢（GD 59 章）。
 * @param {GameState} state
 * @param {"rest" | "revive"} step
 * @returns {FootOption[]}
 */
function restOptions(state, step) {
  const lost = lostAllies(state);
  if (step === "revive") {
    return [
      ...lost.toReversed().map((a) => ({ label: PLAY_TEXT.reviveOption(monsterName(a), recruitLevel(state.player.level), rankOf(a.ivs)), disabled: !restAllowed(state, a.id), action: /** @type {Action} */ ({ type: "rest", ally: a.id }) })),
      { label: TEXT.footBack, disabled: false, back: true },
    ];
  }
  const full = state.allies.length >= RECRUIT.maxAllies;
  return [
    { label: needsRest(state) ? PLAY_TEXT.restHeal : PLAY_TEXT.restHealFull, disabled: !restAllowed(state), action: { type: "rest" } },
    { label: lost.length === 0 ? PLAY_TEXT.restReviveNobody : full ? PLAY_TEXT.restReviveFull : PLAY_TEXT.restRevive, disabled: lost.length === 0 || full, next: "revive" },
    ...(hasFootItem(state) ? [/** @type {FootOption} */ ({ label: PLAY_TEXT.restItem, disabled: false, next: "menu" })] : []),
    { label: PLAY_TEXT.restLater, disabled: false, close: true },
  ];
}

/**
 * 一覧から最初の選択へ戻った画面（カーソルは開いた選択肢）。
 * @param {GameState} state
 * @param {FootView} foot
 * @returns {FootView}
 */
export function backToMenu(state, foot) {
  const menu = /** @type {FootView} */ ({ ...foot, step: foot.step === "revive" ? "rest" : "menu", cursor: 0 });
  return { ...menu, cursor: Math.max(0, footOptions(state, menu).findIndex((o) => o.next === foot.step)) };
}

/**
 * 上下の入力でカーソルを動かす（端で止まる）。
 * @param {FootView} foot
 * @param {number} count 選択肢の数
 * @param {-1 | 1} delta
 * @returns {FootView}
 */
export function moveCursor(foot, count, delta) {
  return { ...foot, cursor: Math.max(0, Math.min(count - 1, foot.cursor + delta)) };
}
