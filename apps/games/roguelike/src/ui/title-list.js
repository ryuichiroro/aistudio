// 名乗る称号の一覧（GD 221 章）: 手に入れた称号と「称号なし」から選ぶ。まだのものは名前を出さず、残りの数だけ出す。描画のみ。
import { HERO_TITLE_TEXT as T } from "../data/hero-title.js";
import { THEME } from "../data/view.js";
import { createButton, setLine } from "./button.js";
import { nextChoice } from "./dungeon-pick.js";
import { line } from "./learn.js";
import { createTitleBadge, ownKeys } from "./title-badge.js";

/** @typedef {import("./achievements.js").Titles} Titles */

/**
 * 一覧に出す行（手に入れた順でなく定義の順。最後に「称号なし」）。DOM を使わない。
 * @param {Titles} titles @returns {{ id: string | null, title: string | null, worn: boolean }[]}
 */
export function titleRows({ owned, worn }) {
  return [...owned.map((t) => ({ id: t.id, title: t.title, worn: t.id === worn?.id })), { id: null, title: null, worn: worn === null }];
}

/**
 * 一覧を作る。上下キーで移り、Enter で名乗る。focus は画面に出したあとに呼ぶ（id の行。省くと名乗っている行）。
 * @param {Titles} titles @param {(id: string | null) => void} onWear @param {import("./selection-sound.js").Select} select
 * @returns {{ elements: HTMLElement[], focus: (id?: string) => void, key: (e: KeyboardEvent) => void }}
 */
export function createTitleList(titles, onWear, select) {
  const rows = titleRows(titles);
  const buttons = rows.map(({ id, title, worn }) => {
    const b = createButton("", () => onWear(id), { layout: "row", pressed: worn, sound: "none" }); // 音は名乗れたかどうかで main.js が決める
    b.dataset.heroTitle = id ?? "";
    Object.assign(b.style, { display: "flex", alignItems: "center", justifyContent: "space-between", gap: "12px", width: "100%", minHeight: "48px", marginTop: "8px" });
    if (worn) setLine(b, THEME.success);
    b.append(title === null ? line(T.none, THEME.text) : createTitleBadge(title), ...(worn ? [line(T.worn, THEME.success)] : []));
    ownKeys(b);
    return b;
  });
  const rest = line(T.rest(titles.missing), THEME.muted);
  rest.style.marginTop = "12px";
  return {
    elements: [line(T.note, THEME.muted), ...buttons, ...(titles.missing > 0 ? [rest] : [])],
    focus: (id) => (buttons.find((b) => b.dataset.heroTitle === id) ?? buttons[rows.findIndex((r) => r.worn)])?.focus({ preventScroll: true }),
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
