// 自動プレイの押す技（GD 263 章）: 突き飛ばしと風きり刃は、使う前の表示で何かにぶつかると分かる向きがあれば、それを優先する。
import { DIRECTIONS } from "@kit/grid";
import { distance } from "../src/core/body.js";
import { skillReach } from "../src/core/skill-choice.js";
import { HERO_SYNERGY } from "../src/data/hero-synergy.js";
import { skillById } from "../src/data/skills.js";

/** @typedef {import("../src/core/reduce.js").GameState} GameState */

/** ぶつける相手の好み（大きいほど先）。壁当てがなければ、どれも足止めだけなので差はない */
const GAIN = Object.freeze({ foe: 3, ally: 2, wall: 1 });

/** @param {GameState} s @returns {import("../src/core/reduce.js").Action | null} ぶつかる向きがなければ null */
export function slamSkill(s) {
  /** @type {{ slot: number, dir: import("@kit/grid").Dir, gain: number } | null} */
  let best = null;
  for (const [slot, { id, cd }] of s.player.skills.entries()) {
    if (cd > 0 || !HERO_SYNERGY[id]?.push || !s.monsters.some((m) => distance(m, s.player) <= (skillById(id).range ?? 1))) continue;
    for (const dir of DIRECTIONS) {
      for (const { foe, into } of skillReach(s, slot, dir).pushes ?? []) {
        if (!into || foe.dormant || foe.locked || foe.mask === "smile") continue; // 眠っている敵は起こさない
        if (!best || GAIN[into] > best.gain) best = { slot, dir, gain: GAIN[into] };
      }
    }
  }
  return best && { type: "skill", slot: best.slot, dir: best.dir };
}
