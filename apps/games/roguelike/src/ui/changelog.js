// タイトル画面の調整ログ（GD 89 章）: 日付ごとに、時刻と変更の内容を新しい順に並べる。描画のみ。
import { CHANGELOG, CHANGELOG_TEXT, CHANGELOG_VIEW } from "../data/changelog.js";
import { THEME } from "../data/view.js";
import { setPhrases } from "./phrase.js";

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

/** 調整ログの枠を作る。最新の数件だけを出し、「もっと見る」で全部を枠の中でスクロールする。ここを押しても冒険は始まらない @returns {HTMLElement} */
export function createChangelog() {
  const element = document.createElement("div");
  element.dataset.changelog = "";
  Object.assign(element.style, {
    display: "flex", flexDirection: "column", flex: "0 1 auto", boxSizing: "border-box", width: CHANGELOG_VIEW.width, minHeight: CHANGELOG_VIEW.minHeight,
    marginTop: "0.6em", padding: "6px 10px", textAlign: "left", fontSize: "0.85em", cursor: "default",
    background: THEME.panel, border: `1px solid ${THEME.border}`, borderRadius: `${THEME.radius}px`,
  });
  const list = document.createElement("div");
  Object.assign(list.style, { flex: "0 1 auto", minHeight: "0", overflowY: "auto", touchAction: "pan-y" }); // 端まで送ったら、続けてタイトル画面を送る（overscroll-behavior で止めると、送る中身がない 3 件の表示でも、ここではタイトルが動かない）
  const more = document.createElement("button");
  more.type = "button";
  more.className = "tap";
  more.dataset.choiceSound = "cursor";
  Object.assign(more.style, { flex: "none", alignSelf: "center", font: "inherit", color: THEME.accent, background: "transparent", border: "none", padding: "0 16px", cursor: "pointer", textDecoration: "underline" });
  let open = false;
  const update = () => {
    list.replaceChildren(...changelogDays(open ? CHANGELOG : CHANGELOG.slice(0, CHANGELOG_VIEW.latest)).flatMap(({ day, rows }) => [line(day, THEME.muted), ...rows.map(entry)]));
    list.scrollTop = 0;
    element.style.maxHeight = open ? CHANGELOG_VIEW.openHeight : "none";
    more.textContent = open ? CHANGELOG_TEXT.less : CHANGELOG_TEXT.more;
    more.setAttribute("aria-expanded", String(open));
  };
  more.addEventListener("click", () => { open = !open; update(); });
  more.hidden = CHANGELOG.length <= CHANGELOG_VIEW.latest;
  update();
  element.append(line(CHANGELOG_TEXT.title, THEME.accent), list, more);
  for (const type of ["click", "pointerdown"]) element.addEventListener(type, (e) => e.stopPropagation());
  return element;
}

/** @param {{ time: string, text: string }} r @returns {HTMLElement} */
function entry(r) {
  const row = document.createElement("div");
  Object.assign(row.style, { display: "flex", gap: "0.7em" });
  const time = line(r.time, THEME.muted);
  Object.assign(time.style, { flex: "none", whiteSpace: "nowrap" }); // 長い文でも時刻を縮めない
  const text = setPhrases(line("", THEME.text), r.text);
  text.style.minWidth = "0";
  row.append(time, text);
  return row;
}

/** @param {string} text @param {string} color @returns {HTMLElement} */
function line(text, color) {
  const el = document.createElement("div");
  el.textContent = text;
  el.style.color = color;
  return el;
}
