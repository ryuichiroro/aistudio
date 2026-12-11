// 自動プレイのシミュレーション（GD 4・6 章の調整の目安）。core だけを使い、シードを変えて N 回、1F からボスまで単純なボットに遊ばせる。
// 使い方: node apps/games/roguelike/scripts/simulate.js [N=200] [最初のシード=1]
// ボットは地図を知っている（育つまでは近い敵を倒し、それから中ボス・階段・ボスへ向かう）。回復・満腹のアイテムを使い、装備は空いている枠に着け、仲間は空きがあれば加える。
// 主人公のスキル（GD 21 章）は、HP が減ったら回復系、隣に敵がいれば攻撃系・ひるませるもの・能力アップを使う。6 つ埋まったら最初のスキルを忘れる。
import { DIRECTIONS, chebyshev, delta } from "@kit/grid";
import { findPath } from "@kit/pathfinding";
import { createGame, reduce } from "../src/core/reduce.js";
import { attackDir } from "../src/core/command.js";
import { canStep } from "../src/core/map.js";
import { isOccupied, stairsSealed } from "../src/core/units.js";
import { playerPower } from "../src/core/effective.js";
import { canSee } from "../src/core/vision.js";
import { itemById } from "../src/data/items.js";
import { skillById } from "../src/data/skills.js";
import { heroSkillTargets } from "../src/core/hero-skills.js";
import { speciesById } from "../src/data/monsters.js";
import { TILE } from "../src/data/dungeon.js";
import { FLOORS, RECRUIT } from "../src/data/rules.js";

/** @typedef {import("../src/core/reduce.js").GameState} GameState */
/** @typedef {import("../src/core/reduce.js").Action} Action */

/** 1 回の冒険の上限ターン（迷ったときの打ち切り） */
const TURN_LIMIT = 8000;
/** HP がこの割合を下回ったら回復を使う */
const HEAL_AT = 0.4;
/** 中ボスに挑む目安: 中ボスの Lv + これ以上 */
const READY_MARGIN = 1;
/** 満腹度がこれを下回ったら食べる */
const EAT_AT = 15;

/**
 * 1 手を決める。
 * @param {GameState} s
 * @returns {Action}
 */
function decide(s) {
  if (s.skillOffer) return { type: "learn", forget: 0 }; // 4 つ埋まっていたら最初のスキルを忘れる
  if (s.offer) return s.allies.length < RECRUIT.maxAllies ? { type: "recruit", accept: true } : { type: "recruit", accept: false };
  if (s.stairsPrompt) return stairsSealed(s) ? { type: "stay" } : { type: "descend" };
  const p = s.player;
  const find = (/** @type {string[]} */ effects) => s.inventory.findIndex((k) => effects.includes(itemById(k).effect));
  const heal = find(["heal", "healFull", "healParty"]);
  if (p.hp < playerPower(s).hp * HEAL_AT && heal >= 0) return { type: "use", index: heal };
  const food = find(["food"]);
  if (p.satiety < EAT_AT && food >= 0) return { type: "use", index: food };
  const skill = heroSkill(s);
  if (skill) return skill;
  const gear = s.inventory.findIndex((k) => { const it = itemById(k); return it.effect === "equip" && it.slot && !p.equipment[it.slot]; });
  if (gear >= 0) return { type: "equip", index: gear, target: "player" };
  for (const m of s.monsters) {
    const dir = attackDir(s, m.id);
    if (dir) return { type: "move", dir };
  }
  const near = s.monsters.filter((m) => chebyshev(m, p) <= 4 && canSee(s.map, p, m)).sort((a, b) => chebyshev(a, p) - chebyshev(b, p))[0];
  const goal = near ?? objective(s);
  if (!goal) return { type: "wait" };
  if (goal.x === p.x && goal.y === p.y) return { type: "descend" };
  return stepTo(s, goal);
}

/**
 * 使う主人公のスキル（なければ null）。
 * @param {GameState} s
 * @returns {Action | null}
 */
