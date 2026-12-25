import { QUALITY } from "../data/fx.js";
// 操作の設定（GD 17.3・35.4・35.5）: 8 方向パッドを出すか、アイテムに乗ったときどうするか、ぶつかると攻撃するか、キーの表示（GD 37.1）。保存と読み込みだけ（DOM を使わない）。
import { createStore } from "@kit/storage";
import { LONER_ID } from "../data/achievements.js";
import { KEY_HINTS } from "../data/panel.js";
import { MOVED_KEYS, SAVE_KEYS } from "../data/save-keys.js";
import { CONTROL_SETTINGS } from "../data/view.js";

/** @typedef {"ask" | "auto" | "leave"} ItemStep アイテムに乗ったとき: 確認する / 自動で拾う / 拾わない */
/** @typedef {{ quality?: keyof typeof QUALITY, tips: boolean, showPad: boolean, itemStep: ItemStep, bumpAttack: boolean, foeHp: boolean, noJoin: boolean, keyHints: import("../data/panel.js").KeyHints }} ControlSettings */
/** @typedef {Partial<Omit<ControlSettings, "keyHints">> & { showPad: boolean, autoPickup?: boolean, keyHints?: ControlSettings["keyHints"] | "auto" }} StoredSettings 保存されている形。autoPickup は前の版の「自動で拾う」、keyHints の auto は前の版の「自動」 */

/** 設定を切り替える順 @type {readonly ItemStep[]} */
export const ITEM_STEPS = Object.freeze(["ask", "auto", "leave"]);

/**
 * 設定として正しい形か（足りない項目は読むときに補うので、前の版も正しい）。
 * @param {unknown} v
 * @returns {v is StoredSettings}
 */
export function isControlSettings(v) {
  if (v === null || typeof v !== "object") return false;
  const s = /** @type {any} */ (v);
  const flag = (/** @type {unknown} */ x) => x === undefined || typeof x === "boolean";
  return (s.quality === undefined || Object.hasOwn(QUALITY, s.quality)) && typeof s.showPad === "boolean" && flag(s.autoPickup) && flag(s.bumpAttack) && flag(s.foeHp) && flag(s.noJoin) && flag(s.tips) && (s.itemStep === undefined || ITEM_STEPS.includes(s.itemStep)) && (s.keyHints === undefined || s.keyHints === "auto" || KEY_HINTS.includes(s.keyHints));
}

/**
 * 操作の設定の保存先。ない・壊れた値は既定値。読んだ値は loadControlSettings で足りない項目を補う。
 * @param {Pick<Storage, "getItem" | "setItem">} [storage] 既定は localStorage
 */
export function createControlSettingsStore(storage) {
  return createStore({
    key: CONTROL_SETTINGS.storeKey, version: CONTROL_SETTINGS.version, validate: isControlSettings, storage,
    defaults: /** @type {StoredSettings} */ ({ ...CONTROL_SETTINGS.defaults }),
  });
}

/**
 * 保存した設定を読み、足りない項目を既定値で埋める。前の版で「自動で拾う」が OFF なら「拾わない」にする（ON は標準だったので、今の標準にする）。キーの表示の「自動」は「表示しない」にする（GD 85 章）。
 * @param {{ load: () => StoredSettings }} store
 * @returns {ControlSettings}
 */
export function loadControlSettings(store) {
  const { autoPickup, keyHints = CONTROL_SETTINGS.defaults.keyHints, ...saved } = store.load();
  return { ...CONTROL_SETTINGS.defaults, ...(autoPickup === false ? { itemStep: /** @type {const} */ ("leave") } : {}), ...saved, keyHints: keyHints === "auto" ? "never" : keyHints };
}

/**
 * 遊んだ記録か操作の設定が残っているか（前の版の名前のキーも見る。音の設定だけなら、まだ遊んでいない）。保存先に触れなければ false。
 * @param {Pick<Storage, "getItem">} [storage] 既定は localStorage
 * @param {readonly string[]} [keys] 調べるキー（既定は音の設定のほか全部）
 * @returns {boolean}
 */
export function hasPlayed(storage, keys = Object.values(SAVE_KEYS).filter((k) => k !== SAVE_KEYS.sound)) {
  try {
    const from = storage ?? globalThis.localStorage;
    const old = /** @type {Readonly<Record<string, string>>} */ (MOVED_KEYS);
    return keys.some((k) => from.getItem(k) !== null || (k in old && from.getItem(old[k]) !== null));
  } catch {
    return false;
  }
}

/**
 * 起動時の操作の設定（GD 219 章）。新しく始める人は今の初期設定にして、その場で保存する（次からは記録があるので、保存しないと前の動きに戻ってしまう）。
 * ほかの保存を書く前に呼ぶ。
 * @param {ReturnType<typeof createControlSettingsStore>} store
 * @param {Pick<Storage, "getItem">} [storage] 既定は localStorage
 * @returns {ControlSettings}
 */
export function startControlSettings(store, storage) {
  if (hasPlayed(storage)) return loadControlSettings(store);
  const settings = { ...CONTROL_SETTINGS.defaults, ...CONTROL_SETTINGS.fresh };
  store.save(settings);
  return settings;
}

/** 設定「仲間にしない」が使えるか（実績「ひとりが好き」の達成で決まる。GD 258 章） @param {readonly string[]} done 達成済みの実績の id @returns {boolean} */
export const canNoJoin = (done) => done.includes(LONER_ID);

/** 「仲間にしない」が働くか。使えるようになる前は、保存がオンでもオフとして扱う @param {Pick<ControlSettings, "noJoin">} settings @param {readonly string[]} done @returns {boolean} */
export const noJoinOn = (settings, done) => settings.noJoin && canNoJoin(done);

/**
 * 「アイテムに乗ったとき」の次の選択。
 * @param {ItemStep} step
 * @returns {ItemStep}
 */
export function nextItemStep(step) {
  return ITEM_STEPS[(ITEM_STEPS.indexOf(step) + 1) % ITEM_STEPS.length];
}

/**
 * 「キーの表示」の次の選択。
 * @param {import("../data/panel.js").KeyHints} hints
 * @returns {import("../data/panel.js").KeyHints}
 */
export function nextKeyHints(hints) {
  return KEY_HINTS[(KEY_HINTS.indexOf(hints) + 1) % KEY_HINTS.length];
}
