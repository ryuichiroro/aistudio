// 群れの鼓動（GD 249.5）: 自分と仲間の最大 HP を、駒ごとの印 unit.beat で一時的に増やす。最大 HP の倍率は playerPower と allyPower だけが掛ける（beatHp）。印を外すときは、必ず endBeat で HP も割合のまま戻す。

/** 最大 HP の倍率と、残りのターン数 @typedef {Readonly<{ rate: number, turns: number }>} Beat */
/** @typedef {{ hp: number, beat?: Beat }} Beating */

/** 今の最大 HP の倍率（印がなければ 1） @param {object} unit @returns {number} */
export const beatRate = (unit) => /** @type {Partial<Beating>} */ (unit).beat?.rate ?? 1;

/**
 * 印のある駒の最大 HP を増やした能力値（なければ同じ物）。
 * @template {{ hp: number }} T
 * @param {T} stats
 * @param {object} unit
 * @returns {T}
 */
export function beatHp(stats, unit) {
  const rate = beatRate(unit);
  return rate === 1 ? stats : { ...stats, hp: Math.floor(stats.hp * rate) };
}

/** 印を付け、今の HP も増やす。もう印があれば、ターンだけ戻す @param {Beating} unit @param {number} rate @param {number} turns */
export function startBeat(unit, rate, turns) {
  if (unit.beat) { unit.beat = { ...unit.beat, turns }; return; }
  unit.beat = { rate, turns };
  unit.hp = Math.floor(unit.hp * rate);
}

/** 印を外し、HP を割合のまま戻す。生きていれば 1 は残す @param {Beating} unit */
export function endBeat(unit) {
  if (!unit.beat) return;
  if (unit.hp > 0) unit.hp = Math.max(1, Math.floor(unit.hp / unit.beat.rate));
  delete unit.beat;
}

/**
 * ターンの終わりに残りを 1 減らし、切れたら戻す。冒険が終わっていれば、すぐ戻す。
 * @param {import("./reduce.js").GameState} draft
 * @returns {boolean} 今切れた者がいるか
 */
export function tickBeat(draft) {
  let ended = false;
  for (const unit of /** @type {Beating[]} */ ([draft.player, ...draft.allies])) {
    if (!unit.beat) continue;
    if (unit.beat.turns > 1 && draft.status === "playing") { unit.beat = { ...unit.beat, turns: unit.beat.turns - 1 }; continue; }
    endBeat(unit);
    ended = true;
  }
  return ended;
}
