// モンスターのコマンドメニュー（GD 3・17 章）: 攻撃（離れていれば近づく）・調べる。描画と入力の受け取りのみ。判定は core/command.js。
import { THEME, TEXT, MENU_WIDTH } from "../data/view.js";
import { attackDir, examine } from "../core/command.js";
import { monsterName } from "../core/monster.js";

/** @typedef {import("../core/reduce.js").GameState} GameState */
/** @typedef {import("../core/monster.js").Monster} Monster */

/**
 * 盤面の上に重ねる小さなメニューを作る。中のクリックは外へ伝えない（外のクリックで閉じる処理と分ける）。
 * @param {{ onAttack: (id: number) => void, onApproach: (id: number) => void }} handlers 攻撃を選んだ / 離れた相手に近づくを選んだ
 * @returns {{ element: HTMLElement, open: (state: GameState, m: Monster, left: number, top: number) => void, close: () => void, isOpen: () => boolean }}
 */
export function createMonsterMenu(handlers) {
  const element = document.createElement("div");
  Object.assign(element.style, {
    position: "absolute", display: "none", flexDirection: "column", gap: "4px", padding: "6px 8px",
    background: THEME.panel, border: `1px solid ${THEME.border}`, borderRadius: `${THEME.radius}px`, width: `${MENU_WIDTH}px`, boxSizing: "border-box", zIndex: "1",
  });
  element.dataset.menu = "monster";
  const title = document.createElement("div");
  const attack = button(TEXT.menuAttack);
  const look = button(TEXT.menuExamine);
  const info = document.createElement("div");
  info.style.whiteSpace = "pre";
  info.style.color = THEME.accent;
  element.append(title, attack, look, info);
  element.addEventListener("click", (e) => e.stopPropagation());

  /** @type {Monster | null} */
  let target = null;
  let far = false;
  attack.addEventListener("click", () => { if (target) (far ? handlers.onApproach : handlers.onAttack)(target.id); });
  look.addEventListener("click", () => { if (target) info.textContent = TEXT.examine(examine(target)).join("\n"); });

  return {
    element,
    open(state, m, left, top) {
      target = m;
      title.textContent = monsterName(m);
      far = attackDir(state, m.id) === null;
      attack.title = far ? TEXT.menuAttackFar : "";
      attack.textContent = far ? TEXT.menuApproach : TEXT.menuAttack;
      info.textContent = "";
      element.style.left = `${left}px`;
      element.style.top = `${top}px`;
      element.style.display = "flex";
    },
    close() {
      target = null;
      element.style.display = "none";
    },
    isOpen: () => target !== null,
  };
}

/**
 * @param {string} label
 * @returns {HTMLButtonElement}
 */
function button(label) {
  const b = document.createElement("button");
  b.type = "button";
  b.textContent = label;
  Object.assign(b.style, { font: "inherit", textAlign: "left", color: THEME.text, background: "transparent", border: `1px solid ${THEME.border}`, padding: "2px 6px", cursor: "pointer" });
  return b;
}
