// 計測専用。状態異常「炎上」（GD 262 章）と毒が、どれだけかかり、どれだけ効いたかを数える（measure.js から使う）。state と events を見るだけ。
import { burnStage } from "../src/core/skills.js";
import { canSee } from "../src/core/vision.js";

/** @typedef {import("../src/core/reduce.js").GameState} GameState */
/** @typedef {import("../src/core/reduce.js").Action} Action */
/**
 * foeTurns は見えている敵の数を毎ターン足したもの、stages はそのうち炎上 +1・+2・+3 だった数、poisoned は毒だった数。
 * burn・poison は与えたダメージ、heroBurn・allyBurn は受けた炎上のダメージ、allyDowns は炎上で倒れた仲間の数。
 * held は一度でも持った技とパッシブの id、used は主人公が使った技の id → 回数、by は炎上か毒で主人公が倒れたときの原因
 * @typedef {{ foeTurns: number, stages: number[], poisoned: number, burn: number, poison: number, heroBurn: number, allyBurn: number, allyDowns: number, held: string[], used: Record<string, number>, by: "burn" | "poison" | null }} BurnCount
 */

/** @returns {BurnCount} */
export const burnCount = () => ({ foeTurns: 0, stages: [0, 0, 0], poisoned: 0, burn: 0, poison: 0, heroBurn: 0, allyBurn: 0, allyDowns: 0, held: [], used: {}, by: null });

/**
 * 1 手の前後を見比べて c に書き足す。
 * @param {BurnCount} c @param {GameState} before @param {GameState} s
 */
export function recordBurn(c, before, s) {
  for (const id of [...s.player.skills.map((k) => k.id), ...(s.player.passives ?? [])]) if (!c.held.includes(id)) c.held.push(id);
  if (s.turn === before.turn) return;
  for (const m of before.monsters) {
    if (m.disguised || m.under || m.shade || !canSee(before.map, before.player, m)) continue;
    const stage = burnStage(m);
    c.foeTurns++;
    if (stage > 0) c.stages[stage - 1]++;
    if (m.ail.poison > 0) c.poisoned++;
  }
  const party = new Set([...before.allies, ...s.allies].map((a) => a.id));
  for (const e of s.events) {
    if (e.kind === "skill" && e.unit === "player") c.used[e.skill] = (c.used[e.skill] ?? 0) + 1;
    if (e.kind === "allyDown" && e.cause?.how === "burn") c.allyDowns++;
    if (e.kind !== "venom") continue;
    if (e.unit === "player") { if (e.burn) c.heroBurn += e.amount; }
    else if (party.has(e.unit)) { if (e.burn) c.allyBurn += e.amount; }
    else if (e.burn) c.burn += e.amount;
    else c.poison += e.amount;
  }
  if (s.status !== "dead") return;
  const last = s.events.findLast((e) => (e.kind === "attack" && e.target === "player" && e.hit && e.damage > 0) || (e.kind === "venom" && e.unit === "player"));
  c.by = last?.kind === "venom" ? (last.burn ? "burn" : "poison") : null;
}
