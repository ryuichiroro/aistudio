// 敵の HP バー（GD 92 章）: だれに出すか・長さ・色（DOM を使わない計算）と、駒の下の端の細いバー（canvas）、大ボスの大きいバー（DOM）。描画のみ。
import { BOSS_GATES, BOSS_TEXT, bossInfo } from "../data/bosses.js";
import { BOSS_BAR, BOSS_BAR_INSET, FOE_BAR } from "../data/board-view.js";
import { THEME } from "../data/view.js";
import { monsterPower } from "../core/effective.js";
import { monsterName } from "../core/monster.js";
import { sizeOf } from "../core/body.js";
import { hpBar } from "./status-bar.js";

/** @typedef {import("../core/reduce.js").GameState} GameState */
/** @typedef {import("../core/monster.js").Monster} Monster */

/**
 * 駒の下に出すバー。出さないなら null。雑魚とぬしは傷ついているときだけ、中ボスとぬし専用モンスターは戦いが始まれば満タンでも。
 * 大ボスは大きいバーに出すので null。化けている・土の中の敵も null。倒せない影は本体と同じものを出す（バーで本体を見分けられないように）。
 * @param {GameState} state
 * @param {Monster} m
 * @returns {{ percent: number, danger: boolean } | null}
 */
export function foeBar(state, m) {
  if (m.disguised || m.under || bossInfo(m.species)) return null;
  const body = m.shade ? state.monsters.find((x) => x.id === m.by) : m;
  if (!body) return null;
  const max = monsterPower(body).hp;
  const fighting = (body.home !== null && body.alert !== undefined) || (body.lair !== undefined && !body.still);
  return fighting || body.hp < max ? hpBar(body.hp, max) : null;
}

/**
 * 大ボスのバー。大ボスがいないか、まだ見ていなければ null。gates は関門の目盛りの位置（%）、locked は守りが固まって HP が減らない間か。
 * @param {GameState} state
 * @returns {{ name: string, percent: number, danger: boolean, locked: boolean, gates: number[] } | null}
 */
export function bossBar(state) {
  const m = state.monsters.find((x) => bossInfo(x.species) !== null);
  if (!m) return null;
  const max = monsterPower(m).hp;
  if (m.metTurn === undefined && m.hp >= max) return null;
  const info = bossInfo(m.species);
  const gates = (info?.gates ?? BOSS_GATES).map((g) => g * 100);
  const left = info?.style === "gale" ? (state.marks ?? []).filter((k) => k.kind === "feather").length : state.candles.filter((c) => !c.lit).length;
  const name = m.locked && info ? BOSS_TEXT.hints[info.style](left, state.candles.length) : monsterName(m); // 守りが固い間は、解き方を出す（GD 101 章）
  return { name, ...hpBar(m.hp, max), locked: m.locked === true, gates };
}

/**
 * 駒の体の下の端に、細いバーを描く。
 * @param {CanvasRenderingContext2D} ctx
 * @param {GameState} state
 * @param {Monster} m
 * @param {{ x: number, y: number }} offset 踏み込みのずれ（マス）
 * @param {number} cell
 * @param {number} scale 1 ドットの大きさ
 */
export function drawFoeBar(ctx, state, m, offset, cell, scale) {
  const bar = foeBar(state, m);
  if (!bar) return;
  const body = cell * sizeOf(m);
  const side = FOE_BAR.side * scale;
  const height = FOE_BAR.height * scale;
  const width = body - side * 2;
  const left = Math.round((m.x + offset.x) * cell) + side;
  const top = Math.round((m.y + offset.y) * cell) + body - height - FOE_BAR.rimPx;
  ctx.fillStyle = FOE_BAR.rim;
  ctx.fillRect(left - FOE_BAR.rimPx, top - FOE_BAR.rimPx, width + FOE_BAR.rimPx * 2, height + FOE_BAR.rimPx * 2);
  ctx.fillStyle = bar.danger ? FOE_BAR.danger : FOE_BAR.color;
  ctx.fillRect(left, top, Math.max(1, Math.round((width * bar.percent) / 100)), height);
}

/**
 * 盤面の上の端に重ねる、大ボスの名前とバー。出ている間は board の CSS 変数 BOSS_BAR_INSET に高さを書き、左上の札と小さい地図を下げる。
 * @param {HTMLElement} board 盤面の枠
 * @returns {{ element: HTMLElement, update: (state: GameState, show: boolean) => void }}
 */
export function createBossBar(board) {
  const element = document.createElement("div");
  element.dataset.bar = "boss";
  Object.assign(element.style, {
    position: "absolute", left: "0", right: "0", top: "0", height: `${BOSS_BAR.height}px`, boxSizing: "border-box", padding: "0 8px", display: "none",
    alignItems: "center", gap: "8px", whiteSpace: "nowrap", pointerEvents: "none", background: THEME.overlay,
  });
  const name = document.createElement("span");
  Object.assign(name.style, { flex: "none", maxWidth: "75%", overflow: "hidden", textOverflow: "ellipsis", fontWeight: "bold", color: BOSS_BAR.name });
  const frame = document.createElement("div");
  Object.assign(frame.style, {
    position: "relative", flex: "1 1 0", minWidth: "0", height: `${BOSS_BAR.bar}px`, boxSizing: "border-box", overflow: "hidden",
    background: THEME.panel, border: `1px solid ${THEME.border}`, borderRadius: `${THEME.radius}px`,
  });
  const fill = document.createElement("div");
  Object.assign(fill.style, { height: "100%", transition: `width ${BOSS_BAR.moveMs}ms ease-out` });
  const ticks = document.createElement("div"); // fill を付け直すと幅の変化が動かないので、目盛りだけを別に作り直す
  frame.append(fill, ticks);
  element.append(name, frame);
  return {
    element,
    update(state, show) {
      const bar = show ? bossBar(state) : null;
      element.style.display = bar ? "flex" : "none";
      board.style.setProperty(BOSS_BAR_INSET, `${bar ? BOSS_BAR.height : 0}px`);
      if (!bar) return;
      name.textContent = bar.name;
      fill.style.width = `${bar.percent}%`;
      fill.style.background = bar.locked ? BOSS_BAR.locked : bar.danger ? BOSS_BAR.danger : BOSS_BAR.color;
      ticks.replaceChildren(...bar.gates.map((at) => {
        const tick = document.createElement("div");
        Object.assign(tick.style, { position: "absolute", top: "0", bottom: "0", left: `${at}%`, width: `${BOSS_BAR.tickPx}px`, marginLeft: `${-BOSS_BAR.tickPx / 2}px`, background: BOSS_BAR.tick });
        return tick;
      }));
    },
  };
}
