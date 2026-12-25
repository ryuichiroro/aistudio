// 盤面の駒（プレイヤー・仲間・敵）の位置の問い合わせと、大物を 4 マスにする処理（GD 51 章）。
import { DIRECTIONS, delta, toIndex } from "@kit/grid";
import { BIG_SIZE } from "../data/rules.js";
import { TILE } from "../data/dungeon.js";
import { cellsOf, covers, distance, sizeOf } from "./body.js";
import { canStep, isWalkable, tileAt } from "./map.js";

/** @typedef {import("./reduce.js").GameState} GameState */
/** @typedef {import("./monster.js").Monster} Monster */
/** @typedef {import("./body.js").Body} Body */
/** @typedef {import("@kit/grid").Point} Point */
/** @typedef {{ map: import("./dungeon.js").DungeonMap, player: Point, allies: readonly Body[], monsters: readonly Body[] }} Board 駒を調べるのに要る state の一部 */

/**
 * p にいる敵の添字（大物は 4 マスのどこでも）。いなければ −1。
 * @param {GameState} state
 * @param {Point} p
 * @returns {number}
 */
export function monsterIndexAt(state, p) {
  return state.monsters.findIndex((m) => covers(m, p));
}

/**
 * p にいる仲間の添字。いなければ −1。
 * @param {GameState} state
 * @param {Point} p
 * @returns {number}
 */
export function allyIndexAt(state, p) {
  return state.allies.findIndex((a) => a.x === p.x && a.y === p.y);
}

/**
 * p にプレイヤー・仲間・敵のだれかがいるか。
 * @param {Pick<Board, "player" | "allies" | "monsters">} state
 * @param {Point} p
 * @returns {boolean}
 */
export function isOccupied(state, p) {
  if (covers(state.player, p)) return true;
  for (const m of state.monsters) if (covers(m, p)) return true; // 経路探索で何度も呼ぶので、関数を作らずに回す
  for (const a of state.allies) if (covers(a, p)) return true;
  return false;
}

/**
 * isOccupied をまとめて調べる関数（経路探索用。駒のいるマスを先に集める。駒が動いたら作り直す）。
 * @param {Board} state
 * @returns {(p: Point) => boolean}
 */
export function occupancy(state) {
  const { width, height } = state.map;
  const taken = new Uint8Array(width * height);
  /** @param {Body} u */
  const add = (u) => {
    const n = sizeOf(u);
    for (let y = u.y; y < u.y + n; y++) for (let x = u.x; x < u.x + n; x++) taken[y * width + x] = 1;
  };
  add(state.player);
  for (const a of state.allies) add(a);
  for (const m of state.monsters) add(m);
  return (p) => taken[p.y * width + p.x] === 1;
}

/**
 * unit の体を at（左上のマス）に置いたとき、ほかの駒と重なるか。
 * @param {Board} state
 * @param {Body} unit 自分（重なりに数えない）
 * @param {Point} at
 * @returns {boolean}
 */
export function isBlocked(state, unit, at) {
  const body = { x: at.x, y: at.y, size: unit.size };
  return [state.player, ...state.allies, ...state.monsters].some((u) => u !== unit && distance(u, body) === 0);
}

/**
 * unit の体が at（左上のマス）に収まるか（全部のマスが通れて、ほかの駒がいない）。
 * @param {Board} state
 * @param {Body} unit
 * @param {Point} at
 * @returns {boolean}
 */
export function canStand(state, unit, at) {
  return cellsOf({ x: at.x, y: at.y, size: unit.size }).every((p) => isWalkable(state.map, p)) && !isBlocked(state, unit, at);
}

/**
 * 大物 m を 4 マスにする（m を書き換える）。今のマスを含む、床だけの空いた 4 マスへ広がり、持ち場も合わせて動かす。階段には重ならない。
 * 場所がなければ 1 マスのまま cramped を付け、あとで敵の番に試し直す（ai.js）。
 * push なら、場所をふさぐ駒を近くの空いた床へ押しのけて広がる（動かす数が少ない場所を選び、同じなら主人公を動かさない）。
 * @param {Board} state
 * @param {Monster} m
 * @param {boolean} [push]
 * @returns {boolean} 広がったか
 */
export function enlarge(state, m, push = false) {
  const units = [state.player, ...state.allies, ...state.monsters].filter((u) => u !== m);
  /** @type {{ body: { x: number, y: number, size: number }, inside: typeof units }[]} */
  const spots = [];
  for (let dy = 0; dy > -BIG_SIZE; dy--) {
    for (let dx = 0; dx > -BIG_SIZE; dx--) {
      const body = { x: m.x + dx, y: m.y + dy, size: BIG_SIZE };
      if (!cellsOf(body).every((p) => tileAt(state.map, p) === TILE.floor)) continue;
      spots.push({ body, inside: units.filter((u) => distance(u, body) === 0) });
    }
  }
  const cost = (/** @type {typeof units} */ inside) => inside.length * 2 + Number(inside.includes(state.player));
  for (const { body, inside } of spots.sort((a, b) => cost(a.inside) - cost(b.inside))) {
    if (inside.length > 0 && !push) break;
    const { x, y, size } = m;
    const from = inside.map((u) => ({ u, x: u.x, y: u.y }));
    Object.assign(m, body);
    const moved = inside.every((u) => { const to = besideFloor(state, u); if (to) Object.assign(u, { x: to.x, y: to.y }); return to !== null; });
    if (!moved) { Object.assign(m, { x, y, size }); for (const o of from) Object.assign(o.u, { x: o.x, y: o.y }); continue; }
    if (m.home && m.home.x === x && m.home.y === y) m.home = { x: body.x, y: body.y };
    delete m.cramped;
    return true;
  }
  m.cramped = true;
  return false;
}

/**
 * 押しのけられた unit の行き先: 歩いてつながる床（階段は除く）のうち、いちばん近い空いたマス。なければ null。
 * @param {Board} state
 * @param {Body} unit
 * @returns {Point | null}
 */
function besideFloor(state, unit) {
  const queue = [{ x: unit.x, y: unit.y }];
  const seen = new Set([toIndex(unit, state.map.width)]);
  for (const p of queue) {
    if (tileAt(state.map, p) === TILE.floor && canStand(state, unit, p)) return p;
    for (const d of DIRECTIONS) {
      const v = delta(d);
      const to = { x: p.x + v.x, y: p.y + v.y };
      if (seen.has(toIndex(to, state.map.width)) || !canStep(state.map, p, to)) continue;
      seen.add(toIndex(to, state.map.width));
      queue.push(to);
    }
  }
  return null;
}

/**
 * 階段が封印されているか（中ボスが生きている間）。
 * @param {GameState} state
 * @returns {boolean}
 */
export function stairsSealed(state) {
  return state.monsters.some((m) => m.home !== null);
}
