// 実績を達成した瞬間のバナー（GD 197 章）: 盤面の上のほうに 1 件ずつ出す。描画のみ。閉じるまで消えず、バナーの外の操作は下に届く。順番と閉じる流れは achievement-queue.js。
import { ACHIEVEMENT_CHEER as C, ACHIEVEMENT_TEXT as T } from "../data/achievements.js";
import { belowBossBar } from "../data/board-view.js";
import { HERO_TITLE_TEXT } from "../data/hero-title.js";
import { SWIPE_THRESHOLD } from "../data/keys.js";
import { THEME } from "../data/view.js";
import { createCheerControl } from "./achievement-queue.js";
import { cheerRow } from "./achievements.js";
import { overlayButton } from "./ally-compare.js";
import { createTitleBadge, createWearButton, ownKeys } from "./title-badge.js";
import { tierBadge } from "./tier-badge.js";

/** 開いている間はバナーを出さない窓（data-dialog の窓・盤面のメニュー・全体マップ） */
const WINDOWS = "[data-dialog], [data-menu], [data-map=full]";

/**
 * バナーの係を作る。
 * @param {HTMLElement} root 窓を探す範囲
 * @param {HTMLElement} board 盤面の枠。窓より奥に出るよう、この中に置く
 * @param {object} options
 * @param {() => boolean} options.busy 演出・敵の予告・大ボスとの戦いの途中か（終わるまで待つ）
 * @param {() => boolean} options.first 次の選択がこのバナーを待っているか（true の間は busy と窓では待たず、held だけで待つ）
 * @param {() => boolean} options.held first のときに待つもの
 * @param {() => void} options.onDone 全部閉じ終わった
 * @param {() => boolean} options.ended 冒険が終わったか（残りは「今回獲得した実績」に任せる）
 * @param {() => void} options.play 達成の効果音を鳴らす
 * @param {(id: string) => boolean} options.wear もらった称号を名乗る（GD 221 章）。名乗れたら true
 * @returns {{ show: (ids: readonly string[]) => void, drop: () => void, pending: () => boolean, close: () => boolean }} show は新しく達成した id を渡す。drop は残りを捨てる。pending は残りがあるか。close は見えている 1 件を閉じる（閉じたら true）
 */
export function createAchievementCheer(root, board, { busy, first, held, onDone, ended, play, wear }) {
  const element = document.createElement("div");
  element.dataset.cheer = "achievement";
  element.setAttribute("role", "status");
  Object.assign(element.style, { position: "absolute", left: "0", right: "0", top: belowBossBar(C.top), display: "flex", justifyContent: "center", pointerEvents: "none" });
  board.insertBefore(element, board.querySelector("[data-bar=allyGrowth]")); // 出たままになるので、しばらくで消える仲間のレベルアップの札を隠さない
  /** このあとに待っている数 */
  const rest = document.createElement("span");
  Object.assign(rest.style, { marginLeft: "8px", color: THEME.muted, fontWeight: "normal" });
  /** @type {ReturnType<typeof setInterval> | undefined} */
  let timer;
  let at = 0;

  const windowOpen = () => [...root.querySelectorAll(WINDOWS)].some((w) => w.getClientRects().length > 0);
  const blocked = () => (first() ? held() : busy() || windowOpen());
  const control = createCheerControl({
    blocked, ended, wear, onDone, wornMs: C.wornMs,
    show(id) {
      const row = id === null ? null : cheerRow(id);
      element.replaceChildren(...(row ? [cheerCard(row, rest, close, () => wearNow(row))] : []));
      if (row) play();
    },
    rest: (count) => { rest.textContent = count > 0 ? T.cheerRest(count) : ""; },
  });
  const close = () => control.close();
  /** 名乗ったら、そのことを短く出してから閉じる @param {import("./achievements.js").RunAchievementRow} row */
  const wearNow = ({ title }) => {
    if (title && control.wear()) element.replaceChildren(cheerFrame([line(HERO_TITLE_TEXT.done(title.title), THEME.text, C.namePx)], close));
  };
  const tick = () => {
    const now = performance.now();
    element.style.visibility = blocked() ? "hidden" : "visible";
    control.step(now - at);
    at = now;
    if (!control.pending()) { clearInterval(timer); timer = undefined; }
  };
  return {
    show(ids) {
      control.add(ids);
      if (timer !== undefined || !control.pending()) return;
      at = performance.now();
      timer = setInterval(tick, C.pollMs);
    },
    drop: control.drop,
    pending: control.pending,
    close,
  };
}

