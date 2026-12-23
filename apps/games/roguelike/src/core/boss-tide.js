// 潮のボス（GD 167 章）: 部屋を横切る大波（cross なら縦と横の十字）と、関門での満ち潮（部屋じゅうが沈み、残った島でしのぐ）。boss-ai.js の bossAction から呼ぶ。
import { TILE } from "../data/dungeon.js";
import { BOSS_TEXT } from "../data/bosses.js";
import { centerOf, distance } from "./body.js";
import { escapable, strikeCells, walkSteps } from "./boss-danger.js";
import { unlockGate } from "./boss-gate.js";
import { pushEvent, pushLog } from "./log.js";
import { tileAt } from "./map.js";
import { unitName } from "./unit-name.js";

/** @typedef {import("./reduce.js").GameState} GameState */
/** @typedef {import("./monster.js").Monster} Monster */
/** @typedef {import("../data/bosses.js").BossInfo} BossInfo */
/** @typedef {import("@kit/rng").Rng} Rng */
/** @typedef {import("@kit/grid").Point} Point */

/**
 * ボス部屋の床。
 * @param {GameState} draft
 * @returns {Point[]}
 */
function hallCells(draft) {
  const r = draft.bossRoom;
  /** @type {Point[]} */
  const cells = [];
  if (r) for (let y = r.y; y < r.y + r.h; y++) for (let x = r.x; x < r.x + r.w; x++) if (tileAt(draft.map, { x, y }) === TILE.floor) cells.push({ x, y });
  return cells;
}

/**
 * 潮のボスの 1 回の番。大波は知らせてから lead ターン後に来る（その間もふつうに動く）。関門で止まっている間は満ち潮だけ。
 * @param {GameState} draft
 * @param {Rng} rng
 * @param {Monster} m
 * @param {BossInfo} info
 * @returns {boolean} 番を使ったか
 */
export function tideTurn(draft, rng, m, info) {
  if (m.omen && draft.turn > (m.omen.at ?? 0)) m.omen = undefined; // 主人公が部屋の外にいた・眠っていたなどで機を逃した予告は、知らせ直す
  if (m.locked) { floodTurn(draft, rng, m, info); return true; }
  if (m.omen) {
    if (draft.turn < (m.omen.at ?? 0)) return false;
    const { cells } = m.omen;
    m.omen = undefined;
    m.charge = info.interval ?? 0;
    pushLog(draft, BOSS_TEXT.wave(unitName(draft, m)));
    strikeCells(draft, rng, m, cells, info.power ?? 1, info.allyRate);
    return true;
  }
  if ((m.charge ?? 0) > 0) { m.charge = (m.charge ?? 0) - 1; return false; }
  const { x, y } = draft.player;
  const r = info.radius ?? 0;
  const rows = rng.chance(0.5);
  const cells = hallCells(draft).filter((c) => (Math.abs(c.y - y) <= r && (rows || info.cross)) || (Math.abs(c.x - x) <= r && (!rows || info.cross)));
  const lead = info.lead ?? 1;
  if (cells.length === 0 || !escapable(draft, cells, lead)) return false;
  m.omen = { cells, turn: draft.turn, at: draft.turn + lead };
  pushLog(draft, BOSS_TEXT.waveOmen(unitName(draft, m), lead));
  pushEvent(draft, { kind: "omen", cells });
  return false;
}

/**
 * 満ち潮: floodLead ターン前に、沈まない島（3×3）を islands 個残して部屋じゅうを予告する。1 つは主人公が間に合う所。主人公が島で holds 回しのぐと潮が引き、ボスは stun ターン動けない。
 * @param {GameState} draft
 * @param {Rng} rng
 * @param {Monster} m
 * @param {BossInfo} info
 */
function floodTurn(draft, rng, m, info) {
  const hall = hallCells(draft);
  const inside = (/** @type {readonly Point[]} */ list, /** @type {Point} */ p) => list.some((c) => c.x === p.x && c.y === p.y);
  if (!m.omen) {
    const lead = info.floodLead ?? 1;
    const steps = walkSteps(draft, lead);
    const centers = rng.shuffle(hall.filter((c) => distance(c, m) > 2 && hall.filter((p) => distance(p, c) <= 1).length === 9));
    const near = centers.find((c) => steps(c) > 0 && distance(c, draft.player) > 2) ?? centers.find((c) => steps(c) >= 0); // 歩いて間に合う、今いる所とは別の島
    if (!near) { ebb(draft, m, info); return; } // 島を作れない部屋
    const islands = [near];
    for (const c of centers) if (islands.length < (info.islands ?? 1) && islands.every((o) => distance(o, c) > 3)) islands.push(c);
    const cells = hall.filter((p) => !islands.some((c) => distance(c, p) <= 1));
    m.omen = { cells, turn: draft.turn, at: draft.turn + lead };
    pushLog(draft, BOSS_TEXT.floodOmen(lead));
    pushEvent(draft, { kind: "omen", cells });
    return;
  }
  if (draft.turn < (m.omen.at ?? 0)) return;
  const { cells } = m.omen;
  m.omen = undefined;
  const safe = inside(hall, draft.player) && !inside(cells, draft.player);
  pushLog(draft, BOSS_TEXT.flood);
  strikeCells(draft, rng, m, cells, info.floodPower ?? 1, info.allyRate);
  if (draft.status !== "playing" || !safe) return;
  m.held = (m.held ?? 0) + 1;
  pushLog(draft, BOSS_TEXT.floodHeld(m.held, info.holds ?? 1));
  if (m.held >= (info.holds ?? 1)) ebb(draft, m, info);
}

/** 潮が引いて関門が解け、ボスは stun ターン動けない @param {GameState} draft @param {Monster} m @param {BossInfo} info */
function ebb(draft, m, info) {
  delete m.held;
  m.charge = info.interval ?? 0;
  m.sleep = info.stun ?? 0;
  pushLog(draft, BOSS_TEXT.ebb(unitName(draft, m)));
  pushEvent(draft, { kind: "effect", at: centerOf(m), effect: "bind" });
  unlockGate(draft, m);
}