function heroSkill(s) {
  const p = s.player;
  const hurt = p.hp < playerPower(s).hp * HEAL_AT;
  const foe = s.monsters.find((m) => attackDir(s, m.id));
  for (let slot = 0; slot < p.skills.length; slot++) {
    const kind = skillById(p.skills[slot].id).kind;
    const dir = foe ? attackDir(s, foe.id) ?? undefined : undefined;
    const want = (hurt && (kind === "heal" || kind === "partyHeal")) || (foe && ["strike", "area", "daunt", "buff", "status", "ranged"].includes(kind));
    if (!want) continue;
    const targets = heroSkillTargets(s, slot, dir);
    if (targets && targets.length > 0) return { type: "skill", slot, dir };
  }
  return null;
}

/**
 * 向かう先: 階段（封印中は中ボス）、最後の階はボス。
 * @param {GameState} s
 */
function objective(s) {
  if (s.floor >= FLOORS.last) return s.monsters.find((m) => speciesById(m.species).boss) ?? null;
  const guard = s.monsters.find((m) => m.home);
  const others = s.monsters.filter((m) => !m.home);
  if (guard && s.player.level < guard.level + READY_MARGIN && others.length > 0) { // 育つまでは周りの敵を倒す
    return others.reduce((a, b) => (chebyshev(a, s.player) <= chebyshev(b, s.player) ? a : b));
  }
  if (guard) return guard;
  const i = s.map.tiles.indexOf(TILE.stairs);
  return { x: i % s.map.width, y: Math.floor(i / s.map.width) };
}

/**
 * goal へ 1 歩（駒のいるマスは避ける。goal は通れる）。経路がなければ足踏み。
 * @param {GameState} s
 * @param {{ x: number, y: number }} goal
 * @returns {Action}
 */
function stepTo(s, goal) {
  const path = findPath(s.player, goal, {
    canPass: (from, to) => canStep(s.map, from, to) && ((to.x === goal.x && to.y === goal.y) || !isOccupied(s, to) || s.allies.some((a) => a.x === to.x && a.y === to.y)),
  });
  if (!path || path.length === 0) return { type: "wait" };
  const d = DIRECTIONS.find((dir) => { const v = delta(dir); return v.x === path[0].x - s.player.x && v.y === path[0].y - s.player.y; });
  return d ? { type: "move", dir: d } : { type: "wait" };
}

/**
 * 1 回遊ぶ。
 * @param {number} seed
 */
function play(seed) {
  let s = createGame(seed);
  while (s.status === "playing" && s.turn < TURN_LIMIT) {
    const next = reduce(s, decide(s));
    s = next === s ? reduce(s, { type: "wait" }) : next;
  }

  return { floor: s.floor, cleared: s.status === "cleared", turns: s.turn, level: s.player.level, recruits: s.recruits, timeout: s.status === "playing" };
}

const n = Number(process.argv[2] ?? 200);
const first = Number(process.argv[3] ?? 1);
const results = Array.from({ length: n }, (_, i) => play(first + i));
const avg = (/** @type {(r: ReturnType<typeof play>) => number} */ f) => (results.reduce((sum, r) => sum + f(r), 0) / n).toFixed(2);
const byFloor = Array.from({ length: FLOORS.last }, (_, i) => results.filter((r) => r.floor === i + 1 && !r.cleared).length);
console.log(`simulate: ${n} 回（シード ${first}〜${first + n - 1}）`);
console.log(`  クリア率 ${((results.filter((r) => r.cleared).length / n) * 100).toFixed(1)}%　平均到達階 ${avg((r) => r.floor)}F　平均ターン ${avg((r) => r.turns)}　平均 Lv ${avg((r) => r.level)}　平均の仲間にした数 ${avg((r) => r.recruits)}`);
console.log(`  倒れた階: ${byFloor.map((c, i) => `${i + 1}F ${c}`).join(" / ")}　打ち切り ${results.filter((r) => r.timeout).length}`);
