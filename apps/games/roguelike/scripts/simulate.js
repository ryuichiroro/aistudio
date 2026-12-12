// 自動プレイのシミュレーション（GD 4・6 章の調整の目安）。core だけを使い、シードを変えて N 回、1F からボスまで単純なボットに遊ばせる。
// 使い方: node apps/games/roguelike/scripts/simulate.js [N=200] [最初のシード=1] [boss（ボス戦だけを各ボス N 回） [Lv]]
// ボットは地図を知っている（育つまでは近い敵を倒し、それから中ボス・階段・ボスへ向かう。燭台があれば先に灯し、大ボスの予告したマスからはよける）。回復・満腹のアイテムを使い、装備は空いている枠に着け、仲間は空きがあれば加える。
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
import { BOSS_CHOICES } from "../src/data/bosses.js";
import { TILE } from "../src/data/dungeon.js";
import { FLOORS, RECRUIT } from "../src/data/rules.js";
import { isFrontal } from "../src/core/midboss-guard.js";

/** @typedef {import("../src/core/reduce.js").GameState} GameState */
/** @typedef {import("../src/core/reduce.js").Action} Action */

/** 1 回の冒険の上限ターン（迷ったときの打ち切り） */
const TURN_LIMIT = 8000;
/** 進み（階・倒した数・中ボスと大ボスの HP と関門）がこのターン数変わらなければ、膠着として打ち切る */
const STALL_TURNS = 300;
/** HP がこの割合を下回ったら回復を使う */
const HEAL_AT = 0.4;
/** 中ボスに挑む目安: 中ボスの Lv + これ以上 */
const READY_MARGIN = 1;
/** 満腹度がこれを下回ったら食べる */
const EAT_AT = 15;
/** ボス戦だけのモード（引数の 3 つ目が boss）で始める Lv（5F に着くころの目安） */
const BOSS_TRIAL_LEVEL = 9;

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
  const dodge = dodgeOmen(s);
  if (dodge) return dodge;
  const skill = heroSkill(s);
  if (skill) return skill;
  const gear = s.inventory.findIndex((k) => { const it = itemById(k); return it.effect === "equip" && it.slot && !p.equipment[it.slot]; });
  if (gear >= 0) return { type: "equip", index: gear, target: "player" };
  const hittable = (/** @type {GameState["monsters"][number]} */ m) => !m.shade && !m.disguised && !m.under && !m.locked && !m.aloft && !isFrontal(m, p); // 人が見分けるもの（影・鏡の正面・土の中）は打たない
  for (const m of s.monsters) {
    const dir = hittable(m) ? attackDir(s, m.id) : null;
    if (dir) return { type: "attack", dir };
  }
  const near = s.monsters.filter((m) => hittable(m) && chebyshev(m, p) <= 4 && canSee(s.map, p, m)).sort((a, b) => chebyshev(a, p) - chebyshev(b, p))[0];
  const target = gimmick(s) ?? near ?? objective(s);
  const goal = target && "facing" in target && target.facing ? flank(s, target) : target;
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
  const foe = s.monsters.find((m) => !m.shade && !m.under && !m.locked && !m.aloft && attackDir(s, m.id));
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
 * 大ボスのギミックを解く先（羽根・近くの卵・守りが固いときや暗いときの燭台）。なければ null。
 * @param {GameState} s
 */
function gimmick(s) {
  const boss = s.monsters.find((m) => speciesById(m.species).boss);
  if (!boss || !s.bossMet) return null;
  const dist = (/** @type {{ x: number, y: number }} */ q) => chebyshev(q, s.player);
  const marks = (s.marks ?? []).filter((k) => k.kind === "feather" || (k.kind === "egg" && dist(k) <= 3)).sort((a, b) => dist(a) - dist(b));
  if (marks.length > 0) return marks[0];
  if (boss.locked && boss.armor !== undefined && !boss.omen && s.bossRoom) { // 鎧のボスが固まったら、離れて突進を誘う
    const r = s.bossRoom;
    /** @type {{ x: number, y: number }[]} */
    const cells = [];
    for (let y = r.y; y < r.y + r.h; y++) for (let x = r.x; x < r.x + r.w; x++) if (!isOccupied(s, { x, y })) cells.push({ x, y });
    return cells.sort((a, b) => chebyshev(b, boss) - chebyshev(a, boss))[0] ?? null;
  }
  return s.candles.filter((c) => !c.lit).sort((a, b) => dist(a) - dist(b))[0] ?? null;
}

