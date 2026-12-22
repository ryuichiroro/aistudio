// ぬしの知らせ（GD 225 章）: 対面の窓（絵・名前。ふつうのぬしは Lv、ぬし専用モンスターは危険度）と、気配（どこかにいる）の札。どこを押しても閉じる。描画のみ。
import { dangerOf } from "../core/lords.js";
import { monsterName } from "../core/monster.js";
import { MIGHTY_AURA } from "../data/board-view.js";
import { NUSHI_NOTICE as N, NUSHI_NOTICE_TEXT as T } from "../data/nushi-notice.js";
import { THEME } from "../data/view.js";
import { overlayButton } from "./ally-compare.js";
import { monsterPortrait } from "./monster-portrait.js";

/** @typedef {import("../core/reduce.js").GameState} GameState */
/** @typedef {import("../core/nushi-notice.js").NushiNotice} NushiNotice */
/** monster は対面の相手（気配では null。ふつうのぬしの名前も出さない） @typedef {{ title: string, lines: string[], monster: import("../core/monster.js").Monster | null }} NoticeView */

/** 窓と札に出す文 @param {GameState} state @param {NushiNotice} notice @returns {NoticeView} */
export function noticeView(state, { kind, ids }) {
  const foes = state.monsters.filter((m) => ids.includes(m.id));
  if (kind === "sign") {
    const lairs = foes.filter((m) => m.lair).map(() => T.lair);
    return { title: T.sign, lines: [...(foes.length > lairs.length ? [T.here(foes.length)] : []), ...lairs], monster: null };
  }
  const [m] = foes;
  const danger = m.lair ? dangerOf(state, m) : null;
  const name = monsterName({ ...m, told: "met" }); // ここで初めて名乗る
  return { title: T.meet, lines: [name, ...(danger ? [T.danger(danger.stars), danger.label] : [T.level(m.level), T.mate])], monster: m };
}

/**
 * 気配の札を作る。操作は止めず、押すか Esc で閉じるまで残る。盤面の下の案内の上に積む。
 * @param {() => void} onClose
 * @returns {{ element: HTMLElement, update: (state: GameState, notice: NushiNotice | null) => void }}
 */
export function createNushiSign(onClose) {
  const element = document.createElement("div");
  element.dataset.bar = "nushiSign";
  element.dataset.choiceSound = "none";
  element.setAttribute("role", "status");
  Object.assign(element.style, {
    display: "none", alignItems: "center", gap: "8px", padding: "4px 4px 4px 8px", pointerEvents: "auto", cursor: "pointer", background: THEME.panel, borderLeft: `3px solid ${N.border}`, lineHeight: "1.35", fontSize: "0.92em",
  });
  element.addEventListener("click", (e) => { e.stopPropagation(); onClose(); }); // 「×」もここで受ける。下のマスは押さない
  const text = document.createElement("div");
  Object.assign(text.style, { flex: "1 1 0", minWidth: "0", overflowWrap: "anywhere" });
  const close = overlayButton(T.signCloseMark, () => {});
  close.setAttribute("aria-label", T.signClose);
  close.dataset.choiceSound = "none";
  Object.assign(close.style, { flex: "none", width: `${N.closePx}px`, minHeight: `${N.closePx}px`, padding: "0" });
  element.append(text, close);
  let shown = "";
  return {
    element,
    update(state, notice) {
      const key = notice ? `${notice.ids}` : "";
      if (key === shown) return;
      shown = key;
      element.style.display = notice ? "flex" : "none";
      if (!notice) return;
      const view = noticeView(state, notice);
      const title = document.createElement("div");
      title.textContent = view.title;
      Object.assign(title.style, { color: N.border, fontWeight: "bold" });
      text.replaceChildren(title, view.lines.join("　"));
    },
  };
}

/**
 * 対面の窓を作る。
 * @param {() => void} onClose
 * @returns {{ element: HTMLElement, update: (state: GameState, notice: NushiNotice | null, still: boolean) => void }} still は動かさない（動きを減らす設定）
 */
export function createNushiDialog(onClose) {
  const element = document.createElement("div");
  Object.assign(element.style, {
    position: "absolute", left: "50%", top: "40%", transform: "translate(-50%, -50%)", display: "none", zIndex: "1", boxSizing: "border-box",
    width: "max-content", maxWidth: `min(calc(92 * var(--vw, 1vw)), ${N.width}px)`, maxHeight: "calc(86 * var(--dvh, 1dvh))", overflowY: "auto",
    flexDirection: "column", gap: "8px", padding: "10px 14px", cursor: "pointer",
    background: THEME.panel, border: `2px solid ${N.border}`, borderRadius: `${THEME.radius}px`, boxShadow: `0 0 ${N.glow}px ${N.border}`,
  });
  element.dataset.dialog = "nushi";
  element.dataset.choiceSound = "none"; // 音は閉じられたかどうかで main.js が決める
  element.setAttribute("role", "alertdialog");
  element.addEventListener("click", (e) => { e.stopPropagation(); onClose(); }); // 「閉じる」もここで受ける
  const title = document.createElement("div");
  Object.assign(title.style, { color: N.border, fontWeight: "bold", fontSize: "1.15em" });
  const body = document.createElement("div");
  Object.assign(body.style, { display: "flex", alignItems: "center", gap: "12px" });
  const close = overlayButton(T.close, () => {});
  close.style.minHeight = `${N.closePx}px`;
  close.dataset.choiceSound = "none";
  element.append(title, body, close);
  let shown = "";
  return {
    element,
    update(state, notice, still) {
      const key = notice ? `${notice.kind}:${notice.ids}` : "";
      if (key === shown) return;
      shown = key;
      element.style.display = notice ? "flex" : "none";
      if (!notice) return;
      const view = noticeView(state, notice);
      element.setAttribute("aria-label", [view.title, ...view.lines].join(" "));
      title.textContent = view.title;
      const text = document.createElement("div");
      Object.assign(text.style, { minWidth: "0", overflowWrap: "anywhere", lineHeight: "1.5" });
      text.append(...view.lines.map((line, i) => {
        const el = document.createElement("div");
        el.textContent = line;
        if (view.monster && i === 0) Object.assign(el.style, { color: THEME.accent, fontWeight: "bold" });
        return el;
      }));
      const { monster: m } = view;
      body.replaceChildren(...(m ? [monsterPortrait(m, N.scale, { sparkle: m.shiny, glow: `drop-shadow(0 0 6px ${MIGHTY_AURA.color})` })] : []), text);
      if (still) return;
      const off = { boxShadow: `0 0 0 ${N.border}` };
      element.animate([{ ...off, opacity: 0 }, { boxShadow: `0 0 ${N.glow * 2}px ${N.border}`, opacity: 1 }, { boxShadow: `0 0 ${N.glow}px ${N.border}` }], { duration: N.openMs, easing: "ease-out" });
    },
  };
}
