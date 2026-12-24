// 使う相手（自分か仲間 1 体）を選ぶ画面の中身（GD 45 章）。DOM を使わない。
import { bagItemAt } from "../core/footing.js";
import { itemById } from "../data/items.js";
import { skillById } from "../data/skills.js";
import { PLAY_TEXT } from "../data/play-text.js";
import { TEXT } from "../data/view.js";
import { unitPower } from "../core/effective.js";
import { heroSkillTargets, skillPicksFoe } from "../core/hero-skills.js";
import { inciteFoes } from "../core/quarry.js";
import { chainFoes } from "../core/hero-arts.js";
import { ART_TEXT } from "../data/hero-arts.js";
import { centerOf, distance } from "../core/body.js";
import { HERO_KIT_TEXT } from "../data/heroes.js";
import { monsterName } from "../core/monster.js";
import { unitName } from "../core/unit-name.js";
import { currentChoice } from "../core/choices.js";
import { handOverBlock, wearerOf } from "../core/equipment.js";

/** @typedef {import("../core/reduce.js").GameState} GameState */
/** @typedef {{ type: "use", index: number } | { type: "skill", slot: number } | { type: "art" }} GivePick 相手を選んでいる持ち物の位置か、主人公のスキルの枠か、大技 */
/** @typedef {{ target: "player" | number, label: string, disabled: boolean }} GiveOption disabled はスキルが届かない仲間 */

/**
 * 相手を選ぶ画面の見出しと選択肢（自分 → 仲間の並び順。HP つき。場所を入れ替える技では仲間だけ、けしかける技では指せる敵だけ）。持ち物・スキルがなければ null。
 * @param {GameState} state
 * @param {GivePick} pick
 * @returns {{ title: string, options: GiveOption[] } | null}
 */
export function giveView(state, pick) {
  if (pick.type === "art") return { title: ART_TEXT.who, options: foeOptions(state, chainFoes(state)) };
  const id = pick.type === "use" ? bagItemAt(state, pick.index) : state.player.skills[pick.slot]?.id;
  if (id === undefined) return null;
  const hp = (/** @type {import("../core/skill-ai.js").Unit} */ u) => TEXT.sheetHp(u.hp, unitPower(state, u).hp);
  if (pick.type === "skill" && skillPicksFoe(id)) {
    return { title: HERO_KIT_TEXT.inciteWho, options: foeOptions(state, inciteFoes(state, skillById(id).range ?? 1)) };
  }
  return {
    title: PLAY_TEXT.giveWho(pick.type === "use" ? itemById(id).name : skillById(id).name),
    options: [
      ...(pick.type === "skill" && skillById(id).kind === "swap" ? [] : [{ target: /** @type {const} */ ("player"), label: PLAY_TEXT.giveOption(TEXT.equipSelf, hp(state.player)), disabled: false }]),
      ...state.allies.map((a) => {
        const far = pick.type === "skill" && (heroSkillTargets(state, pick.slot, undefined, a.id) ?? []).length === 0;
        return { target: a.id, label: PLAY_TEXT.giveOption(monsterName(a), far ? PLAY_TEXT.giveFar : hp(a)), disabled: far };
      }),
    ],
  };
}

/** 敵 1 体ずつの選択肢（名前・向き・マス数・HP） @param {GameState} state @param {import("../core/monster.js").Monster[]} foes @returns {GiveOption[]} */
const foeOptions = (state, foes) => foes.map((m) => ({ target: m.id, label: HERO_KIT_TEXT.inciteOption(unitName(state, m), arrowTo(state.player, centerOf(m)), distance(state.player, m), TEXT.sheetHp(m.hp, unitPower(state, m).hp)), disabled: false }));

/** from から to への、いちばん近い 8 方向の矢印 @param {import("@kit/grid").Point} from @param {import("@kit/grid").Point} to @returns {string} */
export function arrowTo(from, to) {
  const turn = Math.round(Math.atan2(to.x - from.x, from.y - to.y) / (Math.PI / 4));
  return HERO_KIT_TEXT.arrows[(turn + 8) % 8];
}

/** ステータスの装備欄に「渡す」を出すか（相手がいて、先に答える選択がない） @param {GameState} state @returns {boolean} */
export const canHand = (state) => state.allies.length > 0 && currentChoice(state) === null;

/**
 * 着けている装備を渡す相手を選ぶ画面の中身（GD 244 章）: 今の持ち主を除いた、自分 → 仲間の並び順。渡せなければ null。
 * @param {GameState} state
 * @param {import("../core/equipment.js").Wearer} from 今の持ち主
 * @param {import("../core/equipment.js").EquipSlot} slot
 * @returns {{ title: string, kind: string, options: (GiveOption & { reason: string | null })[] } | null} reason は選べない理由
 */
export function handView(state, from, slot) {
  const kind = wearerOf(state, from)?.equipment[slot];
  if (!kind || !canHand(state)) return null;
  const all = [{ target: /** @type {"player" | number} */ ("player"), label: TEXT.equipSelf }, ...state.allies.map((a) => ({ target: a.id, label: monsterName(a) }))];
  return {
    title: TEXT.handWho(itemById(kind).name), kind,
    options: all.filter((o) => o.target !== from).map((o) => {
      const block = handOverBlock(state, from, slot, o.target);
      return { ...o, disabled: block !== null, reason: block === "item" || block === "back" ? TEXT.handBlocks[block] : null };
    }),
  };
}
