// 使う相手（自分か仲間 1 体）を選ぶ画面の中身（GD 45 章）。DOM を使わない。
import { bagItemAt } from "../core/footing.js";
import { itemById } from "../data/items.js";
import { skillById } from "../data/skills.js";
import { PLAY_TEXT } from "../data/play-text.js";
import { TEXT } from "../data/view.js";
import { unitPower } from "../core/effective.js";
import { heroSkillTargets } from "../core/hero-skills.js";
import { monsterName } from "../core/monster.js";

/** @typedef {import("../core/reduce.js").GameState} GameState */
/** @typedef {{ type: "use", index: number } | { type: "skill", slot: number }} GivePick 相手を選んでいる持ち物の位置か、主人公のスキルの枠 */
/** @typedef {{ target: "player" | number, label: string, disabled: boolean }} GiveOption disabled はスキルが届かない仲間 */

/**
 * 相手を選ぶ画面の見出しと選択肢（自分 → 仲間の並び順。HP つき）。持ち物・スキルがなければ null。
 * @param {GameState} state
 * @param {GivePick} pick
 * @returns {{ title: string, options: GiveOption[] } | null}
 */
export function giveView(state, pick) {
  const id = pick.type === "use" ? bagItemAt(state, pick.index) : state.player.skills[pick.slot]?.id;
  if (id === undefined) return null;
  const hp = (/** @type {import("../core/skill-ai.js").Unit} */ u) => TEXT.sheetHp(u.hp, unitPower(state, u).hp);
  return {
    title: PLAY_TEXT.giveWho(pick.type === "use" ? itemById(id).name : skillById(id).name),
    options: [
      { target: "player", label: PLAY_TEXT.giveOption(TEXT.equipSelf, hp(state.player)), disabled: false },
      ...state.allies.map((a) => {
        const far = pick.type === "skill" && (heroSkillTargets(state, pick.slot, undefined, a.id) ?? []).length === 0;
        return { target: a.id, label: PLAY_TEXT.giveOption(monsterName(a), far ? PLAY_TEXT.giveFar : hp(a)), disabled: far };
      }),
    ],
  };
}
