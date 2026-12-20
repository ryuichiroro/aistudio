import { equals } from "@kit/grid";
import { VINNAGI } from "../data/bosses.js";
import { TILE } from "../data/dungeon.js";
import { damageEnemy, hurtParty } from "./actions.js";
import { around, cellsOf, distance } from "./body.js";
import { pushEvent, pushLog } from "./log.js";
import { isWalkable, setTiles, tileAt } from "./map.js";
import { isOccupied } from "./units.js";

/** @typedef {import("@kit/grid").Point} Point */
/** @typedef {import("@kit/rng").Rng} Rng */
/** @typedef {import("./reduce.js").GameState} GameState */
/** @typedef {import("./reduce.js").Player | import("./monster.js").Ally} PartyUnit */
/** @typedef {import("./monster.js").Monster} Monster */
/** @typedef {{ ice: Point[], water: Point[], fire: (Point & { until: number })[] }} VinnagiTerrain */

/** 空いた床に氷柱を立てる。ボスのそばなら壊して巻き込める。
 * @param {GameState} draft @param {Rng} rng @param {Monster} boss */
export function raiseIce(draft, rng, boss) {
  const { vinnagi, bossRoom } = draft;
  if (!vinnagi || !bossRoom || vinnagi.ice.length >= VINNAGI.ice.pillarLimit) return false;
  const r = bossRoom;
  const open = around(boss).filter((p) => p.x > r.x && p.x < r.x + r.w - 1 && p.y > r.y && p.y < r.y + r.h - 1
    && tileAt(draft.map, p) === TILE.floor && !isOccupied(draft, p) && !draft.items.some((item) => equals(item, p)));
  if (open.length === 0) return false;
  const cell = rng.pick(open);
  vinnagi.ice = [...vinnagi.ice, cell];
  setTiles(draft, [cell], TILE.icePillar);
  pushLog(draft, VINNAGI.text.pillar);
  pushEvent(draft, { kind: "effect", at: cell, effect: "boost" });
  return true;
}

/** 移動できない氷柱を隣から攻撃できるか。斜めの角抜けは防ぐ。
 * @param {GameState} state @param {Point} from @param {Point} cell */
export function canBreakIce(state, from, cell) {
  if (!state.vinnagi || tileAt(state.map, cell) !== TILE.icePillar || distance(from, cell) !== 1) return false;
  return from.x === cell.x || from.y === cell.y
    || (isWalkable(state.map, { x: from.x, y: cell.y }) && isWalkable(state.map, { x: cell.x, y: from.y }));
}

/** 隣接攻撃で氷柱を壊し、周囲8マスの駒を巻き込む。攻撃者も巻き込まれる。
 * @param {GameState} draft @param {Rng} rng @param {PartyUnit} unit @param {Point} cell */
export function breakIce(draft, rng, unit, cell) {
  const terrain = draft.vinnagi;
  if (!terrain || !canBreakIce(draft, unit, cell)) return false;
  terrain.ice = terrain.ice.filter((p) => !equals(p, cell));
  setTiles(draft, [cell], TILE.floor);
  const cells = around(cell).filter((p) => isWalkable(draft.map, p));
  pushLog(draft, VINNAGI.text.shatter);
  pushEvent(draft, { kind: "blast", cells });
  for (const member of [draft.player, ...draft.allies]) {
    if (draft.status === "playing" && distance(member, cell) === 1) hurtParty(draft, member, VINNAGI.ice.pillarDamage);
  }
  for (const foe of draft.monsters.slice()) {
    if (draft.status === "playing" && distance(foe, cell) === 1) damageEnemy(draft, rng, foe, VINNAGI.ice.pillarDamage, unit);
  }
  return true;
}

/** 氷柱は水たまりに、炎は変身で消える。パーティには触れない。
 * @param {GameState} draft @param {number} form */
export function changeVinnagiTerrain(draft, form) {
  const terrain = draft.vinnagi;
  if (!terrain) return;
  if (form === 1) {
    setTiles(draft, terrain.ice, TILE.floor);
    terrain.water = [...terrain.water, ...terrain.ice];
    terrain.ice = [];
  }
  if (form === 2) terrain.fire = [];
}

/** 水たまりに駒の一部でも乗っているか。
 * @param {GameState} draft @param {import("./body.js").Body} unit */
export function onVinnagiWater(draft, unit) {
  return (draft.vinnagi?.water ?? []).some((p) => distance(unit, p) === 0);
}

/** 突進で通ったマスのうち、着地点と水たまり以外に火を残す。
 * @param {GameState} draft @param {Monster} boss @param {Point[]} trail */
export function lightVinnagiTrail(draft, boss, trail) {
  const terrain = draft.vinnagi;
  if (!terrain) return;
  const landing = cellsOf(boss);
  const until = draft.turn + VINNAGI.fire.flameTurns + 1;
  const fire = terrain.fire.filter((p) => !landing.some((cell) => equals(cell, p)));
  for (const cell of trail) {
    if (landing.some((p) => equals(p, cell)) || onVinnagiWater(draft, cell) || fire.some((p) => equals(p, cell) && p.until === until)) continue;
    const old = fire.findIndex((p) => equals(p, cell));
    if (old >= 0) fire[old] = { ...cell, until };
    else fire.push({ ...cell, until });
  }
  terrain.fire = fire;
}

/** 炎ダメージ。水たまりに立っていると半減する。
 * @param {GameState} draft @param {PartyUnit} unit @param {number} damage */
export function hurtByVinnagiFire(draft, unit, damage) {
  const rate = onVinnagiWater(draft, unit) ? VINNAGI.fire.waterDamage : 1;
  hurtParty(draft, unit, Math.max(1, Math.floor(damage * rate)));
}

/** 燃える床とやけどを処理する。床の火はターンの終わりに期限を減らす。
 * @param {GameState} draft */
export function tickVinnagiTerrain(draft) {
  const terrain = draft.vinnagi;
  if (!terrain) return;
  for (const unit of [draft.player, ...draft.allies]) {
    if (draft.status !== "playing") break;
    const burningTile = terrain.fire.some((p) => p.until > draft.turn && equals(p, unit));
    if (burningTile) {
      pushLog(draft, VINNAGI.text.floorFire);
      hurtByVinnagiFire(draft, unit, VINNAGI.fire.flameDamage);
    }
    if (unit.hp <= 0 || !unit.ail.burn || draft.turn <= (unit.ail.burnAfter ?? -1)) continue;
    unit.ail.burn -= 1;
    pushLog(draft, VINNAGI.text.burn);
    hurtByVinnagiFire(draft, unit, VINNAGI.final.burnDamage);
  }
  terrain.fire = terrain.fire.filter((p) => p.until > draft.turn + 1);
}
