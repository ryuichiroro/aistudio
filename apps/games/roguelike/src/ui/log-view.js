// ログの表示（GD 37.3・228 章）: 直前の行動で増えた行をふつうの色、前の行を薄い色にし、続いた同じ文は 1 行にまとめる。state.log は変えない。描画のみ。
import { logCount } from "../core/log.js";
import { Z } from "../data/design.js";
import { LOG_ALERTS, LOG_TEXT } from "../data/log-view.js";
import { PANEL } from "../data/panel.js";
import { adventureLogText } from "../data/strings.ja.js";
import { THEME } from "../data/view.js";
import { currentUiScale } from "./ui-scale.js";

/** @typedef {import("../core/reduce.js").GameState} GameState */
/** 画面の 1 行。count は続いた数、fresh は直前の行動で増えた行を含むか、rank は残す知らせの強さ（0 はふつうの行） @typedef {{ text: string, count: number, fresh: boolean, rank: number }} LogRow */

/**
 * 直前の行動で増えた行の数。古い行が捨てられていても、足した数（logCount）で数えるのでずれない。
 * ターンもログも進んでいなければ（作戦の表示や描き直し）、前のまま。続きから始めたときや、やり直しで戻ったときは、最後の 1 行だけ。
 * @param {GameState | null} last 前に見せた state
 * @param {GameState} next
 * @param {number} shown 今、新しいとして見せている数
 * @returns {number}
 */
export function freshCount(last, next, shown) {
  const { length } = next.log;
  if (!last || last.seed !== next.seed || next.turn < last.turn || logCount(next) < logCount(last)) return next.turn === 0 ? length : Math.min(1, length);
  const added = logCount(next) - logCount(last);
  return added === 0 && next.turn === last.turn ? shown : Math.min(added, length);
}

/**
 * 画面の行にする（古い順）。続いた同じ文は 1 行にまとめ、最後のものが新しければ新しい行として扱う。
 * @param {readonly string[]} log
 * @param {number} fresh 終わりから数えて、新しい行の数
 * @returns {LogRow[]}
 */
export function logRows(log, fresh) {
  /** @type {LogRow[]} */
  const rows = [];
  log.forEach((line, i) => {
    const text = adventureLogText(line);
    const isNew = i >= log.length - fresh;
    const last = rows.at(-1);
    if (last?.text === text) { last.count += 1; last.fresh = isNew; return; }
    rows.push({ text, count: 1, fresh: isNew, rank: LOG_ALERTS.find((a) => a.match.test(text))?.rank ?? 0 });
  });
  return rows;
}

/**
 * 最新のログに出す行と、入りきらなかった新しい行の数。入りきらないときは、倒れた・危ない・倒したの知らせを先に、残りは新しい順に選び、起きた順に並べる。
 * @param {readonly LogRow[]} rows
 * @param {number} max 出せる行の数
 * @returns {{ rows: LogRow[], more: number }}
 */
export function latestRows(rows, max) {
  const fresh = rows.filter((r) => r.fresh);
  if (fresh.length <= max) return { rows: rows.slice(-max), more: 0 };
  const picked = new Set(fresh.map((r, i) => ({ r, i })).sort((a, b) => b.r.rank - a.r.rank || b.i - a.i).slice(0, max).map(({ r }) => r));
  return { rows: fresh.filter((r) => picked.has(r)), more: fresh.length - max };
}

/**
 * ログの欄と、盤面に重ねる最新のログを描く。
 * @param {HTMLElement} log 全部のログの欄（中でスクロールする）
 * @param {HTMLElement} latest 最新のログ
 * @returns {{ update: (state: GameState) => void, toEnd: () => void }} toEnd はいちばん下へ送る（大きさやタブが変わったとき）
 */
