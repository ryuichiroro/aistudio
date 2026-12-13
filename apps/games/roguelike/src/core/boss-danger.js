// 大ボス・ぬしの予告つきの攻撃で共通に使うもの: よけられるかの判定、予告したマスへのダメージ、突進と一緒に落ちてくる岩のマス（GD 115 章）。
import { DIRECTIONS, step } from "@kit/grid";
import { ROCKFALL } from "../data/bosses.js";
import { TILE } from "../data/dungeon.js";
import { MESSAGES } from "../data/messages.js";
import { hurtParty } from "./actions.js";
import { contact, covers, distance } from "./body.js";
import { rollDamage } from "./combat.js";
import { allyPower, monsterPower, playerPower } from "./effective.js";
import { pushEvent, pushLog } from "./log.js";
import { canStep, tileAt } from "./map.js";
import { monsterName } from "./monster.js";
import { isOccupied } from "./units.js";

/** @typedef {import("./reduce.js").GameState} GameState */
/** @typedef {import("./monster.js").Monster} Monster */
/** @typedef {import("./monster.js").Ally} Ally */
/** @typedef {import("@kit/rng").Rng} Rng */
/** @typedef {import("@kit/grid").Point} Point */

/**
 * 主人公が cells の外にいるか、1 歩で外の空いたマスへ出られるか。
 * @param {GameState} draft
 * @param {readonly Point[]} cells
 * @returns {boolean}
 */
export function canDodge(draft, cells) {
  const inside = (/** @type {Point} */ p) => cells.some((c) => c.x === p.x && c.y === p.y);
  const me = draft.player;
  return !inside(me) || DIRECTIONS.some((d) => { const p = step(me, d); return canStep(draft.map, me, p) && !isOccupied(draft, p) && !inside(p); });
}

/**
 * 予告したマスにいる主人公と仲間すべてに、攻撃 × power のダメージ（必ず当たる）。
 * @param {GameState} draft
 * @param {Rng} rng
 * @param {Monster} m
 * @param {Point[]} cells
 * @param {number} power
 * @param {number} [allyRate] 仲間が受ける割合（既定は 1）
 */
export function strikeCells(draft, rng, m, cells, power, allyRate = 1) {
  pushEvent(draft, { kind: "blast", cells });
  const atk = monsterPower(m).atk * power;
  for (const u of [draft.player, ...draft.allies]) {
    if (draft.status !== "playing" || !cells.some((c) => c.x === u.x && c.y === u.y)) continue;
    const isPlayer = u === draft.player;
    const def = isPlayer ? playerPower(draft).def : allyPower(/** @type {Ally} */ (u)).def;
    const damage = Math.max(1, Math.round(rollDamage(rng, atk, def) * (isPlayer ? 1 : allyRate)));
    pushEvent(draft, { kind: "attack", ...contact(m, u), attacker: m.id, target: isPlayer ? "player" : /** @type {Ally} */ (u).id, hit: true, damage });
    pushLog(draft, isPlayer ? MESSAGES.enemyHit(monsterName(m), damage) : MESSAGES.enemyHitAlly(monsterName(m), monsterName(/** @type {Ally} */ (u)), damage));
    hurtParty(draft, u, damage);
  }
}

/**
 * 突進と一緒に岩が落ちるマス: 部屋の床の share の割合を、突進の通り道 track の外からランダムに選ぶ。そのうち ROCKFALL.near の割合は主人公のまわり（ROCKFALL.radius マス以内）。
 * 主人公が 1 歩でよけられなくなるマスには落とさない。
 * @param {GameState} draft
 * @param {Rng} rng
 * @param {Monster} m
 * @param {readonly Point[]} track
 * @param {number} share 0 なら落ちない（rng は進まない）
 * @returns {Point[]}
 */
export function rockCells(draft, rng, m, track, share) {
  const r = draft.bossRoom;
  if (!r || share <= 0) return [];
  /** @type {Point[]} */
  const open = [];
  for (let y = r.y; y < r.y + r.h; y++) for (let x = r.x; x < r.x + r.w; x++) {
    const p = { x, y };
    if (tileAt(draft.map, p) === TILE.floor && !covers(m, p) && !track.some((c) => c.x === x && c.y === y)) open.push(p);
  }
  const total = Math.round(r.w * r.h * share);
  const mixed = rng.shuffle(open);
  const close = mixed.filter((p) => distance(p, draft.player) <= ROCKFALL.radius);
  /** @type {Point[]} */
  const rocks = [];
  /** @param {readonly Point[]} from @param {number} upTo */
  const drop = (from, upTo) => {
    for (const p of from) {
      if (rocks.length >= upTo) return;
      if (!rocks.includes(p) && canDodge(draft, [...track, ...rocks, p])) rocks.push(p);
    }
  };
  drop(close, Math.round(total * ROCKFALL.near));
  drop(mixed, total);
  return rocks;
}
