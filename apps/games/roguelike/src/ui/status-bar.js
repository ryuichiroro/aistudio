// 盤面の上の表示（GD 58 章）: 1 行目に主人公の名前・Lv・HP の数字とバー、2 行目に階・満腹度・EXP・ターン・プレイ時間（GD 65 章）。描画のみ。
import { createSpriteCanvas } from "@kit/pixel";
import { CLOCK_ICON } from "../data/sprites/index.js";
import { makePixelated } from "./sprite-cache.js";
import { STATUS_DETAIL, THEME, TEXT, HERO_BAR, HP_DANGER_RATIO, LAYOUT, SATIETY_DANGER } from "../data/view.js";
import { PANEL } from "../data/panel.js";
import { LEVEL } from "../data/rules.js";
import { playerPower } from "../core/effective.js";
import { expForNext } from "../core/progress.js";
import { heroName } from "../core/hero-name.js";

/** @typedef {import("../core/reduce.js").GameState} GameState */

/**
 * バーの長さ（%）と、危険な HP か。生きている間は 0 にしない。
 * @param {number} hp @param {number} maxHp
 * @returns {{ percent: number, danger: boolean }}
 */
export function hpBar(hp, maxHp) {
  const ratio = maxHp > 0 ? Math.max(0, Math.min(1, hp / maxHp)) : 0;
  return { percent: hp > 0 ? Math.max(1, Math.round(ratio * 100)) : 0, danger: ratio <= HP_DANGER_RATIO };
}

/**
 * 表示を作る。押すと onOpen（自分のステータス画面）。プレイ時間は 1 秒ごとに自分で書き直す。
 * @param {() => void} onOpen
 * @param {() => number | null} playTime 今の冒険のプレイ時間（秒。測れていなければ null で、何も出さない）
 * @returns {{ element: HTMLElement, update: (state: GameState) => void }}
 */
export function createStatusBar(onOpen, playTime) {
  const element = document.createElement("div");
  element.style.cursor = "pointer";
  element.addEventListener("click", (e) => { e.stopPropagation(); onOpen(); });
  const hero = document.createElement("div");
  Object.assign(hero.style, { display: "flex", alignItems: "center", gap: `${LAYOUT.gap * 1.5}px`, height: `${PANEL.heroLine}px`, whiteSpace: "nowrap" });
  const name = document.createElement("span");
  Object.assign(name.style, { color: THEME.accent, fontWeight: "bold", minWidth: "0", overflow: "hidden", textOverflow: "ellipsis" });
  const level = document.createElement("span");
  level.style.flex = "none";
  const hp = document.createElement("span");
  hp.style.flex = "none";
  const bar = document.createElement("div");
  bar.dataset.bar = "hp";
  Object.assign(bar.style, {
    flex: "1 1 0", minWidth: `${HERO_BAR.minWidth}px`, maxWidth: `${HERO_BAR.maxWidth}px`, height: `${HERO_BAR.height}px`, boxSizing: "border-box",
    background: THEME.panel, border: `1px solid ${THEME.border}`, borderRadius: `${THEME.radius}px`, overflow: "hidden",
  });
  const fill = document.createElement("div");
  Object.assign(fill.style, { height: "100%", transition: `width ${HERO_BAR.moveMs}ms ease-out` });
  bar.append(fill);
  hero.append(name, level, hp, bar);
  const detail = document.createElement("div");
  Object.assign(detail.style, { display: "flex", gap: "0.6em", height: `${PANEL.statusLine}px`, whiteSpace: "nowrap", overflow: "hidden" });
  const time = document.createElement("span");
  time.dataset.status = "time";
  time.title = TEXT.playTimeTip;
  Object.assign(time.style, { display: "inline-flex", alignItems: "center", gap: "4px", marginLeft: STATUS_DETAIL.timeGap, paddingLeft: STATUS_DETAIL.timeGap, borderLeft: `1px solid ${THEME.border}`, color: STATUS_DETAIL.timeColor });
  const clock = createSpriteCanvas(CLOCK_ICON, { ".": null, c: STATUS_DETAIL.timeColor }, STATUS_DETAIL.clockScale);
  makePixelated(clock);
  clock.style.flex = "none";
  const digits = document.createElement("span");
  time.append(clock, digits);
  const showTime = () => {
    const seconds = playTime();
    const text = seconds === null ? "" : TEXT.playTime(seconds);
    if (digits.textContent !== text) digits.textContent = text;
    time.style.visibility = text ? "visible" : "hidden";
  };
  setInterval(showTime, 1000);
  element.append(hero, detail);
  return {
    element,
    update(state) {
      const p = state.player;
      const maxHp = playerPower(state).hp;
      const { percent, danger } = hpBar(p.hp, maxHp);
      name.textContent = heroName(state);
      level.textContent = TEXT.allyCardLevel(p.level);
      hp.textContent = TEXT.allyCardHp(p.hp, maxHp);
      hp.style.color = danger ? THEME.danger : THEME.text;
      fill.style.width = `${percent}%`;
      fill.style.background = danger ? THEME.danger : THEME.success;
      const parts = TEXT.status({ floor: state.floor, satiety: p.satiety, exp: p.exp, nextExp: p.level < LEVEL.maxLevel ? expForNext(p.level) : null, turn: state.turn });
      detail.replaceChildren(...parts.map((t) => { const s = document.createElement("span"); s.textContent = t; return s; }), time);
      showTime();
      for (const size of STATUS_DETAIL.sizes) { // 狭い画面で時間が切れないように、入る大きさまで縮める
        detail.style.fontSize = size;
        if (detail.scrollWidth <= detail.clientWidth) break;
      }
      detail.style.color = p.satiety <= SATIETY_DANGER ? THEME.danger : THEME.text;
    },
  };
}