export function createLogView(log, latest) {
  /** @type {GameState | null} */
  let last = null;
  let fresh = 0;
  let shown = "";
  /** @type {{ row: LogRow, el: HTMLElement }[]} */
  let lines = [];
  // 欄に入りきらなかった新しい行の知らせ。欄の大きさも行の位置も変えずに、上の 1 行へ重ねる
  const above = document.createElement("div");
  Object.assign(above.style, { position: "sticky", top: "0", height: "0", zIndex: Z.inner });
  const hint = document.createElement("div");
  hint.dataset.log = "above";
  Object.assign(hint.style, { display: "none", justifyContent: "flex-end", background: THEME.background });
  above.append(hint);

  const toEnd = () => {
    hint.style.display = "none";
    log.scrollTop = log.scrollHeight;
    if (log.clientHeight === 0) return;
    const { top } = log.getBoundingClientRect();
    const first = lines.findIndex(({ row }) => row.fresh);
    if (first < 0 || lines[first].el.getBoundingClientRect().top >= top - 1) return;
    Object.assign(hint.style, { display: "flex", minHeight: "0" });
    const { bottom } = hint.getBoundingClientRect();
    const covered = lines.slice(0, -1).filter(({ row, el }) => row.fresh && el.getBoundingClientRect().top < bottom - 1); // 知らせに隠れる行も「ほか」に数える
    if (covered.length === 0) { hint.style.display = "none"; return; }
    hint.style.minHeight = `${Math.max(0, covered[covered.length - 1].el.getBoundingClientRect().bottom - top) / currentUiScale()}px`; // 折り返した行の続きだけが残らないように、まとめて隠す
    const hidden = covered.map(({ row }) => row);
    const { rows, more } = latestRows(hidden, 1);
    const alert = rows[0].rank > 0 ? rows[0] : null;
    hint.replaceChildren(...(alert ? cut(alert) : []), ...(alert ? (more > 0 ? [side(LOG_TEXT.more(more))] : []) : [side(LOG_TEXT.more(hidden.length))]));
  };
  log.addEventListener("scroll", () => { if (log.scrollTop + log.clientHeight < log.scrollHeight - 2) hint.style.display = "none"; });

  return {
    toEnd,
    update(state) {
      if (state === last) return;
      fresh = freshCount(last, state, fresh);
      last = state;
      const key = JSON.stringify([fresh, state.log]);
      if (key === shown) return;
      shown = key;
      const rows = logRows(state.log, fresh);
      lines = rows.map((row) => {
        const el = document.createElement("div");
        el.dataset.fresh = String(row.fresh);
        el.style.color = row.fresh ? THEME.text : THEME.muted;
        el.textContent = row.count > 1 ? `${row.text} ${LOG_TEXT.times(row.count)}` : row.text;
        return { row, el };
      });
      log.replaceChildren(above, ...lines.map(({ el }) => el));
      toEnd();
      const view = latestRows(rows, PANEL.overlayLines);
      latest.replaceChildren(...view.rows.map((row, i) => {
        const el = document.createElement("div");
        el.dataset.fresh = String(row.fresh);
        Object.assign(el.style, { display: "flex", color: row.fresh ? THEME.text : THEME.muted });
        el.append(...cut(row), ...(view.more > 0 && i === view.rows.length - 1 ? [side(LOG_TEXT.more(view.more))] : []));
        return el;
      }));
    },
  };
}

/** 1 行に収める文（長ければ省く）と、省かずに残す「×3」 @param {LogRow} row @returns {HTMLElement[]} */
function cut(row) {
  const text = document.createElement("span");
  text.textContent = row.text;
  Object.assign(text.style, { flex: "0 1 auto", minWidth: "0", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" });
  if (row.count === 1) return [text];
  const times = document.createElement("span");
  times.textContent = LOG_TEXT.times(row.count);
  Object.assign(times.style, { flex: "none", marginLeft: "0.5em" });
  return [text, times];
}

/** 行の右端に出す数 @param {string} content @returns {HTMLElement} */
function side(content) {
  const el = document.createElement("span");
  el.textContent = content;
  Object.assign(el.style, { flex: "none", marginLeft: "auto", paddingLeft: "0.5em", color: THEME.accent, whiteSpace: "nowrap" });
  return el;
}