/**
 * 向かう先: 階段（封印中は中ボス）、最後の階はボス。
 * @param {GameState} s
 */
function objective(s) {
  const candle = s.candles.filter((c) => !c.lit).sort((a, b) => chebyshev(a, s.player) - chebyshev(b, s.player))[0];
  if (candle) return candle; // 燭台のボスは先に燭台を灯す
  const mark = (s.marks ?? []).filter((k) => k.kind === "feather" || (k.kind === "egg" && chebyshev(k, s.player) <= 3)).sort((a, b) => chebyshev(a, s.player) - chebyshev(b, s.player))[0];
  if (mark) return mark; // 大ボスの羽根は砕き、近くの卵はつぶす
  if (s.floor >= FLOORS.last) return s.monsters.find((m) => speciesById(m.species).boss) ?? null;
  const guard = s.monsters.find((m) => m.home);
  const others = s.monsters.filter((m) => !m.home && !m.shade); // 影は倒せないので狙わない
  if (guard && s.player.level < guard.level + READY_MARGIN && others.length > 0) { // 育つまでは周りの敵を倒す
    return others.reduce((a, b) => (chebyshev(a, s.player) <= chebyshev(b, s.player) ? a : b));
  }
  if (guard) return guard;
  const i = s.map.tiles.indexOf(TILE.stairs);
  return { x: i % s.map.width, y: Math.floor(i / s.map.width) };
}

/**
 * 鏡の中ボスの横か後ろの空いたマス（なければ中ボス）。
 * @param {GameState} s
 * @param {GameState["monsters"][number]} m
 */
function flank(s, m) {
  const cells = DIRECTIONS.map((d) => ({ x: m.x + delta(d).x, y: m.y + delta(d).y })).filter((q) => !isFrontal(m, q) && canStep(s.map, m, q) && (!isOccupied(s, q) || (q.x === s.player.x && q.y === s.player.y)));
  return cells.sort((a, b) => chebyshev(a, s.player) - chebyshev(b, s.player))[0] ?? m;
}

/**
 * 大ボスが予告したマスに立っていたら、予告の外の空いた隣へよける（なければ null）。
 * @param {GameState} s
 * @returns {Action | null}
 */
function dodgeOmen(s) {
  const cells = s.monsters.flatMap((m) => m.omen?.cells ?? []);
  const inOmen = (/** @type {{ x: number, y: number }} */ q) => cells.some((c) => c.x === q.x && c.y === q.y);
  if (!inOmen(s.player)) return null;
  const dir = DIRECTIONS.find((d) => { const v = delta(d); const q = { x: s.player.x + v.x, y: s.player.y + v.y }; return canStep(s.map, s.player, q) && !isOccupied(s, q) && !inOmen(q); });
  return dir ? { type: "move", dir } : null;
}

/**
 * goal へ 1 歩（駒のいるマスは避ける。goal は通れる）。駒を避けた経路がなければ駒を無視した経路、それもなければ足踏み。
 * @param {GameState} s
 * @param {{ x: number, y: number }} goal
 * @returns {Action}
 */
function stepTo(s, goal) {
  const path = findPath(s.player, goal, {
    canPass: (from, to) => canStep(s.map, from, to) && ((to.x === goal.x && to.y === goal.y) || !isOccupied(s, to) || s.allies.some((a) => a.x === to.x && a.y === to.y)),
  }) ?? findPath(s.player, goal, { canPass: (from, to) => canStep(s.map, from, to) }); // 通路を敵にふさがれていたら、駒を無視した道で進む（敵のマスへは攻撃になる）
  if (!path || path.length === 0) return { type: "wait" };
  const d = DIRECTIONS.find((dir) => { const v = delta(dir); return v.x === path[0].x - s.player.x && v.y === path[0].y - s.player.y; });
  if (!d) return { type: "wait" };
  const foe = s.monsters.some((m) => m.x === path[0].x && m.y === path[0].y && !m.disguised);
  return foe ? { type: "attack", dir: d } : { type: "move", dir: d, bump: false }; // 標準の設定と同じく、移動では攻撃しない（GD 35.4）
}

/**
 * 1 回遊ぶ。
 * @param {number} seed
 * @param {Parameters<typeof createGame>[1]} [start] ボス戦だけのモードの始め方
 */
