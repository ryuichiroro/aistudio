// 演出と効果音の時刻（GD 46 章）: そのターンの事実ごとに、始まりと当たる時刻を決める。DOM を使わない。fx.js と sound-cues.js が同じ値を使う。
import { chebyshev } from "@kit/grid";
import { FX } from "../data/fx.js";
import { SKILL_FX } from "../data/skill-fx.js";
import { skillById } from "../data/skills.js";

/** @typedef {import("../core/log.js").GameEvent} GameEvent */
/** @typedef {import("@kit/grid").Point} Point */
/** @typedef {{ start: number, hit: number }} EventTime ターンの初めからのミリ秒。hit は当たる・着く時刻（飛ばないものは踏み込みの半分） */

/** @param {Point} from @param {Point} to @returns {number} 飛ぶ時間 */
export const flightMs = (from, to) => chebyshev(from, to) * SKILL_FX.shot.perCell;

/**
 * 離れた相手へ飛ばすスキルの事実なら true（遠距離スキルの攻撃と、2 マス以上離れた相手への状態異常）。
 * @param {GameEvent} e
 * @returns {e is Extract<GameEvent, { kind: "attack" | "effect" }> & { from: Point, skill: string }}
 */
export function isShot(e) {
  if (e.kind === "attack") return e.skill !== undefined && skillById(e.skill).kind === "ranged" && !skillById(e.skill).leap; // 飛び込む技は、飛ぶものを出さない
  return e.kind === "effect" && e.skill !== undefined && e.from !== undefined && chebyshev(e.from, e.at) > 1;
}

/**
 * 事実を FX.stagger ずつずらして並べ、飛んでいる間はあとの事実を待たせる。投げたアイテムの当たりは、飛んだ距離に合わせる（貫く矢は手前から順に当たる）。
 * @param {readonly GameEvent[]} events
 * @returns {EventTime[]}
 */
export function eventTimes(events) {
  let lag = 0;
  /** @type {{ from: Point, full: number } | null} 飛んでいる（投げた）アイテム */
  let thrown = null;
  /** @type {number | null} 毒のダメージの時刻（全員いっしょに出す） */
  let venom = null;
  return events.map((e, i) => {
    if (thrown && (e.kind === "attack" || e.kind === "skill")) { lag += thrown.full; thrown = null; } // ここからは次の者の行動
    if (e.kind === "venom") { // ほかの出来事のあとに、全員いっしょに（GD 121 章）
      if (venom === null) {
        lag += FX.venom.delay; // 毒で倒れる演出は、数字のあと（GD 122 章）
        venom = i * FX.stagger + lag + (thrown?.full ?? 0);
      }
      return { start: venom, hit: venom };
    }
    if (e.kind === "damage" && e.again) lag += FX.again.delay; // 2 発目は 1 発目と見分けられるまで待つ（GD 80 章）
    const start = i * FX.stagger + lag + (thrown ? Math.min(thrown.full, "at" in e ? flightMs(thrown.from, e.at) : thrown.full) : 0);
    if (e.kind === "throw") {
      thrown = { from: e.from, full: flightMs(e.from, e.to) };
      return { start, hit: start + thrown.full };
    }
    if (!isShot(e)) return { start, hit: start + FX.lunge.duration / 2 };
    const flight = flightMs(e.from, e.kind === "attack" ? e.to : e.at);
    lag += flight;
    return { start, hit: start + flight };
  });
}
