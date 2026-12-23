// 風のボス（GD 33・105 章）: ふだんの風と範囲攻撃、関門で舞い上がっている間の突風（柱の陰でしのぐ）。boss-ai.js の bossAction から呼ぶ。
import { delta, step } from "@kit/grid";
import { BOSS_TEXT, GALE } from "../data/bosses.js";
import { WIND_DIRS, unlockGate } from "./boss-gate.js";
import { centerOf } from "./body.js";
import { pushEvent, pushLog } from "./log.js";
import { isWalkable } from "./map.js";
import { unitName } from "./unit-name.js";
import { clearPillars, pillarsOf, raisePillars, shelterCells } from "./pillars.js";
import { isOccupied } from "./units.js";
import { roomAt } from "./vision.js";

/** @typedef {import("./reduce.js").GameState} GameState */
/** @typedef {import("./monster.js").Monster} Monster */
/** @typedef {import("../data/bosses.js").BossInfo} BossInfo */
/** @typedef {import("@kit/rng").Rng} Rng */
/** @typedef {import("@kit/grid").Point} Point */
/** @typedef {(cells: Point[], power: number) => void} Strike cells にいる主人公と仲間を、攻撃 × power で打つ */

/**
 * 風のボスの 1 回の行動。舞い上がっている間は突風だけ。windEvery ターンごとに風向きを知らせ、次のターンに全員を push マス押し流す。それ以外は予告つきの範囲攻撃（blast）。
 * @param {GameState} draft
 * @param {Rng} rng
 * @param {Monster} m
 * @param {BossInfo} info
 * @param {() => boolean} blast
 * @param {Strike} strike
 * @returns {boolean}
 */
export function galeTurn(draft, rng, m, info, blast, strike) {
  if (m.aloft) { stormTurn(draft, rng, m, info, strike); return true; }
  if (m.wind && m.wind.turn < draft.turn) {
    blow(draft, m.wind.dir, info.push ?? 0);
    m.wind = undefined;
    return true;
  }
  if (!m.wind && (m.gust = (m.gust ?? 0) + 1) >= (info.windEvery ?? Infinity)) {
    m.gust = 0;
    const dir = rng.pick(WIND_DIRS);
    m.wind = { dir, turn: draft.turn };
    pushLog(draft, BOSS_TEXT.windOmen(BOSS_TEXT.dirs[dir]));
    pushEvent(draft, { kind: "phase", at: centerOf(m), name: BOSS_TEXT.windBanner(BOSS_TEXT.dirs[dir]) });
  }
  return blast();
}

/**
 * 舞い上がっている間: 突風の向きを lead ターン前に知らせ、その時が来たら吹く。柱の陰にいない者は打たれて押し流される。主人公が holds 回しのいだら、力尽きて降りてくる。
 * @param {GameState} draft
 * @param {Rng} rng
 * @param {Monster} m
 * @param {BossInfo} info
 * @param {Strike} strike
 */
function stormTurn(draft, rng, m, info, strike) {
  if (pillarsOf(draft).length === 0) raisePillars(draft); // 羽根のころの続きから来たとき
  if (pillarsOf(draft).length === 0) { land(draft, m, info); return; } // 柱を立てる場所がない
  if (!m.wind) { announce(draft, rng, m, (info.lead ?? 1) + GALE.firstExtra); return; }
  if (draft.turn < (m.wind.at ?? 0)) return;
  const { dir } = m.wind;
  const safe = shelterCells(draft, dir);
  const inShade = (/** @type {Point} */ u) => safe.some((c) => c.x === u.x && c.y === u.y);
  const inHall = (/** @type {Point} */ u) => draft.bossRoom !== null && draft.bossRoom !== undefined && roomAt({ ...draft.map, rooms: [draft.bossRoom] }, u) !== null;
  const open = [draft.player, ...draft.allies].filter((u) => inHall(u) && !inShade(u));
  const held = inShade(draft.player);
  pushLog(draft, BOSS_TEXT.storm);
  strike(open.map((u) => ({ x: u.x, y: u.y })), info.stormPower ?? 1);
  if (draft.status !== "playing") return;
  blow(draft, dir, info.push ?? 0, (u) => inHall(u) && !inShade(u));
  if (held) {
    m.held = (m.held ?? 0) + 1;
    pushLog(draft, BOSS_TEXT.held(m.held, GALE.holds));
    if (m.held >= GALE.holds) { land(draft, m, info); return; }
  }
  announce(draft, rng, m, info.lead ?? 1, dir);
}

/**
 * 次の突風の向きを知らせる。前の向き last があれば、それと直角の向きにする（同じ柱の角を曲がれば間に合う）。
 * @param {GameState} draft
 * @param {Rng} rng
 * @param {Monster} m
 * @param {number} lead 吹くまでのターン
 * @param {import("@kit/grid").Dir} [last]
 */
function announce(draft, rng, m, lead, last) {
  const v = last && delta(last);
  const dir = rng.pick(WIND_DIRS.filter((d) => { const w = delta(d); return !v || w.x * v.x + w.y * v.y === 0; }));
  m.wind = { dir, turn: draft.turn, at: draft.turn + lead };
  pushLog(draft, BOSS_TEXT.stormOmen(BOSS_TEXT.dirs[dir], lead));
  pushEvent(draft, { kind: "phase", at: centerOf(m), name: BOSS_TEXT.windBanner(BOSS_TEXT.dirs[dir]) });
}

/**
 * 力尽きて降りてくる: 柱が崩れ、stun ターン動けず、関門が解ける。
 * @param {GameState} draft
 * @param {Monster} m
 * @param {BossInfo} info
 */
function land(draft, m, info) {
  clearPillars(draft);
  delete m.aloft;
  delete m.held;
  m.wind = undefined;
  m.gust = 0;
  m.sleep = info.stun ?? 0;
  pushLog(draft, BOSS_TEXT.land(unitName(draft, m)));
  pushEvent(draft, { kind: "effect", at: centerOf(m), effect: "bind" });
  unlockGate(draft, m);
}

/**
 * 主人公と仲間（moves を満たす者）を dir へ最大 n マス押し流す（風下の者から動かす。壁・柱・駒で止まる）。
 * @param {GameState} draft
 * @param {import("@kit/grid").Dir} dir
 * @param {number} n
 * @param {(u: Point) => boolean} [moves]
 */
function blow(draft, dir, n, moves = () => true) {
  const v = delta(dir);
  const units = [draft.player, ...draft.allies].filter(moves).sort((a, b) => (b.x * v.x + b.y * v.y) - (a.x * v.x + a.y * v.y));
  if (units.length === 0) return;
  for (const u of units) {
    for (let i = 0; i < n; i++) {
      const q = step(u, dir);
      if (!isWalkable(draft.map, q) || isOccupied(draft, q)) break;
      u.x = q.x;
      u.y = q.y;
    }
    pushEvent(draft, { kind: "effect", at: { x: u.x, y: u.y }, effect: "warp" });
  }
  pushLog(draft, BOSS_TEXT.wind);
}
