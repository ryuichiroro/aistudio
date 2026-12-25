// 炎上の燃え移り（GD 262 章）: 爆炎と、パッシブ「燃え広がり」が、隣の敵へ炎上を移す。数値は data/skills.js の detonate と data/hero-synergy.js の SYNERGY_RULES。
import { SYNERGY_RULES, SYNERGY_TEXT } from "../data/hero-synergy.js";
import { centerOf, distance } from "./body.js";
import { wardsAilments } from "./gear-effects.js";
import { pushEvent, pushLog } from "./log.js";
import { aimable } from "./midboss-guard.js";
import { addAilment, burnStage } from "./skills.js";

/** @typedef {import("./reduce.js").GameState} GameState */
/** @typedef {import("./monster.js").Monster} Monster */

/**
 * m の隣の敵を炎上させる（m は倒れていてもよい）。狙えない敵と防ぐ敵には移らず、同じ敵へは 1 ターンに 1 回だけ。
 * @param {GameState} draft
 * @param {Monster} m 火元
 * @param {string} source 技かパッシブの id
 * @param {number} [up] 上がる段階
 */
export function kindleNear(draft, m, source, up = SYNERGY_RULES.wildfireUp) {
  const lit = draft.monsters.filter((o) => o !== m && distance(o, m) <= 1 && aimable(o) && !wardsAilments(o) && o.litTurn !== draft.turn);
  catchFire(draft, lit, source, up);
}

/**
 * foes に炎上を移す（防ぐ敵は除く）。このターンは、燃え広がりなどでもう段階が上がらない。
 * @param {GameState} draft
 * @param {readonly Monster[]} foes
 * @param {string} source 技かパッシブの id
 * @param {number} up 上がる段階
 * @param {number} [turns] 続くターン数（省けばふつうの炎上と同じ）
 */
export function catchFire(draft, foes, source, up, turns) {
  const lit = foes.filter((o) => !wardsAilments(o));
  for (const o of lit) {
    addAilment(o, "burn", 0, source, up, turns);
    o.litTurn = draft.turn;
    pushEvent(draft, { kind: "effect", at: centerOf(o), effect: "burn", stage: burnStage(o), unit: o.id });
  }
  if (lit.length > 0) pushLog(draft, SYNERGY_TEXT.kindled);
}
