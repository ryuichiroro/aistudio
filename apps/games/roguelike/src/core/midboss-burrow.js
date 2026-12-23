// 潜る中ボス（アシモグリ。GD 34・127 章）: 潜る、浮かぶマスの予告、飛び出しの一撃。midboss-styles.js から呼ぶ。描くのは ui/midboss-marks.js。
import { MIDBOSS } from "../data/rules.js";
import { MIDBOSS_TEXT } from "../data/midbosses.js";
import { enemyAttack } from "./actions.js";
import { around, centerOf, distance, sizeOf } from "./body.js";
import { pushEvent, pushLog } from "./log.js";
import { isWalkable } from "./map.js";
import { unitName } from "./unit-name.js";
import { canStand } from "./units.js";

/** @typedef {import("./reduce.js").GameState} GameState */
/** @typedef {import("./reduce.js").Player} Player */
/** @typedef {import("./monster.js").Monster} Monster */
/** @typedef {import("./monster.js").Ally} Ally */
/** @typedef {import("@kit/rng").Rng} Rng */
/** @typedef {import("@kit/grid").Point} Point */

/**
 * 予告中の飛び出しの一撃が当たるマス（浮かぶマスと、そのまわり 1 マスの床）。予告していなければ空。
 * @param {GameState} state
 * @param {Monster} m
 * @returns {Point[]}
 */
export function riseCells(state, m) {
  if (!m.rise) return [];
  const size = sizeOf(m);
  /** @type {Point[]} */
  const cells = [];
  for (let y = m.rise.y - 1; y <= m.rise.y + size; y++) for (let x = m.rise.x - 1; x <= m.rise.x + size; x++) {
    if (isWalkable(state.map, { x, y })) cells.push({ x, y });
  }
  return cells;
}

/**
 * 潜る中ボスの 1 ターン: 地上で up ターン動いたら down ターン潜る。浮かぶ前のターンに、浮かぶマス（いちばん近い相手の隣）と一撃の当たるマスを予告し、
 * 次のターンに予告したマスにいる相手だけを power 倍で打つ。浮かぶマスがふさがれていれば、元の場所か相手のそばに出る（一撃は予告どおり）。予告できなかったら、打たずに出る。
 * @param {GameState} draft
 * @param {Rng} rng
 * @param {Monster} m
 * @param {import("../data/midbosses.js").UniqueMidBoss} u
 * @param {(Player | Ally)[]} foes
 * @returns {boolean} 行動を使ったか
 */
export function burrowTurn(draft, rng, m, u, foes) {
  if (!m.under) {
    m.charge = (m.charge ?? 0) + 1;
    if (m.charge < (u.up ?? 1)) return false;
    m.charge = 0;
    m.under = u.down ?? 1;
    pushLog(draft, MIDBOSS_TEXT.dive(unitName(draft, m)));
    pushEvent(draft, { kind: "effect", at: centerOf(m), effect: "warp" });
    return true;
  }
  const spots = () => {
    const target = foes.slice().sort((a, b) => distance(a, m) - distance(b, m))[0];
    return around(target, sizeOf(m)).filter((p) => canStand(draft, m, p) && distance(p, m.home ?? m) <= MIDBOSS.leash + 2);
  };
  m.under -= 1;
  if (m.under === 1) {
    const spot = spots()[0];
    if (spot) {
      m.rise = spot;
      pushLog(draft, MIDBOSS_TEXT.rumble);
      pushEvent(draft, { kind: "omen", cells: riseCells(draft, m) });
    }
  }
  if (m.under > 0) return true;
  const hit = riseCells(draft, m);
  const at = [...(m.rise ? [m.rise] : []), { x: m.x, y: m.y }, ...spots()].find((p) => canStand(draft, m, p));
  delete m.under;
  delete m.rise;
  if (at) { m.x = at.x; m.y = at.y; }
  pushLog(draft, MIDBOSS_TEXT.rise(unitName(draft, m)));
  pushEvent(draft, { kind: "effect", at: centerOf(m), effect: "warp" });
  for (const f of foes) if (hit.some((c) => c.x === f.x && c.y === f.y)) powerAttack(draft, rng, m, f, u.power ?? 1);
  return true;
}

/**
 * 攻撃 × power の一撃（能力アップを一時的に重ねて、ふつうの攻撃で当てる）。
 * @param {GameState} draft
 * @param {Rng} rng
 * @param {Monster} m
 * @param {Player | Ally} target
 * @param {number} power
 */
export function powerAttack(draft, rng, m, target, power) {
  const buff = m.buff;
  m.buff = { atk: (buff?.atk ?? 1) * power, def: buff?.def ?? 1, turns: 1 };
  enemyAttack(draft, rng, m, target);
  m.buff = buff;
}
