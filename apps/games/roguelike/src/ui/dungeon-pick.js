// 「はじめから」のダンジョン選び（GD 188・189 章）。押すほか、移動キーで選んで Enter でも決められる。描画のみ。
import { KEY_BINDINGS } from "../data/keys.js";
import { BUTTON } from "../data/design.js";
import { THEME } from "../data/view.js";
import { createButton, setLine } from "./button.js";
import { line } from "./learn.js";

/**
 * 移動キーを押したあとに選ぶ位置。上・左で前、下・右で次、端では反対の端へ回る。移動キーでなければ null。
 * @param {string} code KeyboardEvent.code @param {number} at 今の位置（どれも選んでいなければ −1） @param {number} count
 * @returns {number | null}
 */
export function nextChoice(code, at, count) {
  const key = KEY_BINDINGS[code];
  if (key?.type !== "move" || key.dir.length > 1) return null;
  const back = key.dir === "n" || key.dir === "w";
  if (at < 0) return back ? count - 1 : 0;
  return (at + (back ? count - 1 : 1)) % count;
}

/**
 * 名前と説明を 1 つのボタンにして並べる。focus は画面に出したあとに呼ぶ。
 * @param {readonly Readonly<import("../data/dungeons.js").Dungeon>[]} dungeons
 * @param {(id: import("../data/dungeons.js").DungeonId) => void} onPick
 * @param {import("./selection-sound.js").Select} select
 * @returns {{ element: HTMLElement, focus: (id?: string) => void, key: (e: KeyboardEvent) => void }} focus の id はそのダンジョン（省くと先頭）。key は重ねた画面のどこで押しても効くように、外側の要素のキー入力から呼ぶ
 */
export function createDungeonPick(dungeons, onPick, select) {
  const element = document.createElement("div");
  Object.assign(element.style, { display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 240px), 1fr))", gap: "10px" });
  const buttons = dungeons.map((d, i) => {
    const b = createButton(`{${i + 1}. }${d.name}`, () => onPick(d.id), { layout: "card" });
    b.dataset.dungeon = d.id;
    const note = line(d.note, BUTTON.note);
    Object.assign(note.style, { marginTop: "6px", fontSize: "0.85em", fontWeight: "normal" });
    b.append(note);
    Object.assign(b.style, { padding: "12px 14px", minHeight: "88px", fontSize: "1.05em", fontWeight: "bold" });
    const mark = (/** @type {boolean} */ on) => { setLine(b, on ? THEME.accent : null); b.style.boxShadow = on ? `0 0 0 1px ${THEME.accent}` : "none"; };
    b.addEventListener("focus", () => mark(true));
    b.addEventListener("blur", () => mark(false));
    return b;
  });
  element.append(...buttons);
  return {
    element,
    focus: (id) => (buttons.find((b) => b.dataset.dungeon === id) ?? buttons[0])?.focus(),
    key(e) {
      if (e.ctrlKey || e.altKey || e.metaKey) return;
      const next = nextChoice(e.code, buttons.findIndex((b) => b === document.activeElement), buttons.length);
      if (next === null) return;
      e.preventDefault();
      e.stopPropagation();
      buttons[next].focus();
      select("cursor");
    },
  };
}
