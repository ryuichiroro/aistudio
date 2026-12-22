// 1 階の敵ごとに、Lv1 の主人公と仲間が 1 ターンで受ける最大のダメージ。式を写さず、core の攻撃と技の処理に「必ず当たり、振れ幅が最大」の乱数を渡して求める。
import { enemyAttack } from "../src/core/actions.js";
import { addBuff } from "../src/core/buffs.js";
import { createRng } from "@kit/rng";
import { copyState } from "../src/core/copy.js";
import { allyPower, playerPower } from "../src/core/effective.js";
import { allyFromOffer } from "../src/core/allies.js";
import { createMidBoss, createMonster, enemyHpRate, floorScale, foePower, monsterStats, speciesForFloor } from "../src/core/monster.js";
import { createGame } from "../src/core/new-game.js";
import { useSkill } from "../src/core/skill-ai.js";
import { uniformIvs } from "../src/core/stats.js";
import { uniqueMidBoss } from "../src/data/midbosses.js";
import { DOUBLE_ACTION_RATIO, IV_RANGE, SPAWN } from "../src/data/rules.js";
import { LEARNSETS, skillById } from "../src/data/skills.js";

/** @typedef {import("../src/data/dungeons.js").DungeonId} DungeonId */
/** @typedef {import("../src/core/monster.js").Monster} Monster */
/** @typedef {{ damage: number, by: string[], twice: boolean }} Threat by は使った技の名前（ふつうの攻撃は「攻撃」）、twice は 1 ターンに 2 回行動するか */

/** 必ず当たり、かわせず、振れ幅は最大 */
const WORST = /** @type {import("@kit/rng").Rng} */ (/** @type {unknown} */ ({ float: () => 0.999999, chance: (/** @type {number} */ p) => p >= 0.5, int: (/** @type {number} */ _, /** @type {number} */ max) => max, pick: (/** @type {unknown[]} */ l) => l[0], shuffle: (/** @type {unknown[]} */ l) => l, getState: () => 0 }));

/** ダメージを数え切るための HP（倒れると途中で止まるため） */
const DEEP = 9999;

/** 計測に使う Lv1 の仲間: 1 階に出る種族を個体値 8 で並べたときの、HP と防御の真ん中に近い 1 体 @param {import("../src/core/reduce.js").GameState} state */
export function typicalAlly(state) {
  const all = speciesForFloor(1).map((species) => allyFromOffer(state, { species, level: 1, ivs: uniformIvs(8), shiny: false, x: 0, y: 0, skills: [] }));
  const mid = (/** @type {"hp" | "def"} */ k) => all.map((a) => allyPower(a)[k]).sort((a, b) => a - b)[Math.floor(all.length / 2)];
  const [hp, def] = [mid("hp"), mid("def")];
  const gap = (/** @type {typeof all[number]} */ a) => Math.abs(allyPower(a).hp - hp) + 2 * Math.abs(allyPower(a).def - def);
  return all.reduce((a, b) => (gap(b) < gap(a) ? b : a));
}

/**
 * species が 1 ターンに与える最大のダメージ（個体値は最大、Lv は 1 階で出る上限）。1 ターンに 2 回動けるなら 2 回分。能力アップの技を持てるなら、使ったあとの値。
 * @param {string} species
 * @param {"player" | "ally"} target
 * @param {DungeonId} [dungeon]
 * @returns {Threat}
 */
export function worstTurn(species, target, dungeon = "normal") {
  const state = createGame(1, { dungeon });
  const ally = typicalAlly(state);
  state.allies = [ally];
  const foe = strongest(state, species);
  Object.assign(foe, { x: state.player.x + 1, y: state.player.y });
  Object.assign(ally, { x: foe.x + 1, y: foe.y });
  state.monsters = [foe];
  const twice = monsterStats(foe).spd >= playerPower(state).spd * DOUBLE_ACTION_RATIO;
  powerUp(foe);
  const one = (/** @type {number | null} */ slot) => {
    const draft = copyState(state);
    const m = draft.monsters[0];
    const t = target === "player" ? draft.player : draft.allies[0];
    t.hp = DEEP;
    if (slot === null) enemyAttack(draft, WORST, m, t);
    else useSkill(draft, WORST, m, { slot, targets: [t] }, true);
    return DEEP - t.hp;
  };
  const hits = [{ by: "攻撃", damage: one(null) }, ...foe.skills.flatMap((s, i) => (skillById(s.id).power && ["strike", "ranged", "area"].includes(skillById(s.id).kind) ? [{ by: skillById(s.id).name, damage: one(i) }] : []))].sort((a, b) => b.damage - a.damage);
  // 技には間があるので、同じ技は続けて使えない。ふつうの攻撃は続けられる
  const second = hits[0].by === "攻撃" ? hits[0] : hits[1];
  const used = twice ? [hits[0], second] : [hits[0]];
  return { damage: used.reduce((n, h) => n + h.damage, 0), by: used.map((h) => h.by), twice };
}

/** Lv1 の主人公と、計測に使う仲間の最大 HP と防御 @param {DungeonId} [dungeon] */
export function targets(dungeon = "normal") {
  const state = createGame(1, { dungeon });
  const ally = typicalAlly(state);
  return { player: playerPower(state), ally: { species: ally.species, ...allyPower(ally) } };
}

/**
 * 1 階でいちばん強く出た species（個体値は最大、Lv は出る上限、覚えられる技を全部持つ）。
 * @param {import("../src/core/reduce.js").GameState} state 1 階の冒険
 * @param {string} species
 * @returns {import("../src/core/monster.js").Monster}
 */
function strongest(state, species) {
  const spec = { id: 900, species, x: 0, y: 0 };
  const level = 1 + SPAWN.levelSpread;
  const m = uniqueMidBoss(species) ? createMidBoss(createRng(1), { ...spec, floor: 1 })
    : createMonster(createRng(1), { ...spec, level, scale: floorScale(1), hpRate: enemyHpRate(1), power: foePower(1) });
  m.ivs = uniformIvs(IV_RANGE.max);
  const learn = LEARNSETS[species]?.learn ?? [];
  const lowest = Math.min(...learn.map((c) => c.level));
  // 覚えられる Lv に届かなくても、いちばん低い技は 1 つ持って出る（SKILL_RULES.minAtSpawn）
  if (!LEARNSETS[species]?.fixed) m.skills = learn.filter((c) => c.level <= Math.max(level, lowest)).map((c) => ({ id: c.id, cd: 0 }));
  return m;
}

/** 攻撃の上がる技を持っていれば、使ったあとの状態にする @param {import("../src/core/monster.js").Monster} m */
function powerUp(m) {
  const buff = m.skills.map((s) => skillById(s.id)).find((s) => s.kind === "buff" && (s.buff?.atk ?? 1) > 1);
  if (buff?.buff) addBuff(m, { ...buff.buff, turns: buff.turns ?? 1 });
}
