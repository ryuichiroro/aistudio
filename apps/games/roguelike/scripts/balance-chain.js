// 技つなぎ（GD 265 章）を、自動プレイがどれだけ続けたかを数える（measure.js から使う）。state を見るだけで、ゲームは変えない。
import { canSee } from "../src/core/vision.js";

/** @typedef {import("../src/core/reduce.js").GameState} GameState */
/** パッシブを持っている間だけ数える。n2・n3・n4 は 2 回目・3 回目・4 回目以降の技の数、fight は敵が見えていたターン、on はそのうちバフが付いていたターン @typedef {{ n2: number, n3: number, n4: number, fight: number, on: number }} ChainCount */

/** @returns {ChainCount} */
export const chainTally = () => ({ n2: 0, n3: 0, n4: 0, fight: 0, on: 0 });

/** 1 手の前後を見比べて c に書き足す @param {ChainCount} c @param {GameState} before @param {GameState} s */
export function recordChain(c, before, s) {
  if (s.turn === before.turn || !before.player.passives?.includes("chain")) return;
  const { flow } = s.player;
  if (flow?.turn === before.turn && (flow.n ?? 1) >= 2) c[flow.n === 2 ? "n2" : flow.n === 3 ? "n3" : "n4"]++;
  if (!before.monsters.some((m) => !m.disguised && !m.under && canSee(before.map, before.player, m))) return;
  c.fight++;
  if (before.player.link) c.on++;
}
