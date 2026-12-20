// 合成の画面の相手選び（GD 176 章）: 候補の並びと、選べるか。DOM を使わない。
import { FUSE_TEXT } from "../data/fuse.js";
import { fuseGain, materialOf } from "../core/fuse.js";
import { monsterName } from "../core/monster.js";
import { rankOf } from "../core/stats.js";

/** @typedef {import("../core/reduce.js").GameState} GameState */
/** 開いている合成の画面。base・material の決まっていないほうを先に選ぶ。base が "offer" なら入れ替えで迎える（GD 177 章） @typedef {{ base: import("../core/fuse.js").Material | null, material: import("../core/fuse.js").Material | null, plan: import("../core/fuse.js").FusePlan | null }} FuseView */

/**
 * 相手の候補（並び順に番号キーで選べる）。強くする側か素材の、まだ決まっていないほうを仲間から選ぶ。
 * @param {GameState} state
 * @param {FuseView} view
 * @returns {{ id: number, label: string, disabled: boolean }[]}
 */
export function fuseOptions(state, view) {
  const base = state.allies.find((a) => a.id === view.base);
  const material = view.material === null ? null : materialOf(state, view.material);
  return state.allies.filter((a) => a.id !== view.base).flatMap((a) => {
    const pair = base ? { to: base, from: a } : material ? { to: a, from: material } : null;
    if (!pair) return [];
    const gain = fuseGain(pair.to, pair.from, state.fuseUp);
    return [{ id: a.id, label: FUSE_TEXT.option(monsterName(a), a.level, rankOf(a.ivs), gain, pair.to.fuse ?? 0), disabled: gain === 0 }];
  });
}
