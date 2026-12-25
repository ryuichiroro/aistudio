// ぬしの知らせ（GD 225 章）: 対面の窓（絵・名前。ふつうのぬしは Lv、ぬし専用モンスターは危険度）と、気配（どこかにいる）の札。どこを押しても閉じる。描画のみ。
import { dangerOf } from "../core/lords.js";
import { monsterName } from "../core/monster.js";
import { MIGHTY_AURA } from "../data/board-view.js";
import { WINDOW, Z } from "../data/design.js";
import { ELITE_TEXT } from "../data/elites.js";
import { NUSHI_NOTICE as N, NUSHI_NOTICE_TEXT as T } from "../data/nushi-notice.js";
import { THEME } from "../data/view.js";
import { createButton } from "./button.js";
import { monsterPortrait } from "./monster-portrait.js";
import { createSpot } from "./menu-place.js";
import { createWindow } from "./window.js";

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
  if (m.elite) return { title: ELITE_TEXT.meet, lines: [name, T.level(m.level), ELITE_TEXT.note], monster: m };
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
  const close = createButton(T.signCloseMark, undefined, { sound: "none" });
  close.setAttribute("aria-label", T.signClose);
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
 * @param {() => import("./menu-place.js").WindowSpace | null} [space] スマホで、置いてよい範囲と隠さない所（GD 246 章）。null なら真ん中の上寄り
 * @returns {{ element: HTMLElement, place: () => void, update: (state: GameState, notice: NushiNotice | null, still: boolean) => void }} still は動かさない（動きを減らす設定）
 */
export function createNushiDialog(onClose, space = () => null) {
  const win = createWindow("nushi", { fit: true, line: "alert", dim: true, zIndex: Z.window, onClose: () => {}, closeSound: "none" }); // 「閉じる」も、下の click で受ける
  const { element } = win;
  element.className += " win-high";
  element.style.cursor = "pointer";
  element.dataset.choiceSound = "none"; // 音は閉じられたかどうかで main.js が決める
  element.setAttribute("role", "alertdialog");
  element.addEventListener("click", onClose);
  const body = document.createElement("div");
  Object.assign(body.style, { display: "flex", alignItems: "center", gap: "12px" });
  win.body.append(body);
  let shown = "";
  const spot = createSpot(element, space);
  const place = () => spot(shown || null);
  return {
    element,
    place,
    update(state, notice, still) {
      const key = notice ? `${notice.kind}:${notice.ids}` : "";
      if (key === shown) return;
      shown = key;
      win.show(notice !== null);
      if (!notice) { place(); return; }
      const view = noticeView(state, notice);
      element.setAttribute("aria-label", [view.title, ...view.lines].join(" "));
      win.heading(view.title);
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
      place();
      if (still) return;
      const glow = (/** @type {number} */ px) => `0 0 ${px}px ${N.border}, 0 0 0 100vmax ${WINDOW.dim}`; // 出るときだけ赤く光る
      element.animate([{ boxShadow: glow(0), opacity: 0 }, { boxShadow: glow(N.glow * 2), opacity: 1 }, { boxShadow: glow(0) }], { duration: N.openMs, easing: "ease-out" });
    },
  };
}
