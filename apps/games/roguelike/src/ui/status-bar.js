// 盤面の上の表示（GD 58 章）: 1 行目に主人公の名前・Lv・HP の数字とバー、2 行目に階・満腹度と EXP のメーター・ターン・プレイ時間（GD 65 章）。描画のみ。
import { ALLOT_TEXT } from "../data/allot.js";
import { pointsLeft } from "../core/allot.js";
import { createSpriteCanvas } from "@kit/pixel";
import { CLOCK_ICON } from "../data/sprites/index.js";
import { makePixelated } from "./sprite-cache.js";
import { POINTS_GLOW } from "../data/board-view.js";
import { STATUS_DETAIL, THEME, TEXT, HERO_BAR, HP_DANGER_RATIO, LAYOUT, SATIETY_DANGER } from "../data/view.js";
import { PANEL } from "../data/panel.js";
import { LEVEL, SATIETY } from "../data/rules.js";
import { playerPower } from "../core/effective.js";
import { expForNext } from "../core/progress.js";
import { heroName } from "../core/hero-name.js";
import { setNumText } from "./num-text.js";
import { createGlow } from "./glow.js";
import { createTitleBadge, flashTitleBadge } from "./title-badge.js";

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
 * EXP のメーターの長さ（%）: 今の Lv になってから次の Lv までの、どこまで来たか。最大 Lv なら 100。
 * @param {number} level @param {number} exp 累計の経験値
 * @returns {number}
 */
export function expPercent(level, exp) {
  if (level >= LEVEL.maxLevel) return 100;
  const from = level > 1 ? expForNext(level - 1) : 0;
  return Math.max(0, Math.min(100, Math.floor(((exp - from) / (expForNext(level) - from)) * 100)));
}

/**
 * 枠と中身だけのバー。
 * @param {string} id data-bar の名前
 * @param {{ height: number, minWidth: number, maxWidth: number }} size
 * @returns {{ bar: HTMLElement, fill: HTMLElement }}
 */
function createBar(id, size) {
  const bar = document.createElement("div");
  bar.dataset.bar = id;
  Object.assign(bar.style, {
    flex: "1 1 0", minWidth: `${size.minWidth}px`, maxWidth: `${size.maxWidth}px`, height: `${size.height}px`, boxSizing: "border-box",
    background: THEME.panel, border: `1px solid ${THEME.border}`, borderRadius: `${THEME.radius}px`, overflow: "hidden",
  });
  const fill = document.createElement("div");
  Object.assign(fill.style, { height: "100%", transition: `width ${HERO_BAR.moveMs}ms ease-out` });
  bar.append(fill);
  return { bar, fill };
}

/** @param {string} [content] @returns {HTMLElement} 縮まない文字 */
function label(content = "") {
  const el = document.createElement("span");
  el.textContent = content;
  el.style.flex = "none";
  return el;
}

/**
 * 表示を作る。押すと onOpen（自分のステータス画面）。プレイ時間は 1 秒ごとに自分で書き直す。
 * @param {() => void} onOpen
 * @param {() => number | null} playTime 今の冒険のプレイ時間（秒。測れていなければ null で、何も出さない）
 * @returns {{ element: HTMLElement, update: (state: GameState) => void, flashTitle: () => void }} flashTitle は称号の札を 1 回光らせる
 */
