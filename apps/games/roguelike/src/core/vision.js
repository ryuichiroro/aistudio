// 視界と既知マップ（GD 4 章）。部屋の中は部屋全体（周りの壁まで）、通路では周囲 1 マス。壁の裏は見えない。
import { computeFov } from "@kit/fov";
import { chebyshev, fromIndex, inBounds, toIndex } from "@kit/grid";
import { VISION } from "../data/rules.js";
import { canReach, cellsOf, inCells } from "./body.js";
import { isSeeThrough, isWalkable } from "./map.js";
import { speciesById } from "../data/monsters.js";
import { bossInfo } from "../data/bosses.js";
import { talentAmount } from "./talents.js";

/** @typedef {import("./dungeon.js").DungeonMap} DungeonMap */
/** @typedef {import("./dungeon.js").Room} Room */
/** @typedef {import("@kit/grid").Point} Point */

/**
 * p を内側に含む部屋。通路や壁なら null。
 * @param {DungeonMap} map
 * @param {Point} p
 * @returns {Room | null}
 */
export function roomAt(map, p) {
  return map.rooms.find((r) => p.x >= r.x && p.x < r.x + r.w && p.y >= r.y && p.y < r.y + r.h) ?? null;
}

/**
 * 雑魚が出たり、うろついて向かったりする部屋: 中ボスと大ボスの部屋を除く（GD 153 章）。ほかに部屋がなければ全部。
 * @param {{ map: DungeonMap, midRoom?: Room | null, bossRoom?: Room | null }} state
 * @returns {Room[]}
 */
export function roamRooms({ map, midRoom, bossRoom }) {
  const rooms = map.rooms.filter((r) => ![midRoom, bossRoom].some((b) => b && b.x === r.x && b.y === r.y));
  return rooms.length > 0 ? rooms : map.rooms;
}

/**
 * 見える範囲の外枠（部屋なら壁を含む矩形、通路なら周囲 radius マス）。
 * @param {DungeonMap} map
 * @param {Point} origin
 */
function sightBox(map, origin) {
  const room = roomAt(map, origin);
  const r = VISION.corridorRadius;
  return room
    ? { x0: room.x - 1, y0: room.y - 1, x1: room.x + room.w, y1: room.y + room.h }
    : { x0: origin.x - r, y0: origin.y - r, x1: origin.x + r, y1: origin.y + r };
}

/**
 * origin から見えるマスの添字（行優先）。limit があれば origin からその歩数（チェビシェフ）までに限る（暗い部屋・鱗粉。GD 33 章）。
 * @param {DungeonMap} map
 * @param {Point} origin
 * @param {number} [limit]
 * @returns {number[]}
 */
export function visibleIndices(map, origin, limit) {
  const box = sightBox(map, origin);
  /** @param {Point} p */
  const inBox = (p) => p.x >= box.x0 && p.x <= box.x1 && p.y >= box.y0 && p.y <= box.y1;
  const radius = Math.max(box.x1 - box.x0, box.y1 - box.y0) * 1.5;
  return computeFov(origin, radius, (p) => inBox(p) && isSeeThrough(map, p))
    .filter((p) => inBox(p) && inBounds(p, map.width, map.height) && (limit === undefined || chebyshev(p, origin) <= limit))
    .map((p) => toIndex(p, map.width));
}

/**
 * from から to が見えるか（大物は、体のどこかのマスどうしが見えればよい）。
 * @param {DungeonMap} map
 * @param {import("./body.js").Body} from
 * @param {import("./body.js").Body} to
 * @param {number} [limit] 見える歩数の上限（visibleIndices と同じ）
 * @returns {boolean}
 */
export function canSee(map, from, to, limit) {
  const targets = cellsOf(to);
  return cellsOf(from).some((p) => {
    const b = sightBox(map, p);
    return targets.some((q) => q.x >= b.x0 && q.x <= b.x1 && q.y >= b.y0 && q.y <= b.y1) // 外枠の外なら、視線を調べるまでもない
      && inCells(new Set(visibleIndices(map, p, limit)), to, map.width);
  });
}

