import { QUALITY, COMBAT } from "../data/fx.js";
// 設定画面に入れる操作の設定の行（GD 17.3・35.4・35.5）: 8 方向パッド・ぶつかると攻撃・アイテムに乗ったとき・敵の HP バー（GD 92 章）・キーの表示（GD 37.1）・主人公の名前（GD 58 章）・セーブしてタイトルへ（GD 90 章）。押すと切り替える。描画と入力の受け取りのみ。
import { TIP_RULES } from "../data/tips.js";
import { THEME, TEXT } from "../data/view.js";
import { PLAY_TEXT } from "../data/play-text.js";
import { PANEL_TEXT } from "../data/panel.js";
import { NAME_TEXT } from "../data/hero-name.js";
import { MESSAGES } from "../data/messages.js";
import { nextItemStep, nextKeyHints } from "./control-settings.js";

/** @typedef {import("./control-settings.js").ControlSettings} ControlSettings */

/**
 * 設定の行を作る。
 * @param {(change: Partial<ControlSettings>) => void} onChange 変える項目だけを渡す
 * @param {boolean} phone スマホか（キーの表示の行を出さない）
 * @param {() => void} onRename 主人公の名前を変える
 * @param {() => void} onLeave セーブしてタイトルに戻る
 * @returns {{ lead: HTMLElement[], elements: HTMLElement[], update: (s: ControlSettings, heroName: string | null, playing: boolean) => void }} lead は設定画面のいちばん上に置く行。playing は冒険中か（冒険中だけ「セーブしてタイトルへ」を出す）
 */
export function createSettingRows(onChange, phone, onRename, onLeave) {
  /** @type {ControlSettings | null} */
  let now = null;
  /** @param {string} label @param {(s: ControlSettings) => string} text @param {(s: ControlSettings) => Partial<ControlSettings>} next */
  const row = (label, text, next) => {
    const r = createRow(label, () => { if (now) onChange(next(now)); });
    r.button.dataset.choiceSound = "cursor";
    return { element: r.element, update: (/** @type {ControlSettings} */ s) => { r.button.textContent = text(s); } };
  };
  const rows = [
    row(COMBAT.setting, s => QUALITY[s.quality ?? "normal"], s => ({ quality: s.quality === "light" ? "off" : s.quality === "off" ? "normal" : "light" })),
    row(TIP_RULES.setting, (s) => TEXT.onOff(s.tips), (s) => ({ tips: !s.tips })),
    row(TEXT.padSetting, (s) => TEXT.padState(s.showPad), (s) => ({ showPad: !s.showPad })),
    row(PLAY_TEXT.bumpSetting, (s) => TEXT.onOff(s.bumpAttack), (s) => ({ bumpAttack: !s.bumpAttack })),
    row(PLAY_TEXT.itemStepSetting, (s) => PLAY_TEXT.itemSteps[s.itemStep], (s) => ({ itemStep: nextItemStep(s.itemStep) })),
    row(PLAY_TEXT.foeHpSetting, (s) => TEXT.onOff(s.foeHp), (s) => ({ foeHp: !s.foeHp })),
    ...(phone ? [] : [row(PANEL_TEXT.keyHintsSetting, (s) => PANEL_TEXT.keyHints[s.keyHints], (s) => ({ keyHints: nextKeyHints(s.keyHints) }))]),
  ];
  const name = createRow(NAME_TEXT.setting, onRename);
  const leave = createRow(PLAY_TEXT.leaveSetting, onLeave);
  leave.button.dataset.choiceSound = "cancel";
  leave.button.textContent = PLAY_TEXT.leave;
  leave.button.style.borderColor = THEME.accent;
  return {
    lead: [leave.element],
    elements: [name.element, ...rows.map((r) => r.element)],
    update(s, heroName, playing) {
      now = s;
      name.button.textContent = heroName || MESSAGES.you;
      leave.element.style.display = playing ? "flex" : "none";
      for (const r of rows) r.update(s);
    },
  };
}

/**
 * 「名前: 状態」の行。
 * @param {string} label
 * @param {() => void} onClick
 * @returns {{ element: HTMLElement, button: HTMLButtonElement }}
 */
function createRow(label, onClick) {
  const element = document.createElement("div");
  Object.assign(element.style, { display: "flex", alignItems: "center", gap: "8px" });
  const name = document.createElement("span");
  name.textContent = label;
  Object.assign(name.style, { flex: "1", color: THEME.text });
  const button = document.createElement("button");
  button.type = "button";
  Object.assign(button.style, {
    font: "inherit", color: THEME.text, background: "transparent", border: `1px solid ${THEME.border}`, borderRadius: `${THEME.radius}px`,
    minWidth: "5em", minHeight: "44px", padding: "0 10px", cursor: "pointer", touchAction: "manipulation", whiteSpace: "nowrap",
  });
  button.addEventListener("click", onClick);
  element.append(name, button);
  return { element, button };
}