/** バナーの枠。どこを押しても閉じる（なぞったときは閉じない） @param {HTMLElement[]} parts @param {() => void} close @returns {HTMLElement} */
function cheerFrame(parts, close) {
  const card = document.createElement("div");
  card.dataset.choiceSound = "none";
  Object.assign(card.style, {
    display: "flex", alignItems: "center", gap: `${C.gap}px`, boxSizing: "border-box", maxWidth: `min(96%, ${C.width}px)`, padding: C.padding, pointerEvents: "auto", cursor: "pointer",
    border: `2px solid ${THEME.accent}`, borderRadius: `${THEME.radius}px`, background: THEME.panel, color: THEME.text, lineHeight: "1.3", overflowWrap: "anywhere",
  });
  card.append(...parts);
  let from = { x: 0, y: 0 };
  card.addEventListener("pointerdown", (e) => { from = { x: e.clientX, y: e.clientY }; });
  card.addEventListener("click", (e) => { // 下のマスは押さない
    e.stopPropagation();
    if (Math.hypot(e.clientX - from.x, e.clientY - from.y) < SWIPE_THRESHOLD) close();
  });
  return card;
}

/** 右上の「×」 @param {() => void} close @returns {HTMLButtonElement} */
function closeButton(close) {
  const button = overlayButton(T.cheerCloseMark, () => {});
  button.addEventListener("click", (e) => { e.stopPropagation(); close(); });
  button.dataset.cheerClose = "";
  button.dataset.choiceSound = "none";
  button.setAttribute("aria-label", T.cheerClose);
  Object.assign(button.style, { flex: "none", alignSelf: "flex-start", width: `${C.closePx}px`, minHeight: `${C.closePx}px`, padding: "0", fontSize: `${C.iconPx}px`, lineHeight: "1" });
  ownKeys(button);
  return button;
}

/** @param {import("./achievements.js").RunAchievementRow} row @param {HTMLElement} rest 残りの数 @param {() => void} close @param {() => void} onWear 称号を名乗る @returns {HTMLElement} */
function cheerCard({ name, tier, reward, title }, rest, close, onWear) {
  const body = document.createElement("div");
  Object.assign(body.style, { minWidth: "0", flex: "1 1 auto" }); // 狭い画面では文を折り返し、ボタンは縮めない
  const got = line(T.reward(T.kinds.title, ""), THEME.success, C.labelPx);
  if (title) got.append(createTitleBadge(title.title));
  const head = line(T.cheer, THEME.accent, C.labelPx);
  head.append(rest);
  const heading = line(name, THEME.text, C.namePx);
  heading.append(...tierBadge(tier));
  body.append(head, heading, ...(reward ? [line(reward, THEME.success, C.labelPx)] : []), ...(title ? [got] : []));
  const card = cheerFrame([line(T.cheerIcon, THEME.accent, C.iconPx), body, ...(title ? [createWearButton(title.title, onWear)] : []), closeButton(close)], close);
  if (!matchMedia("(prefers-reduced-motion: reduce)").matches) {
    card.animate([{ opacity: 0, transform: `translateY(-${C.slidePx}px)` }, { opacity: 1, transform: "none" }], { duration: C.slideMs, easing: "ease-out" });
  }
  return card;
}

/** @param {string} content @param {string} color @param {number} px @returns {HTMLElement} */
function line(content, color, px) {
  const el = document.createElement("div");
  el.textContent = content;
  Object.assign(el.style, { color, fontSize: `${px}px`, fontWeight: "bold" });
  return el;
}
