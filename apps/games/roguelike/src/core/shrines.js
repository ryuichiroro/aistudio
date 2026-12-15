// 探索で手に入るパッシブ（GD 158 章）: 階に「授けの石」を置き、主人公が乗るとパッシブを 3 つの候補から 1 つ選ぶ。数はダンジョンごとの平均（data/passives.js）。
import { TILE } from "../data/dungeon.js";
import { PASSIVE_FINDS, SHRINE_TEXT, passivesPerFloor } from "../data/passives.js";
import { pushEvent, pushLog } from "./log.js";
import { tileAt } from "./map.js";
import { startChoice } from "./level-choice.js";

/** @typedef {import("./reduce.js").GameState} GameState */
/** @typedef {import("./dungeon.js").DungeonMap} DungeonMap */
/** @typedef {import("./dungeon.js").Room} Room */
/** @typedef {import("@kit/rng").Rng} Rng */
/** @typedef {import("@kit/grid").Point} Point */

/**
 * 階に置く数: 平均 avg の整数部分と、端数の確率で 1 つ（平均がちょうど avg になる）。
 * @param {Rng} rng
 * @param {number} avg
 * @returns {number}
 */
export function shrineCount(rng, avg) {
  const whole = Math.floor(avg);
  return whole + (rng.chance(avg - whole) ? 1 : 0);
}

/**
 * skip 以外の部屋の空いた床（taken と重ならない）に、今のダンジョンの平均どおりの数だけ置く。部屋はなるべく別々に。
 * @param {Rng} rng
 * @param {DungeonMap} map
 * @param {number} floor
 * @param {readonly (Room | null)[]} skip 置かない部屋（始まりの部屋と大物の部屋）
 * @param {readonly Point[]} taken
 * @returns {Point[]}
 */
export function placeShrines(rng, map, floor, skip, taken) {
  const n = shrineCount(rng, passivesPerFloor(/** @type {keyof typeof PASSIVE_FINDS.dungeons} */ (PASSIVE_FINDS.current), floor));
  const rooms = map.rooms.filter((r) => !skip.some((s) => s && s.x === r.x && s.y === r.y));
  /** @type {Point[]} */
  const out = [];
  for (let i = 0; i < n && rooms.length > 0; i++) {
    const r = rooms.length > 1 ? rooms.splice(rng.int(0, rooms.length - 1), 1)[0] : rooms[0];
    /** @type {Point[]} */
    const cells = [];
    for (let y = r.y; y < r.y + r.h; y++) for (let x = r.x; x < r.x + r.w; x++) {
      if (tileAt(map, { x, y }) === TILE.floor && ![...taken, ...out].some((t) => t.x === x && t.y === y)) cells.push({ x, y });
    }
    if (cells.length > 0) out.push(rng.pick(cells));
  }
  return out;
}

/**
 * 主人公が乗った授けの石に触れる: 石は消え、パッシブの選択（3 つの候補）を出す。レベルアップの選択が出ていれば、その後に続ける。
 * 重ねられるパッシブが残っていなければ、ログだけ出して消える。draft を書き換える。
 * @param {GameState} draft
 * @param {Rng} rng
 */
export function touchShrine(draft, rng) {
  const at = draft.shrines?.find((c) => c.x === draft.player.x && c.y === draft.player.y);
  if (!at) return;
  draft.shrines = draft.shrines?.filter((c) => c !== at);
  const before = draft.levelChoice;
  startChoice(draft, rng, PASSIVE_FINDS.level);
  pushEvent(draft, { kind: "effect", at: { x: at.x, y: at.y }, effect: "boost" });
  pushLog(draft, before || draft.levelChoice ? SHRINE_TEXT.touched : SHRINE_TEXT.empty);
}
