// 盤面の駒（プレイヤー・仲間・敵）の位置の問い合わせと、大物を 4 マスにする処理（GD 51 章）。
import { BIG_SIZE } from "../data/rules.js";
import { TILE } from "../data/dungeon.js";
import { cellsOf, covers, distance } from "./body.js";
import { isWalkable, tileAt } from "./map.js";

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
  return covers(state.player, p) || state.monsters.some((m) => covers(m, p)) || state.allies.some((a) => covers(a, p));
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
 * @param {Board} state
 * @param {Monster} m
 * @returns {boolean} 広がったか
 */
export function enlarge(state, m) {
  for (let dy = 0; dy > -BIG_SIZE; dy--) {
    for (let dx = 0; dx > -BIG_SIZE; dx--) {
      const body = { x: m.x + dx, y: m.y + dy, size: BIG_SIZE };
      if (!cellsOf(body).every((p) => tileAt(state.map, p) === TILE.floor)) continue;
      if ([state.player, ...state.allies, ...state.monsters].some((u) => u !== m && distance(u, body) === 0)) continue;
      if (m.home && m.home.x === m.x && m.home.y === m.y) m.home = { x: body.x, y: body.y };
      Object.assign(m, body);
      delete m.cramped;
      return true;
    }
  }
  m.cramped = true;
  return false;
}

/**
 * 階段が封印されているか（中ボスが生きている間）。
 * @param {GameState} state
 * @returns {boolean}
 */
export function stairsSealed(state) {
  return state.monsters.some((m) => m.home !== null);
}