/**
 * 主人公の視界の上限（GD 33 章）: ボス部屋にいて、大ボスが暗くする（sight がある）ときだけ。暗闇のボスは灯った燭台 1 つごとに +1。ほかは undefined（上限なし）。
 * @typedef {{ map: DungeonMap, player: Point, bossRoom?: Room | null, monsters: readonly { species: string }[], candles: readonly { lit: boolean }[], allies?: readonly Pick<import("./monster.js").Ally, "x" | "y" | "size" | "species" | "hp">[] }} SightState
 */

/** 視界制限のある大ボス部屋で、燭台と隊列先頭の明かりを反映する。
 * @param {SightState} state
 * @returns {number | undefined}
 */
export function sightLimit(state) {
  const room = state.bossRoom;
  if (!room || roomAt({ ...state.map, rooms: [room] }, state.player) === null) return undefined;
  const boss = state.monsters.find((m) => speciesById(m.species).boss);
  const info = boss && bossInfo(boss.species);
  if (!info?.sight) return undefined;
  if (info.style !== "dark") return info.sight;
  const lead = state.allies?.[0];
  const light = lead && lead.hp > 0 && canReach(state.map, lead, state.player) ? talentAmount(lead, "formationLight") : 0;
  return info.sight + state.candles.filter((c) => c.lit).length + light;
}

/** 知っている所をたどる向き（上下左右） */
const SIDES = Object.freeze([[0, -1], [1, 0], [0, 1], [-1, 0]]);

/**
 * 通路にいるとき、知っている床をたどって VISION.knownSteps 歩までのマスと、その周りの知っているマス（GD 76 章。歩いた道は曲がり角の先まで見える）。
 * @param {DungeonMap} map
 * @param {readonly number[]} seen
 * @param {Point} origin
 * @returns {Set<number>}
 */
function knownAround(map, seen, origin) {
  const start = { x: origin.x, y: origin.y };
  const reached = new Set([toIndex(start, map.width)]);
  /** @type {Set<number>} */
  const found = new Set();
  let edge = [start];
  for (let step = 0; step <= VISION.knownSteps && edge.length > 0; step++) {
    /** @type {Point[]} */
    const next = [];
    for (const p of edge) {
      for (let y = p.y - 1; y <= p.y + 1; y++) for (let x = p.x - 1; x <= p.x + 1; x++) {
        const i = toIndex({ x, y }, map.width);
        if (inBounds({ x, y }, map.width, map.height) && seen[i] === 1) found.add(i);
      }
      for (const [dx, dy] of SIDES) {
        const q = { x: p.x + dx, y: p.y + dy };
        const i = toIndex(q, map.width);
        if (!inBounds(q, map.width, map.height) || seen[i] !== 1 || reached.has(i) || !isWalkable(map, q)) continue;
        reached.add(i);
        next.push(q);
      }
    }
    edge = next;
  }
  return found;
}

/**
 * 通路の短い軸を幅とする。直交する一本道の交差点を除くため、隣の列と床が連続していることも確認する。
 * @param {DungeonMap} map
 * @param {Point} p
 */
function wideStrip(map, p) {
  /** @param {Point} q */
  const floor = q => isWalkable(map, q) && !roomAt(map, q);
  /** @param {number} dx @param {number} dy */
  function span(dx, dy) {
    let n = 0;
    while (floor({ x: p.x + dx * (n + 1), y: p.y + dy * (n + 1) })) n++;
    return n;
  }
  const left = span(-1, 0), right = span(1, 0);
  if (!left && !right) return null;
  const up = span(0, -1), down = span(0, 1);
  if (!up && !down) return null;
  if (![-1, 1].some(dx => (dx < 0 ? left : right) && [-1, 1].some(dy =>
    (dy < 0 ? up : down) && floor({ x: p.x + dx, y: p.y + dy })))) return null;
  return left + right < up + down
    ? { along: /** @type {const} */ ("y"), lo: p.x - left, hi: p.x + right }
    : { along: /** @type {const} */ ("x"), lo: p.y - up, hi: p.y + down };
}

