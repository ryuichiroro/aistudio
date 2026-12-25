// 計測専用。主人公が押した敵を、何にぶつけたかを数える（GD 263 章。measure.js から使う）。events を見るだけ。
import { isStrongFoe } from "../src/core/monster.js";
import { speciesById } from "../src/data/monsters.js";

/** @typedef {import("../src/core/reduce.js").GameState} GameState */
/** wall・foe・ally はぶつけた先（どれか 1 つ）、mid・boss はそのうち、押したのが中ボス（ぬし専用モンスターも）・大ボスだった回数。slam は壁当てを持っていた回数 @typedef {{ wall: number, foe: number, ally: number, mid: number, boss: number, slam: number }} PushCount */

/** @returns {PushCount} */
export const pushCount = () => ({ wall: 0, foe: 0, ally: 0, mid: 0, boss: 0, slam: 0 });

/** 1 手の前後を見比べて c に書き足す @param {PushCount} c @param {GameState} before @param {GameState} s */
export function recordPush(c, before, s) {
  if (s.turn === before.turn) return;
  for (const e of s.events) {
    if (e.kind !== "crash" || !e.into) continue;
    c[e.into]++;
    if (before.player.passives?.includes("slam")) c.slam++;
    const m = before.monsters.find((o) => o.id === e.unit);
    if (m && isStrongFoe(m)) c[speciesById(m.species).boss ? "boss" : "mid"]++;
  }
}
