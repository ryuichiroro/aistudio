// 装備する相手の選択肢に出す比較（GD 62 章）: 今の装備と、付け替えたときの能力の変わり方。描画のみ。
import { DIFF_MARKS } from "../data/monster-card.js";
import { PLAY_TEXT } from "../data/play-text.js";
import { STAT_NAMES } from "../data/messages.js";
import { BUTTON } from "../data/design.js";
import { TEXT } from "../data/view.js";
import { itemById } from "../data/items.js";
import { compareGear } from "../core/gear-compare.js";

/**
 * 比較の行を作る。上がる能力は緑の ▲、下がる能力は赤の ▼。
 * @param {import("../core/reduce.js").GameState} state
 * @param {string} kind 着ける装備品
 * @param {import("../core/equipment.js").Wearer} who
 * @returns {HTMLElement}
 */
export function createGearCompare(state, kind, who) {
  const el = document.createElement("div");
  Object.assign(el.style, { fontSize: "0.9em", fontWeight: "normal", marginTop: "2px" });
  const c = compareGear(state, kind, who);
  if (!c) return el;
  const worn = c.worn ? itemById(c.worn) : null;
  el.append(line(PLAY_TEXT.askWorn(worn ? `${worn.name}（${worn.description}）` : TEXT.equipNone), BUTTON.note));
  const stats = document.createElement("div");
  Object.assign(stats.style, { display: "flex", flexWrap: "wrap", columnGap: "12px" });
  stats.append(...c.changes.map((d) => {
    const mark = d.after > d.before ? DIFF_MARKS.up : DIFF_MARKS.down;
    return line(`${PLAY_TEXT.compareStat(STAT_NAMES[d.key], d.before, d.after)} ${mark.text}`, mark === DIFF_MARKS.down ? BUTTON.warn : mark.color);
  }));
  if (c.changes.length === 0) stats.append(line(PLAY_TEXT.askSame, BUTTON.note));
  el.append(stats);
  return el;
}

/** @param {string} text @param {string} color @returns {HTMLElement} */
function line(text, color) {
  const el = document.createElement("div");
  el.textContent = text;
  el.style.color = color;
  return el;
}
