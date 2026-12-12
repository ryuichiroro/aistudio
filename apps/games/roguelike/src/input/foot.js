// 足元の画面の選択肢（GD 26.2・26.3）。DOM を使わない。表示は ui/foot.js、入力の振り分けは main.js。
import { EQUIP_SLOTS, INVENTORY_MAX } from "../data/rules.js";
import { itemById } from "../data/items.js";
import { TEXT } from "../data/view.js";
import { PLAY_TEXT } from "../data/play-text.js";
import { itemAt } from "../core/items.js";
import { canSwap, canWear } from "../core/footing.js";

/** @typedef {import("../core/reduce.js").GameState} GameState */
/** @typedef {import("../core/reduce.js").Action} Action */
/** @typedef {{ step: "menu" | "swap", cursor: number, asked?: boolean }} FootView 足元の画面（menu: 拾う / 交換する / そのまま、swap: 手放すものを選ぶ）。asked は乗った直後の確認（GD 35.5） */
/**
 * 1 つの選択肢。action があれば選ぶとそれを渡して閉じる。next なら交換の一覧へ、close なら閉じるだけ、back なら最初の選択へ戻る。
 * @typedef {{ label: string, disabled: boolean, action?: Action, next?: true, close?: true, back?: true }} FootOption
 */

/**
 * 足元にアイテムがあるか（足元のボタンを出すか）。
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
  return hasFootItem(state) && state.inventory.length >= INVENTORY_MAX;
}

/**
 * 1 手のあとに、乗ったアイテムの確認を出すか（GD 35.5）: 移動で別のマスに移り、そこにアイテムがあるとき。
 * @param {GameState} prev
 * @param {GameState} next
 * @param {Action} action
 * @returns {boolean}
 */
export function asksFoot(prev, next, action) {
  return action.type === "move" && prev.floor === next.floor && (prev.player.x !== next.player.x || prev.player.y !== next.player.y) && hasFootItem(next);
}

/**
 * ほかの確認（レベルアップの選択・スキルの入れ替え・仲間の申し出・階段）に答えるのを待っているか。その間は足元の画面を出さない。
 * @param {GameState} state
 * @returns {boolean}
 */
export function awaitsAnswer(state) {
  return state.skillOffer !== null || Boolean(state.levelChoice) || state.offer !== null || state.stairsPrompt;
}

/**
 * 画面の見出し（足元のアイテムの名前）。キーの案内は ui/key-text.js の印つき。
 * @param {GameState} state
 * @param {FootView} foot
 * @returns {string}
 */
export function footTitle(state, foot) {
  const kind = itemAt(state, state.player);
  const name = kind ? itemById(kind).name : "";
  if (foot.asked && foot.step === "menu") return `${PLAY_TEXT.askTitle(name)}{\n（${PLAY_TEXT.askHint}）}`;
  return foot.step === "menu" ? TEXT.footTitle(name) : TEXT.footSwapTitle(name);
}

/**
 * 選択肢の並び。menu は 拾う（いっぱいなら選べない）/ 交換する（手放せるものがなければ選べない）/ そのまま。
 * 乗った直後の確認（asked）では 拾う（ターンを使わない。いっぱいなら代わりに 交換する）/ 拾わない。
 * 足元が装備品なら、どちらも 2 番目に 装備する（持ち物がいっぱいでも選べる）が入る。
 * swap は持ち物（位置の順）→ 装備しているもの（枠の順）→ 戻る。選べないものは disabled。
 * @param {GameState} state
 * @param {FootView} foot
 * @returns {FootOption[]}
 */
export function footOptions(state, foot) {
  /** @type {FootOption[]} */
  const swaps = [
    ...state.inventory.map((kind, index) => ({ label: TEXT.footGive(itemById(kind).name), disabled: !canSwap(state, { index }), action: /** @type {Action} */ ({ type: "swap", give: { index } }) })),
    ...EQUIP_SLOTS.filter((slot) => state.player.equipment[slot]).map((slot) => ({
      label: TEXT.footGiveWorn(itemById(/** @type {string} */ (state.player.equipment[slot])).name),
      disabled: !canSwap(state, { slot }),
      action: /** @type {Action} */ ({ type: "swap", give: { slot } }),
    })),
  ];
  if (foot.step === "swap") return [...swaps, { label: TEXT.footBack, disabled: false, back: true }];
  /** @type {FootOption[]} 装備品だけに出す（GD 42 章） */
  const wear = canWear(state) ? [{ label: TEXT.footWear, disabled: false, action: { type: "wear" } }] : [];
  if (foot.asked) {
    const full = state.inventory.length >= INVENTORY_MAX;
    return [
      full ? { label: TEXT.footSwap, disabled: !swaps.some((o) => !o.disabled), next: true } : { label: TEXT.footPickup, disabled: false, action: { type: "pickup", free: true } },
      ...wear,
      { label: PLAY_TEXT.askLeave, disabled: false, close: true },
    ];
  }
  return [
    { label: TEXT.footPickup, disabled: state.inventory.length >= INVENTORY_MAX, action: { type: "pickup" } },
    ...wear,
    { label: TEXT.footSwap, disabled: !swaps.some((o) => !o.disabled), next: true },
    { label: TEXT.footLeave, disabled: false, close: true },
  ];
}

/**
 * 交換の一覧から最初の選択へ戻った画面（カーソルは「交換する」）。
 * @param {GameState} state
 * @param {FootView} foot
 * @returns {FootView}
 */
export function backToMenu(state, foot) {
  const menu = /** @type {FootView} */ ({ ...foot, step: "menu", cursor: 0 });
  return { ...menu, cursor: Math.max(0, footOptions(state, menu).findIndex((o) => o.next)) };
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