/**
 * 広い通路では見通せる既知の奥行きだけ横幅を補う。手前に壁があればその先や角の裏を含めない。
 * @param {DungeonMap} map
 * @param {Point} p
 * @param {number[]} near
 * @param {Set<number>} known
 * @param {NonNullable<ReturnType<typeof wideStrip>>} strip
 */
function across(map, p, near, known, { along, lo, hi }) {
  /** @param {Point} q */
  function clear(q) {
    for (let y = Math.min(p.y, q.y); y <= Math.max(p.y, q.y); y++) {
      for (let x = Math.min(p.x, q.x); x <= Math.max(p.x, q.x); x++) {
        if ((x !== q.x || y !== q.y) && !isSeeThrough(map, { x, y })) return false;
      }
    }
    return true;
  }
  /** @type {Set<number>} */
  const visible = new Set();
  /** @type {Set<number>} */
  const depths = new Set();
  for (const i of [...near, ...known]) {
    const q = fromIndex(i, map.width);
    if (!clear(q)) continue;
    visible.add(i);
    if (isWalkable(map, q) && !roomAt(map, q)) depths.add(q[along]);
  }
  for (const d of depths) for (let w = lo; w <= hi; w++) {
    const q = along === "x" ? { x: d, y: w } : { x: w, y: d };
    if (isWalkable(map, q) && !roomAt(map, q) && clear(q)) visible.add(toIndex(q, map.width));
  }
  return [...visible];
}

/**
 * 主人公から見えるマスの添字（視界の上限込み）。通路では、知っている所の少し先まで見える（GD 76 章）。
 * @param {SightState & { seen: readonly number[] }} state
 * @returns {number[]}
 */
export function partyView(state) {
  const limit = sightLimit(state);
  const near = visibleIndices(state.map, state.player, limit);
  if (limit !== undefined || roomAt(state.map, state.player)) return near;
  const known = knownAround(state.map, state.seen, state.player);
  const strip = wideStrip(state.map, state.player);
  return strip ? across(state.map, state.player, near, known, strip) : [...new Set([...near, ...known])];
}

/**
 * 主人公から駒やマスが見えるか（partyView と同じ範囲。画面に見えている相手をスキルで狙えるように）。
 * @param {Parameters<typeof partyView>[0]} state
 * @returns {(to: import("./body.js").Body) => boolean}
 */
export function heroSight(state) {
  const seen = new Set(partyView(state));
  return (to) => inCells(seen, to, state.map.width);
}

/**
 * 面の案内やヒントを知らせてよいか: 主人公から大ボス・中ボス m が見えるか（heroSight と同じ範囲。暗い部屋の中では、暗さで隠れていても見えているものとして扱う。GD 255 章）。
 * @param {Parameters<typeof partyView>[0]} state
 * @param {import("./body.js").Body} m
 * @returns {boolean}
 */
export function bossInView(state, m) {
  return heroSight({ ...state, bossRoom: null })(m);
}

/**
 * m がこのターンに、見えない所から見える所へ戻ったか。before はターンの初めの state。
 * @param {Parameters<typeof partyView>[0]} state
 * @param {{ id: number } & import("./body.js").Body} m
 * @param {import("./reduce.js").GameState} before
 * @returns {boolean}
 */
export function cameIntoView(state, m, before) {
  const was = before.monsters.find((x) => x.id === m.id);
  return bossInView(state, m) && !(was && bossInView(before, was));
}

/**
 * 既知マップに origin から見えるマスを足した新しい配列（1 = 見たことがある）。変わらなければ同じ配列を返す。
 * @param {readonly number[]} seen
 * @param {DungeonMap} map
 * @param {Point} origin
 * @param {number} [limit] 見える歩数の上限
 * @returns {number[]}
 */
export function revealFrom(seen, map, origin, limit) {
  const near = visibleIndices(map, origin, limit);
  const strip = limit === undefined && !roomAt(map, origin) && wideStrip(map, origin);
  const view = strip ? across(map, origin, near, knownAround(map, seen, origin), strip) : near;
  const fresh = view.filter((i) => seen[i] !== 1);
  if (fresh.length === 0) return /** @type {number[]} */ (seen);
  const next = seen.slice();
  for (const i of fresh) next[i] = 1;
  return next;
}
