// 大技の時刻（GD 249.7）: そのターンの事実から、大技の一撃ごとの時刻と全体の長さを決める。DOM を使わない。画面（art-show.js）と音（sound-cues.js）が同じ値を使う。
import { ART_LOOKS, ART_TIME } from "../data/art-fx.js";
import { FX } from "../data/fx.js";

/** @typedef {import("../core/log.js").GameEvent} GameEvent */
/** @typedef {import("./fx-timing.js").EventTime} EventTime */
/**
 * 大技 1 回分。cast は大技の事実の番目、end は大技に続く事実の終わり（この前まで）、owned は大技の演出と音が受け持つ事実、hits は一撃（攻撃がなければ波）ごとの時刻、
 * leads は決めより前の一撃の時刻（同時に何体に当たっても 1 つ）、strike は決め（最後の一撃）の時刻、total は全体の長さ、times は cast から end までの事実の時刻
 * @typedef {{ skill: string, look: import("../data/art-fx.js").ArtLook, cast: number, end: number, owned: Set<number>, hits: number[], leads: number[], strike: number, total: number, times: EventTime[] }} ArtShow
 */

/** 大技の一撃に続いて起きること。ほかの者の行動は、この外の事実（skill や別の攻撃）から始まる */
const AFTER = ["defeat", "levelUp", "damage", "effect", "notice", "phase", "guard", "counter", "crash", "allyDanger"];

/** @param {readonly GameEvent[]} events @returns {ArtShow | null} 大技を使っていなければ null */
export function artShow(events) {
  const cast = events.findIndex((e) => e.kind === "skill" && e.unit === "player" && Object.hasOwn(ART_LOOKS, e.skill));
  const spell = events[cast];
  if (spell?.kind !== "skill") return null;
  const { skill } = spell;
  const look = ART_LOOKS[skill];
  let end = cast + 1;
  while (end < events.length) {
    const e = events[end];
    if (e.kind === "attack" ? e.skill !== skill : !AFTER.includes(e.kind)) break;
    end++;
  }
  const count = look.pulses ?? Math.max(1, events.slice(cast, end).filter((e) => e.kind === "attack").length);
  const every = count > 1 ? Math.min(look.every, (ART_TIME.lastBy - look.first) / (count - 1)) : 0;
  const hits = Array.from({ length: count }, (_, i) => look.first + i * every);
  const strike = hits[count - 1];
  const total = Math.min(ART_TIME.max, Math.max(ART_TIME.min, strike + ART_TIME.tail));
  const owned = new Set([cast]);
  const half = FX.lunge.duration / 2;
  let n = -1;
  const times = events.slice(cast, end).map((e, i) => {
    if (i === 0) return { start: 0, hit: 0 };
    if (e.kind === "attack") {
      owned.add(cast + i);
      n++;
      return { start: hits[n] - half, hit: hits[n] };
    }
    if (e.kind === "effect" && e.effect === "boost" && look.scene === "beat") owned.add(cast + i);
    const at = hits[Math.max(0, n)];
    if (e.kind === "defeat") return { start: at - half, hit: at };
    const start = e.kind === "damage" && e.again ? at + FX.again.delay - half : at;
    return { start, hit: start + half };
  });
  return { skill, look, cast, end, owned, hits, leads: hits.filter((at) => at < strike), strike, total, times };
}
