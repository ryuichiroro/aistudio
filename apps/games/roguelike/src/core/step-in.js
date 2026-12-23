// 踏み込んで斬る技（skill.stepIn。GD 249 章）の届き方と、歩く・踏み込むで新しいマスに入ったときの処理。
import { step } from "@kit/grid";
import { TILE } from "../data/dungeon.js";
import { FLOORS } from "../data/rules.js";
import { covers } from "./body.js";
import { noticeFoot, pickUpOnMove } from "./items.js";
import { canStep, tileAt } from "./map.js";
import { isOccupied } from "./units.js";
import { heroSight } from "./vision.js";

/** @typedef {import("./reduce.js").GameState} GameState */
/** @typedef {import("@kit/grid").Point} Point */

/**
 * dir へまっすぐ range マス以内の、最初の敵までの道。壁・壁の角・仲間・見えない駒があればそこまで。足止め中は隣だけ。
 * @param {GameState} state
 * @param {number} range
 * @param {import("@kit/grid").Dir} dir
 * @returns {{ foe: import("./monster.js").Monster | null, to: Point | null, cells: Point[] }} foe は斬る敵（いなければ null）、to は詰める先のマス（隣の敵なら null）、cells は届くマス
 */
export function stepInPath(state, range, dir) {
  const sees = heroSight(state);
  /** @type {Point[]} */
  const cells = [];
  let at = { x: state.player.x, y: state.player.y };
  for (let i = 0; i < (state.player.ail.bind > 0 ? 1 : range); i++) {
    const next = step(at, dir);
    if (!canStep(state.map, at, next)) break;
    const foe = state.monsters.find((m) => covers(m, next) && sees(m));
    if (foe) return { foe, to: i > 0 ? at : null, cells: [...cells, next] };
    if (isOccupied(state, next)) break;
    cells.push(next);
    at = next;
  }
  return { foe: null, to: null, cells };
}

/**
 * 主人公が to に入る: 足元のアイテムを拾い（pickup が false なら知らせるだけ）、階段なら確認を出す。床の印・道しるべ・宝箱・通った跡は、このあと playTurn が見る。
 * @param {GameState} draft
 * @param {Point} to
 * @param {boolean} [pickup]
 */
export function enterCell(draft, to, pickup = true) {
  draft.player.x = to.x;
  draft.player.y = to.y;
  if (pickup) pickUpOnMove(draft);
  else noticeFoot(draft);
  draft.stairsPrompt = tileAt(draft.map, to) === TILE.stairs && draft.floor < FLOORS.last;
}