function play(seed, start) {
  let s = createGame(seed, start);
  let boss = "";
  /** @type {Record<number, string>} */
  const mids = {};
  let mark = "";
  let since = 0;
  while (s.status === "playing" && s.turn < TURN_LIMIT && s.turn - since < STALL_TURNS) {
    const next = reduce(s, decide(s));
    s = next === s ? reduce(s, { type: "wait" }) : next;
    const key = [s.floor, s.kills, ...s.monsters.filter((m) => m.home || speciesById(m.species).boss).map((m) => `${m.hp}/${m.gate ?? 0}`)].join(",");
    if (key !== mark) { mark = key; since = s.turn; }
    const mid = s.monsters.find((m) => m.home);
    if (mid && !mids[s.floor]) mids[s.floor] = mid.species;
    if (!boss && s.floor >= FLOORS.last) boss = s.monsters.find((m) => speciesById(m.species).boss)?.species ?? "";
  }

  const foe = s.monsters.find((m) => speciesById(m.species).boss || m.home);
  return { seed, stuck: foe ? speciesById(foe.species).name : "", boss, mid: mids[s.floor] ?? "", floor: s.floor, cleared: s.status === "cleared", turns: s.turn, level: s.player.level, recruits: s.recruits, timeout: s.status === "playing" };
}

const n = Number(process.argv[2] ?? 200);
const first = Number(process.argv[3] ?? 1);
if (process.argv[4] === "boss") { // ボス戦だけ: 各ボスを n 回、ボス部屋の入口から Lv（引数の 4 つ目。既定は BOSS_TRIAL_LEVEL）で
  const level = Number(process.argv[5] ?? BOSS_TRIAL_LEVEL);
  console.log(`simulate boss: 各 ${n} 回（シード ${first}〜${first + n - 1}、Lv ${level}）`);
  for (const id of BOSS_CHOICES) {
    const runs = Array.from({ length: n }, (_, i) => play(first + i, { startFloor: FLOORS.last, startLevel: level, nearBoss: true, boss: id }));
    const won = runs.filter((r) => r.cleared);
    const stuck = runs.filter((r) => r.timeout).map((r) => r.seed);
    console.log(`  ${speciesById(id).name}: 勝率 ${((won.length / n) * 100).toFixed(1)}%　倒すまでの平均ターン ${won.length ? (won.reduce((t, r) => t + r.turns, 0) / won.length).toFixed(1) : "-"}　打ち切り ${stuck.length}${stuck.length ? `（シード ${stuck.join(" ")}）` : ""}`);
  }
  process.exit(0);
}
const results = Array.from({ length: n }, (_, i) => play(first + i));
const avg = (/** @type {(r: ReturnType<typeof play>) => number} */ f) => (results.reduce((sum, r) => sum + f(r), 0) / n).toFixed(2);
const byFloor = Array.from({ length: FLOORS.last }, (_, i) => results.filter((r) => r.floor === i + 1 && !r.cleared).length);
console.log(`simulate: ${n} 回（シード ${first}〜${first + n - 1}）`);
console.log(`  クリア率 ${((results.filter((r) => r.cleared).length / n) * 100).toFixed(1)}%　平均到達階 ${avg((r) => r.floor)}F　平均ターン ${avg((r) => r.turns)}　平均 Lv ${avg((r) => r.level)}　平均の仲間にした数 ${avg((r) => r.recruits)}`);
console.log(`  倒れた階: ${byFloor.map((c, i) => `${i + 1}F ${c}`).join(" / ")}　打ち切り ${results.filter((r) => r.timeout).length}`);
const byBoss = BOSS_CHOICES.map((id) => { const met = results.filter((r) => r.boss === id); return `${speciesById(id).name} ${met.filter((r) => r.cleared).length}/${met.length}`; });
console.log(`  ボス別の勝ち（5F に着いた回のうち）: ${byBoss.join(" / ")}`);
const mids = [...new Set(results.map((r) => r.mid).filter((id) => id))];
console.log(`  中ボス別の倒れた数（その階で倒れた・打ち切り）: ${mids.map((id) => `${speciesById(id).name} ${results.filter((r) => r.mid === id && !r.cleared).length}${results.some((r) => r.mid === id && r.timeout) ? `（打ち切り ${results.filter((r) => r.mid === id && r.timeout).length}）` : ""}`).join(" / ")}`);
const stuck = results.filter((r) => r.timeout);
if (stuck.length > 0) console.log(`  打ち切りのシード: ${stuck.map((r) => `${r.seed}（${r.floor}F ${r.stuck || "相手なし"}）`).join(" / ")}`);
