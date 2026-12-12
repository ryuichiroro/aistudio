// タイトル画面の調整ログ（GD 89 章）: 日付ごとに、時刻と変更の内容を新しい順に並べる。枠の中でスクロールする。描画のみ。
import { CHANGELOG, CHANGELOG_TEXT, CHANGELOG_VIEW } from "../data/changelog.js";
import { THEME } from "../data/view.js";

/**
 * 日付ごとにまとめた調整ログ（新しい順のまま）。DOM を使わない。
 * @param {typeof CHANGELOG} [entries]
 * @returns {{ day: string, rows: { time: string, text: string }[] }[]}
 */
export function changelogDays(entries = CHANGELOG) {
  /** @type {{ day: string, rows: { time: string, text: string }[] }[]} */
  const days = [];
  for (const e of entries) {
    const day = CHANGELOG_TEXT.day(e.at);
    if (days.at(-1)?.day !== day) days.push({ day, rows: [] });
    days[days.length - 1].rows.push({ time: CHANGELOG_TEXT.time(e.at), text: e.text });
  }
  return days;
}

/** 調整ログの枠を作る（中身は変わらない）。ここを押しても冒険は始まらない @returns {HTMLElement} */
export function createChangelog() {
  const element = document.createElement("div");
  element.dataset.changelog = "";
  Object.assign(element.style, {
    flex: "0 1 auto", boxSizing: "border-box", width: CHANGELOG_VIEW.width, minHeight: CHANGELOG_VIEW.minHeight, maxHeight: CHANGELOG_VIEW.maxHeight, overflowY: "auto",
    marginTop: "0.6em", padding: "6px 10px", textAlign: "left", fontSize: "0.85em", cursor: "default", touchAction: "pan-y", overscrollBehavior: "contain",
    background: THEME.panel, border: `1px solid ${THEME.border}`, borderRadius: `${THEME.radius}px`,
  });
  element.append(line(CHANGELOG_TEXT.title, THEME.accent));
  for (const { day, rows } of changelogDays()) {
    element.append(line(day, THEME.muted), ...rows.map((r) => {
      const row = document.createElement("div");
      Object.assign(row.style, { display: "flex", gap: "0.7em" });
      const time = line(r.time, THEME.muted);
      Object.assign(time.style, { flex: "none", whiteSpace: "nowrap" }); // 長い文でも時刻を縮めない
      row.append(time, line(r.text, THEME.text));
      return row;
    }));
  }
  for (const type of ["click", "pointerdown"]) element.addEventListener(type, (e) => e.stopPropagation());
  return element;
}

/** @param {string} text @param {string} color @returns {HTMLElement} */
function line(text, color) {
  const el = document.createElement("div");
  el.textContent = text;
  el.style.color = color;
  return el;
}