export function createStatusBar(onOpen, playTime) {
  const element = document.createElement("div");
  element.style.cursor = "pointer";
  element.setAttribute("role", "button");
  element.tabIndex = 0;
  element.className = "tap-up";
  element.addEventListener("click", (e) => { e.stopPropagation(); onOpen(); });
  const hero = document.createElement("div");
  Object.assign(hero.style, { display: "flex", alignItems: "center", gap: `${LAYOUT.gap * 1.5}px`, height: `${PANEL.heroLine}px`, whiteSpace: "nowrap" });
  const name = document.createElement("span");
  Object.assign(name.style, { color: THEME.strong, fontWeight: "bold", minWidth: "0", overflow: "hidden", textOverflow: "ellipsis" });
  const title = createTitleBadge(); // 名乗っている称号（GD 221 章）。狭いときは名前と同じ割合で縮む
  title.dataset.status = "title";
  title.style.flex = "0 1 auto";
  const level = document.createElement("span");
  level.style.flex = "none";
  const points = document.createElement("span"); // まだ振っていない能力ポイント（GD 172 章）
  points.dataset.status = "points";
  points.title = ALLOT_TEXT.badgeTip;
  Object.assign(points.style, { color: THEME.accent, fontWeight: "bold", flex: "none" });
  const glowPoints = createGlow(points, POINTS_GLOW.badge); // 残っている間は光る（GD 241 章）
  const hp = document.createElement("span");
  hp.style.flex = "none";
  const { bar, fill } = createBar("hp", HERO_BAR);
  hero.append(name, title, level, points, hp, bar);
  const detail = document.createElement("div");
  Object.assign(detail.style, { display: "flex", alignItems: "center", gap: "0.5em", height: `${PANEL.statusLine}px`, whiteSpace: "nowrap", overflow: "hidden" });
  const time = document.createElement("span");
  time.dataset.status = "time";
  time.title = TEXT.playTimeTip;
  Object.assign(time.style, { display: "inline-flex", flex: "none", alignItems: "center", gap: "4px", marginLeft: STATUS_DETAIL.timeGap, paddingLeft: STATUS_DETAIL.timeGap, borderLeft: `1px solid ${THEME.border}`, color: STATUS_DETAIL.timeColor });
  const clock = createSpriteCanvas(CLOCK_ICON, { ".": null, c: STATUS_DETAIL.timeColor }, STATUS_DETAIL.clockScale);
  makePixelated(clock);
  clock.style.flex = "none";
  const digits = document.createElement("span");
  digits.style.fontWeight = "bold";
  time.append(clock, digits);
  const showTime = () => {
    const seconds = playTime();
    const text = seconds === null ? "" : TEXT.playTime(seconds);
    if (digits.textContent !== text) digits.textContent = text;
    time.style.visibility = text ? "visible" : "hidden";
  };
  setInterval(showTime, 1000);
  const floor = label();
  Object.assign(floor.style, { color: THEME.strong, fontWeight: "bold" });
  const turn = label();
  const satietyName = label(TEXT.statusSatiety);
  const expName = label(TEXT.statusExp);
  expName.style.color = THEME.muted;
  const satiety = createBar("satiety", STATUS_DETAIL.meter);
  const exp = createBar("exp", STATUS_DETAIL.meter);
  exp.fill.style.background = STATUS_DETAIL.expColor;
  detail.append(floor, satietyName, satiety.bar, expName, exp.bar, turn, time);
  element.append(hero, detail);
  return {
    element,
    flashTitle: () => flashTitleBadge(title),
    update(state) {
      const p = state.player;
      const maxHp = playerPower(state).hp;
      const { percent, danger } = hpBar(p.hp, maxHp);
      name.textContent = heroName(state);
      title.textContent = state.heroTitle ?? "";
      title.style.display = state.heroTitle ? "inline-block" : "none";
      setNumText(level, TEXT.allyCardLevel(p.level));
      const left = pointsLeft(p);
      points.textContent = left > 0 ? ALLOT_TEXT.badge(left) : "";
      points.style.display = left > 0 ? "" : "none";
      glowPoints(left > 0);
      setNumText(hp, TEXT.allyCardHp(p.hp, maxHp), danger ? THEME.danger : THEME.strong);
      fill.style.width = `${percent}%`;
      fill.style.background = danger ? THEME.danger : THEME.success;
      const hungry = p.satiety <= SATIETY_DANGER;
      floor.textContent = TEXT.statusFloor(state.floor);
      setNumText(turn, TEXT.statusTurn(state.turn));
      satietyName.style.color = hungry ? THEME.danger : THEME.muted;
      satiety.fill.style.background = hungry ? THEME.danger : STATUS_DETAIL.satietyColor;
      satiety.fill.style.width = `${hpBar(p.satiety, SATIETY.max).percent}%`;
      satiety.bar.title = TEXT.sheetSatiety(p.satiety, SATIETY.max);
      exp.fill.style.width = `${expPercent(p.level, p.exp)}%`;
      exp.bar.title = TEXT.statusExpTip(p.exp, p.level < LEVEL.maxLevel ? expForNext(p.level) : null);
      showTime();
      for (const size of STATUS_DETAIL.sizes) { // 狭い画面で時間が切れないように、入る大きさまで縮める
        detail.style.fontSize = size;
        if (detail.scrollWidth <= detail.clientWidth) break;
      }
    },
  };
}
