// 道しるべ（GD 53 章）: 各階に 2 つあるチェックポイント。触れると灯って周りの地図が開き、灯したものへは敵が見えていなければいつでも飛べる。
import { TILE } from "../data/dungeon.js";
import { MESSAGES } from "../data/messages.js";
import { WAYPOINTS } from "../data/rules.js";
import { freeCellNear, placeAlliesNearPlayer } from "./allies.js";
import { distance } from "./body.js";
import { roomCenter } from "./dungeon.js";
import { pushEvent, pushLog } from "./log.js";
import { isWalkable, tileAt } from "./map.js";
import { bossFightBlocked } from "./map-warp.js";
import { walkDistances } from "./midboss-place.js";
import { visibleEnemies } from "./walk.js";

/** @typedef {import("./reduce.js").GameState} GameState */
/** @typedef {import("./dungeon.js").DungeonMap} DungeonMap */
/** @typedef {import("./dungeon.js").Room} Room */
/** @typedef {import("@kit/grid").Point} Point */
/** @typedef {{ x: number, y: number, lit: boolean, used?: boolean }} Waypoint used は加護を使ったか（GD 59 章） */

/**
 * 道しるべを置く部屋を選ぶ: 始めの場所・階段（か大ボスの部屋）・先に置いた道しるべの、どれからも道のりで遠い部屋から順に。乱数は使わない。
 * @param {DungeonMap} map
 * @param {readonly Point[]} from 離したい場所（始めの場所が先頭）
 * @param {readonly (Room | null)[]} skip 置かない部屋（大物のいる部屋）
 * @param {readonly Point[]} taken 重ねないマス（アイテムなど）
 * @returns {Waypoint[]}
 */
export function placeWaypoints(map, from, skip, taken) {
  /** 部屋の真ん中にいちばん近い空いた床 @param {Room} r @returns {Point | undefined} */
  const spotIn = (r) => {
    const c = roomCenter(r);
    /** @type {Point[]} */
    const cells = [];
    for (let y = r.y; y < r.y + r.h; y++) for (let x = r.x; x < r.x + r.w; x++) cells.push({ x, y });
    return cells.filter((p) => tileAt(map, p) === TILE.floor && !taken.some((t) => distance(t, p) === 0)).sort((a, b) => distance(a, c) - distance(b, c))[0];
  };
  const spots = map.rooms.filter((r) => !skip.some((s) => s && s.x === r.x && s.y === r.y)).flatMap((r) => spotIn(r) ?? []);
  const fields = from.map((p) => walkDistances(map, p));
  /** @type {Waypoint[]} */
  const out = [];
  while (out.length < WAYPOINTS.count) {
    /** いちばん近い「離したい場所」までの道のり @param {Point} p */
    const gap = (p) => Math.min(...fields.map((f) => f[p.y * map.width + p.x]));
    const best = spots.reduce((/** @type {Point | null} */ b, p) => (gap(p) > (b ? gap(b) : 0) ? p : b), null);
    if (!best) break;
    out.push({ x: best.x, y: best.y, lit: false });
    fields.push(walkDistances(map, best));
  }
  return out;
}

/**
 * 主人公が乗った道しるべを灯し、周りの地図を既知にする。draft を書き換える。
 * @param {GameState} draft
 */
export function lightWaypoints(draft) {
  const index = (draft.waypoints ?? []).findIndex((w) => !w.lit && distance(w, draft.player) === 0);
  if (index < 0) return;
  draft.waypoints = (draft.waypoints ?? []).map((w, i) => (i === index ? { ...w, lit: true } : w));
  const at = draft.waypoints[index];
  draft.seen = revealNear(draft.map, draft.seen, at, WAYPOINTS.revealRadius);
  pushLog(draft, MESSAGES.waypointLit(index + 1));
  pushEvent(draft, { kind: "waypoint", at: { x: at.x, y: at.y }, index });
}

/**
 * at から radius マス以内の通れるマスと、その隣の壁を既知にした新しい配列。
 * @param {DungeonMap} map
 * @param {readonly number[]} seen
 * @param {Point} at
 * @param {number} radius
 * @returns {number[]}
 */
function revealNear(map, seen, at, radius) {
  const next = seen.slice();
  for (let y = at.y - radius; y <= at.y + radius; y++) for (let x = at.x - radius; x <= at.x + radius; x++) {
    if (!isWalkable(map, { x, y })) continue;
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) next[(y + dy) * map.width + x + dx] = 1; // 外周は必ず壁なので、はみ出さない
  }
  return next;
}

/**
 * index 番目の道しるべへ飛べない理由。飛べるなら null。
 * @param {GameState} state
 * @param {number} index
 * @returns {string | null}
 */
export function warpBlocked(state, index) {
  const w = state.waypoints?.[index];
  if (!w || !w.lit) return MESSAGES.waypointUnlit;
  if (distance(w, state.player) === 0) return MESSAGES.waypointHere;
  const boss = bossFightBlocked(state);
  if (boss) return boss;
  if (state.player.ail.bind > 0) return MESSAGES.waypointBound;
  return visibleEnemies(state).length > 0 ? MESSAGES.waypointFoe : null;
}

/**
 * index 番目の道しるべへ、仲間ごと飛ぶ（warpBlocked が null のときだけ呼ぶ）。だれかが乗っていれば、そのすぐそばへ。draft を書き換える。
 * @param {GameState} draft
 * @param {number} index
 */
export function warpToWaypoint(draft, index) {
  const to = draft.waypoints?.[index] && freeCellNear(draft, draft.waypoints[index]);
  if (!to) return;
  const p = draft.player;
  pushEvent(draft, { kind: "effect", at: { x: p.x, y: p.y }, effect: "warp" });
  p.x = to.x;
  p.y = to.y;
  placeAlliesNearPlayer(draft);
  pushLog(draft, MESSAGES.waypointWarp(index + 1));
  pushEvent(draft, { kind: "effect", at: { x: p.x, y: p.y }, effect: "warp" });
}
