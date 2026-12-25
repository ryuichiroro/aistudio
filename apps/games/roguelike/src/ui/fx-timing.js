// 演出と効果音の時刻（GD 46 章）: そのターンの事実ごとに、始まりと当たる時刻を決める。DOM を使わない。fx.js と sound-cues.js が同じ値を使う。
import { chebyshev } from "@kit/grid";
import { FX } from "../data/fx.js";
import { SKILL_FX } from "../data/skill-fx.js";
import { skillById } from "../data/skills.js";
import { artShow } from "./art-timing.js";

/** @typedef {import("../core/log.js").GameEvent} GameEvent */
/** @typedef {import("@kit/grid").Point} Point */
/** @typedef {{ start: number, hit: number }} EventTime ターンの初めからのミリ秒。hit は当たる・着く時刻（飛ばないものは踏み込みの半分） */

/** 窓を待たせる演出か。階の名前や警告のような文字だけの知らせは含めず、大技の名前の帯は含める（GD 256 章） @param {import("./fx-types.js").Effect} effect @returns {boolean} */
export const isAct = (effect) => effect.kind !== "banner" || effect.band !== undefined;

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
 * 事実ごとの時刻。大技（GD 249.7）を使ったターンは、大技の分を art-timing.js の時刻にし、ほかの者の行動は大技の演出が終わってから始める。
 * @param {readonly GameEvent[]} events
 * @returns {EventTime[]}
 */
export function eventTimes(events) {
  const show = artShow(events);
  if (!show) return turnTimes(events);
  const rest = turnTimes(events.slice(show.end)).map(({ start, hit }) => ({ start: start + show.total, hit: hit + show.total }));
  return [...turnTimes(events.slice(0, show.cast)), ...show.times, ...rest];
}

/**
 * 事実を FX.stagger ずつずらして並べ、飛んでいる間はあとの事実を待たせる。投げたアイテムの当たりは、飛んだ距離に合わせる（貫く矢は手前から順に当たる）。
 * @param {readonly GameEvent[]} events
 * @returns {EventTime[]}
 */
function turnTimes(events) {
  let lag = 0;
  /** @type {{ from: Point, full: number } | null} 飛んでいる（投げた）アイテム */
  let thrown = null;
  /** @type {number | null} 毒のダメージの時刻（全員いっしょに出す） */
  let venom = null;
  let poisoned = false;
  // 同じ攻撃の別の対象は並列。連撃は対象ごとの順番を維持する。
  /** @type {Map<string|number,number>} */
  const rounds = new Map();
  /** @type {Map<string|number,number>} */
  const impacts = new Map();
  let group = "", origin = 0, pending = 0, beat = 0;
  return events.map((e) => {
    if (e.kind === "defeat" && impacts.has(e.id)) {
      const hit = Math.max(FX.lunge.duration / 2, impacts.get(e.id) ?? 0);
      return { start: hit - FX.lunge.duration / 2, hit };
    }
    if (e.kind === "attack") {
      const key = String(e.attacker) + "/" + (e.skill ?? "");
      if (group !== key) {
        group = key;
        rounds.clear();
        origin = Math.max(beat * FX.stagger + lag + (thrown?.full ?? 0), pending);
        thrown = null;
      }
      const count = rounds.get(e.target) ?? 0;
      rounds.set(e.target, count + 1);
      const flight = isShot(e) ? flightMs(e.from, e.to) : 0;
      const start = origin + count * (FX.stagger + flight);
      const hit = start + (flight || FX.lunge.duration / 2);
      impacts.set(e.target, hit);
      pending = Math.max(pending, start + flight + FX.stagger);
      return { start, hit };
    }
    if (e.kind === "defeat" && venom !== null) return { start: venom, hit: venom + FX.lunge.duration / 2 };
    if (group) {
      lag = pending;
      beat = 0;
      group = "";
      impacts.clear();
    }
    const i = beat++;
    if (thrown && e.kind === "skill") { lag += thrown.full; thrown = null; } // ここからは次の者の行動
    if (e.kind === "venom") { // ほかの出来事のあとに、全員いっしょに（GD 121 章）
      if (venom === null) {
        lag += FX.venom.delay; // 毒で倒れる演出は、数字のあと（GD 122 章）
        venom = i * FX.stagger + lag + (thrown?.full ?? 0);
      }
      else if (e.burn && poisoned) { venom += FX.venom.burnAfter; lag += FX.venom.burnAfter; } // 炎上の数字は、毒の数字に重ならないようにあとから（GD 262 章）
      poisoned = !e.burn;
      return { start: venom, hit: venom };
    }
    if (e.kind === "damage" && e.again) lag += FX.again.delay; // 2 発目は 1 発目と見分けられるまで待つ（GD 80 章）
    const start = i * FX.stagger + lag + (thrown ? Math.min(thrown.full, "at" in e ? flightMs(thrown.from, e.at) : thrown.full) : 0);
    if (e.kind === "throw") {
      thrown = { from: e.from, full: flightMs(e.from, e.to) };
      return { start, hit: start + thrown.full };
    }
    if (!isShot(e)) return { start, hit: start + FX.lunge.duration / 2 };
    const flight = flightMs(e.from, e.at);
    lag += flight;
    return { start, hit: start + flight };
  });
}
