// 実績を達成した瞬間のバナー（GD 197 章）: 盤面の上のほうに 1 件ずつ出す。描画のみ。バナーの外の操作は下に届く。順番と残り時間は achievement-queue.js。
import { ACHIEVEMENT_CHEER as C, ACHIEVEMENT_TEXT as T } from "../data/achievements.js";
import { belowBossBar } from "../data/board-view.js";
import { HERO_TITLE_TEXT } from "../data/hero-title.js";
import { THEME } from "../data/view.js";
import { NO_CHEER, addCheers, cheerPending, closeCheer, lastCheer, stepCheers } from "./achievement-queue.js";
import { cheerRow } from "./achievements.js";
import { createTitleBadge, createWearButton } from "./title-badge.js";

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
 * @param {() => void} options.onDone 全部出し終わった・閉じ終わった
 * @param {() => boolean} options.ended 冒険が終わったか（残りは「今回獲得した実績」に任せる）
 * @param {() => void} options.play 達成の効果音を鳴らす
 * @param {(id: string) => boolean} options.wear もらった称号を名乗る（GD 221 章）。名乗れたら true
 * @returns {{ show: (ids: readonly string[]) => void, drop: () => void, pending: () => boolean, close: () => void }} show は新しく達成した id を渡す。drop は残りを捨てる。pending は残りがあるか。close は出している 1 件を閉じる
 */
export function createAchievementCheer(root, board, { busy, first, held, onDone, ended, play, wear }) {
  const element = document.createElement("div");
  element.dataset.cheer = "achievement";
  element.setAttribute("role", "status");
  Object.assign(element.style, { position: "absolute", left: "0", right: "0", top: belowBossBar(C.top), display: "flex", justifyContent: "center", pointerEvents: "none" });
  board.append(element);
  /** @type {import("./achievement-queue.js").CheerState} */
  let cheers = NO_CHEER;
  /** @type {ReturnType<typeof setInterval> | undefined} */
  let timer;
  let at = 0;

  const windowOpen = () => [...root.querySelectorAll(WINDOWS)].some((w) => w.getClientRects().length > 0);
  /** 出すものを変える（同じ 1 件ならそのまま） @param {import("./achievement-queue.js").CheerState} next */
  const set = (next) => {
    const id = next.active?.id;
    const changed = id !== cheers.active?.id;
    cheers = next;
    if (changed) {
      const row = id === undefined ? null : cheerRow(id);
      element.replaceChildren(...(row ? [cheerCard(row, close, () => wearNow(row))] : []));
      if (row) play();
    }
    if (!cheers.active && cheers.queue.length === 0) { clearInterval(timer); timer = undefined; }
  };
  /** set のあと、これで全部終わったなら知らせる @param {import("./achievement-queue.js").CheerState} next */
  const advance = (next) => {
    const before = cheerPending(cheers);
    set(next);
    if (before && !cheerPending(cheers)) onDone();
  };
  /** 名乗ったら、そのことを短く出してから閉じる @param {import("./achievements.js").RunAchievementRow} row */
  const wearNow = ({ title }) => {
    if (!title || !cheers.active || !wear(title.id)) return;
    cheers = lastCheer(cheers, C.wornMs);
    element.replaceChildren(cheerFrame([line(HERO_TITLE_TEXT.done(title.title), THEME.text, C.namePx)], close));
  };
  const close = () => { if (cheers.active) advance(closeCheer(cheers)); };
  const tick = () => {
    const now = performance.now();
    const blocked = first() ? held() : busy() || windowOpen();
    element.style.visibility = blocked ? "hidden" : "visible";
    const passed = now - at;
    at = now;
    advance(stepCheers(cheers, { blocked, ended: ended() }, passed, C.showMs));
  };
  return {
    show(ids) {
      cheers = addCheers(cheers, ids);
      if (timer !== undefined || cheers.queue.length === 0) return;
      at = performance.now();
      timer = setInterval(tick, C.pollMs);
    },
    drop: () => set(NO_CHEER),
    pending: () => cheerPending(cheers),
    close,
  };
}

/** バナーの枠。どこを押しても閉じる @param {HTMLElement[]} parts @param {() => void} close @returns {HTMLElement} */
function cheerFrame(parts, close) {
  const card = document.createElement("div");
  card.dataset.choiceSound = "none";
  Object.assign(card.style, {
    display: "flex", alignItems: "center", gap: "10px", boxSizing: "border-box", maxWidth: `min(96%, ${C.width}px)`, padding: "5px 12px", pointerEvents: "auto", cursor: "pointer",
    border: `2px solid ${THEME.accent}`, borderRadius: `${THEME.radius}px`, background: THEME.panel, color: THEME.text, lineHeight: "1.3", overflowWrap: "anywhere",
  });
  card.append(...parts);
  card.addEventListener("click", (e) => { e.stopPropagation(); close(); }); // 下のマスは押さない
  return card;
}

/** @param {import("./achievements.js").RunAchievementRow} row @param {() => void} close @param {() => void} onWear 称号を名乗る @returns {HTMLElement} */
function cheerCard({ name, reward, title }, close, onWear) {
  const body = document.createElement("div");
  body.style.minWidth = "0"; // 狭い画面では文を折り返し、名乗るボタンは縮めない
  const got = line(T.reward(T.kinds.title, ""), THEME.success, C.labelPx);
  if (title) got.append(createTitleBadge(title.title));
  body.append(line(T.cheer, THEME.accent, C.labelPx), line(name, THEME.text, C.namePx), ...(reward ? [line(reward, THEME.success, C.labelPx)] : []), ...(title ? [got] : []));
  const card = cheerFrame([line(T.cheerIcon, THEME.accent, C.iconPx), body, ...(title ? [createWearButton(title.title, onWear)] : [])], close);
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
