// 大ボス・ぬしの予告つきの攻撃で共通に使うもの: よけられるかの判定、予告したマスへのダメージ、突進と一緒に落ちてくる岩のマス（GD 115 章）。
import { brinkGuardRate } from "./passive-effects.js";
import { DIRECTIONS, step } from "@kit/grid";
import { distanceField } from "@kit/pathfinding";
import { ROCKFALL } from "../data/bosses.js";
import { TILE } from "../data/dungeon.js";
import { MESSAGES } from "../data/messages.js";
import { blame } from "./ally-danger.js";
import { hurtParty } from "./actions.js";
import { contact, covers, distance } from "./body.js";
import { rollDamage } from "./combat.js";
import { allyPower, monsterPower, playerPower } from "./effective.js";
import { pushEvent, pushLog } from "./log.js";
import { canStep, isWalkable, tileAt } from "./map.js";
import { unitName } from "./unit-name.js";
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
 * 主人公が駒をよけて歩いたときの歩数（limit 歩まで。届かなければ −1）。
 * @param {GameState} draft
 * @param {number} limit
 * @returns {(p: Point) => number}
 */
export function walkSteps(draft, limit) {
  const { width, height } = draft.map;
  const field = distanceField(draft.player, { width, height, canPass: (from, to) => canStep(draft.map, from, to) && !isOccupied(draft, to), limit });
  return (p) => field[p.y * width + p.x];
}

/**
 * 主人公が cells の外にいるか、turns 歩以内に外へ出られるか（足止め・眠りの間は出られない）。
 * @param {GameState} draft
 * @param {readonly Point[]} cells
 * @param {number} turns
 * @returns {boolean}
 */
export function escapable(draft, cells, turns) {
  const { x, y, ail } = draft.player;
  const inside = (/** @type {Point} */ p) => cells.some((c) => c.x === p.x && c.y === p.y);
  if (!inside({ x, y })) return true;
  if (ail.bind > 0 || ail.sleep > 0) return false;
  const steps = walkSteps(draft, turns);
  for (let qy = y - turns; qy <= y + turns; qy++) for (let qx = x - turns; qx <= x + turns; qx++) if (isWalkable(draft.map, { x: qx, y: qy }) && !inside({ x: qx, y: qy }) && steps({ x: qx, y: qy }) > 0) return true;
  return false;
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
    const damage = Math.max(1, Math.round(rollDamage(rng, atk, def) * (isPlayer ? brinkGuardRate(draft, u) : allyRate)));
    pushEvent(draft, { kind: "attack", ...contact(m, u), attacker: m.id, target: isPlayer ? "player" : /** @type {Ally} */ (u).id, hit: true, damage });
    pushLog(draft, isPlayer ? MESSAGES.enemyHit(unitName(draft, m), damage) : MESSAGES.enemyHitAlly(unitName(draft, m), unitName(draft, /** @type {Ally} */ (u)), damage));
    hurtParty(draft, u, damage, blame(m, "omen"));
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
