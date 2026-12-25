// 自動プレイの頭脳（GD 4・6 章の調整の目安）。simulate.js と balance.js から使う。core だけを使い、地図は知っている前提。
// 近い敵を倒しながら、育ったら中ボス・階段・ボスへ向かう。燭台があれば先に灯し、大ボスの予告したマスからはよける。
// 主人公のスキル（GD 21 章）は、HP が減ったら回復系、隣に敵がいれば攻撃系・ひるませるもの・能力アップを使う。6 つ埋まったら最初のスキルを忘れる。
import { autoPlan, canApply } from "../src/core/allot.js";
import { dodgeOmen, keepOff } from "./bot-omen.js";
import { DIRECTIONS, delta } from "@kit/grid";
import { around, canReach, contact, covers, distance } from "../src/core/body.js";
import { distanceField, findPath } from "@kit/pathfinding";
import { attackDir } from "../src/core/command.js";
import { canStep } from "../src/core/map.js";
import { stepInPath } from "../src/core/step-in.js";
import { isOccupied, stairsSealed } from "../src/core/units.js";
import { galeShelter } from "../src/core/pillars.js";
import { allyPower, playerPower } from "../src/core/effective.js";
import { canAdd } from "../src/core/bag.js";
import { canSee } from "../src/core/vision.js";
import { itemById } from "../src/data/items.js";
import { LEARNSETS, skillById } from "../src/data/skills.js";
import { CLASSES, CLASS_RULES } from "../src/data/classes.js";
import { forgetSlots } from "../src/core/hero-kit.js";
import { heroSkillTargets } from "../src/core/hero-skills.js";
import { blastSkill } from "./bot-burn.js";
import { chainSkill } from "./bot-chain.js";
import { slamSkill } from "./bot-push.js";
import { inciteFoes } from "../src/core/quarry.js";
import { isStrongFoe } from "../src/core/monster.js";
import { speciesById } from "../src/data/monsters.js";
import { TILE } from "../src/data/dungeon.js";
import { FLOORS, INVENTORY_MAX, RECRUIT } from "../src/data/rules.js";
import { isFrontal } from "../src/core/midboss-guard.js";
import { artPick, artSkill, openArt } from "./bot-arts.js";
import { levelPick } from "./bot-level.js";
import { answerOffer, battleItem, quietItem, restAction, restSpot } from "./bot-items.js";

/** @typedef {import("../src/core/reduce.js").GameState} GameState */
/** @typedef {import("../src/core/reduce.js").Action} Action */
/**
 * 遊び方。healAt HP がこの割合を下回ったら回復、eatAt 満腹度がこれを下回ったら食べる、margin 中ボスに挑む目安（中ボスの Lv + これ以上）、
 * engage 見えている敵へ自分から向かう距離、loot アイテムを拾いに行く歩数（0 は行かない）、restBelow HP がこの割合を下回ったら敵のいない所で休む（0 は休まない）、
 * restSatiety 満腹度がこれ以下なら休まない、items アイテムと装備を人のように使うか、danger HP がこの割合を下回ったら攻撃アイテムを惜しまない
 * @typedef {Readonly<{ healAt: number, eatAt: number, margin: number, engage: number, loot: number, restBelow: number, restSatiety: number, items: boolean, danger: number }>} Style
 */

/** basic は simulate.js の昔からの遊び方（前の記録と比べるため変えない）。careful は慎重に進む（balance.js） @type {Readonly<Record<"basic" | "careful", Style>>} */
export const STYLES = Object.freeze({
  basic: Object.freeze({ healAt: 0.4, eatAt: 15, margin: 1, engage: 4, loot: 0, restBelow: 0, restSatiety: 0, items: false, danger: 0 }),
  careful: Object.freeze({ healAt: 0.5, eatAt: 30, margin: 1, engage: 4, loot: 200, restBelow: 0.7, restSatiety: 35, items: true, danger: 0.7 }),
});

/**
 * 仲間のクラス（GD 157 章）: 補助のスキルしか覚えない種族はサポート、防御の伸びが攻撃以上ならタンク、ほかはアタッカー。
 * @param {GameState} s
 * @param {number} id
 * @returns {number} CLASSES の番目
 */
function classPick(s, id) {
  const ally = s.allies.find((a) => a.id === id);
  if (!ally) return 0;
  const species = speciesById(ally.species);
  const learn = LEARNSETS[ally.species]?.learn ?? [];
  const role = learn.length > 0 && learn.every((c) => CLASS_RULES.supportKinds.includes(skillById(c.id).kind)) ? "support" : species.growth.def >= species.growth.atk ? "tank" : "attacker";
  return CLASSES.findIndex((c) => c.id === role);
}

/**
 * 1 手を決める。
 * @param {GameState} s
 * @param {Style} [style]
 * @param {string} [art] 必ず覚える大技の id（省けばシードで半々）
 * @param {string} [skill] レベルアップの候補に出たら必ず覚える技の id
 * @param {string} [passive] レベルアップか授けの石の候補に出たら必ず選ぶパッシブの id
 * @returns {Action}
 */
export function decide(s, style = STYLES.basic, art, skill, passive) {
  if (s.skillOffer) return { type: "learn", forget: s.skillOffer.who === "player" ? forgetSlots(s.player.skills)[0] : 0 }; // 埋まっていたら、忘れられる最初のスキルを忘れる
  if (s.allyPick) return { type: "allyPick", index: s.allyPick.kind === "class" ? classPick(s, s.allyPick.who) : 0 }; // スキルは 1 つ目の候補（GD 157 章）
  if (s.artChoice) return artPick(s, art);
  if (s.levelChoice) return { type: "choose", index: levelPick(s, s.levelChoice.options, skill, passive) };
  if (s.offer) return style.items ? answerOffer(s) : { type: "recruit", accept: s.allies.length < RECRUIT.maxAllies };
  const points = autoPlan(s.player);
  if (canApply(s.player, points)) return { type: "allot", points }; // 能力ポイントはおまかせで振る（GD 172 章）
  if (s.stairsPrompt) return stairsSealed(s) ? { type: "stay" } : { type: "descend" };
  const p = s.player;
  const find = (/** @type {string[]} */ effects) => s.inventory.findIndex((k) => effects.includes(itemById(k).effect));
  const heal = find(["heal", "healFull", "healParty", "snack"]);
  if (p.hp < playerPower(s).hp * style.healAt && heal >= 0) return { type: "use", index: heal };
  const food = find(["food", "snack"]);
  if (p.satiety < style.eatAt && food >= 0) return { type: "use", index: food };
  const dodge = dodgeOmen(s);
  if (dodge) return dodge;
  const blessing = style.items ? restAction(s) : null;
  if (blessing) return blessing;
  const item = style.items ? battleItem(s, style.danger) ?? quietItem(s) : null;
  if (item) return item;
  const act = artSkill(s) ?? openArt(s) ?? (s.monsters.some((m) => m.mask === "smile" && distance(m, p) <= 1) ? null : heroSkill(s, style)); // 笑いの面には技が通りにくい
  if (act) return act;
  const gear = style.items ? -1 : s.inventory.findIndex((k) => { const it = itemById(k); return it.effect === "equip" && it.slot && !p.equipment[it.slot]; });
  if (gear >= 0) return { type: "equip", index: gear, target: "player" };
  const hittable = (/** @type {GameState["monsters"][number]} */ m) => !m.shade && !m.disguised && !m.under && !m.locked && !m.aloft && !isFrontal(m, p); // 人が見分けるもの（影・鏡の正面・土の中）は打たない
  for (const m of s.monsters) {
    const dir = hittable(m) ? attackDir(s, m.id) : null;
    if (dir) return { type: "attack", dir };
  }
  const near = s.monsters.filter((m) => hittable(m) && distance(m, p) <= style.engage && canSee(s.map, p, m)).sort((a, b) => distance(a, p) - distance(b, p))[0];
  if (!near && style.restBelow > 0 && shouldRest(s, style) && !(style.items && restSpot(s))) return { type: "wait" };
  const target = gimmick(s) ?? near ?? (style.items ? restSpot(s) : null) ?? loot(s, style) ?? objective(s, style);
  const goal = target && "facing" in target && target.facing ? flank(s, target) : target;
  if (!goal) return { type: "wait" };
  if (goal.x === p.x && goal.y === p.y) return s.bossMet ? { type: "wait" } : { type: "descend" };
  return keepOff(s, stepTo(s, goal));
}

/** 自分の隣にも敵がいるとき、仲間の代わりに前へ出る HP の割合 */
const SWAP_HP = 0.7;

/**
 * HP が減っていて、敵が見えず、満腹度に余裕があれば休む。
 * @param {GameState} s
 * @param {Style} style
 */
function shouldRest(s, style) {
  const p = s.player;
  if (p.satiety <= style.restSatiety || p.hp >= playerPower(s).hp * style.restBelow) return false;
  return !s.monsters.some((m) => !m.disguised && !m.under && canSee(s.map, p, m));
}

/**
 * 拾いに行く床のアイテム・宝箱・授けの石（歩数 style.loot 以内でいちばん近いもの。持てないものは、まだ見ていない所だけを見て回る）。なければ null。
 * @param {GameState} s
 * @param {Style} style
 */
function loot(s, style) {
  if (style.loot <= 0 || (s.bossRoom && s.bossMet)) return null;
  const { width, height } = s.map;
  const shrines = s.shrines ?? []; // 授けの石はいつも取りに行く（GD 158 章）
  const wanted = [...s.items, ...(s.chests ?? []), ...shrines].filter((it) => (shrines.includes(it) || ("kind" in it ? canAdd(s, it.kind) : s.inventory.length < INVENTORY_MAX) || s.seen[it.y * width + it.x] !== 1));
  if (wanted.length === 0) return null;
  const cells = new Set(wanted.map((it) => it.y * width + it.x));
  const dist = distanceField(s.player, { width, height, canPass: (from, to) => canStep(s.map, from, to), limit: style.loot, until: (q) => cells.has(q.y * width + q.x) });
  const at = (/** @type {{ x: number, y: number }} */ q) => dist[q.y * width + q.x];
  return wanted.filter((it) => at(it) > 0).sort((a, b) => at(a) - at(b))[0] ?? null;
}

/**
 * 使う主人公のスキル（なければ null）。
 * @param {GameState} s
 * @param {Style} style
 * @returns {Action | null}
 */
function heroSkill(s, style) {
  const p = s.player;
  const hurt = p.hp < playerPower(s).hp * style.healAt;
  const foe = s.monsters.find((m) => !m.shade && !m.under && !m.locked && !m.aloft && attackDir(s, m.id));
  const healing = hurt && p.skills.some((k) => k.cd === 0 && ["heal", "partyHeal"].includes(skillById(k.id).kind));
  const chained = healing ? undefined : chainSkill(s, [() => blastSkill(s), () => slamSkill(s), () => inciteSkill(s), () => stepInSkill(s)]);
  if (chained !== undefined) return chained;
  const order = hurt ? null : inciteSkill(s) ?? (foe ? rescueSwap(s, style, SWAP_HP) : null) ?? blastSkill(s) ?? slamSkill(s);
  if (order) return order;
  for (let slot = 0; slot < p.skills.length; slot++) {
    const { kind, detonate } = skillById(p.skills[slot].id);
    const dir = foe ? attackDir(s, foe.id) ?? undefined : undefined;
    const want = !detonate && ((hurt && (kind === "heal" || kind === "partyHeal")) || (foe && ["strike", "area", "daunt", "buff", "status", "ranged"].includes(kind))); // 爆炎の使いどころは blastSkill
    if (!want) continue;
    const targets = heroSkillTargets(s, slot, dir);
    if (targets && targets.length > 0) return { type: "skill", slot, dir };
  }
  return foe ? null : stepInSkill(s) ?? rescueSwap(s, style);
}

/**
 * 戦いが始まっていれば（主人公から 2 マス以内に敵）、強い敵か、いちばん近い敵にけしかける（専用技。GD 249.4）。使えなければ null。
 * @param {GameState} s
 * @returns {Action | null}
 */
function inciteSkill(s) {
  const slot = s.player.skills.findIndex((k) => skillById(k.id).kind === "incite");
  if (slot < 0 || s.player.skills[slot].cd > 0 || s.allies.every((a) => a.ail.sleep > 0)) return null;
  const foes = inciteFoes(s, skillById(s.player.skills[slot].id).range ?? 1).filter((m) => !m.locked && m.mask !== "smile");
  if (!foes[0] || distance(s.player, foes[0]) > 2) return null;
  return { type: "skill", slot, target: (foes.find(isStrongFoe) ?? foes[0]).id };
}

/**
 * 敵の隣で HP が少ない仲間と入れ替わる（専用技。GD 249.3）。自分の HP が healthy の割合より少ないときと、届く仲間がいないときは null。自分の隣にも敵がいるなら、仲間のほうが囲まれているときだけ（同じ数なら入れ替わる）。
 * @param {GameState} s
 * @param {Style} style
 * @param {number} [healthy]
 * @returns {Action | null}
 */
function rescueSwap(s, style, healthy = style.healAt) {
  const slot = s.player.skills.findIndex((k) => skillById(k.id).kind === "swap");
  if (slot < 0 || s.player.hp < playerPower(s).hp * healthy) return null;
  const near = (/** @type {import("../src/core/body.js").Body} */ q) => s.monsters.filter((m) => canReach(s.map, m, q)).length;
  const inOmen = (/** @type {{ x: number, y: number }} */ q) => s.monsters.some((m) => m.omen?.cells.some((c) => c.x === q.x && c.y === q.y));
  const weak = s.allies.filter((a) => a.hp < allyPower(a).hp * style.healAt && !inOmen(a) && near(a) > 0 && near(a) >= near(s.player))
    .sort((a, b) => a.hp / allyPower(a).hp - b.hp / allyPower(b).hp);
  const ally = weak.find((a) => (heroSkillTargets(s, slot, undefined, a.id) ?? []).length > 0);
  return ally ? { type: "skill", slot, target: ally.id } : null;
}

/**
 * 隣に敵がいないとき、踏み込む技（専用技。GD 249 章）が届く敵がいれば使う。なければ null。
 * @param {GameState} s
 * @returns {Action | null}
 */
function stepInSkill(s) {
  const slot = s.player.skills.findIndex((k) => skillById(k.id).stepIn);
  if (slot < 0) return null;
  const inOmen = (/** @type {{ x: number, y: number }} */ q) => s.monsters.some((m) => m.omen?.cells.some((c) => c.x === q.x && c.y === q.y));
  for (const dir of DIRECTIONS) {
    const [foe] = /** @type {GameState["monsters"]} */ (heroSkillTargets(s, slot, dir) ?? []);
    if (!foe || foe.shade || foe.disguised || foe.under || foe.locked || foe.aloft || foe.mask === "smile" || isFrontal(foe, s.player)) continue;
    const to = stepInPath(s, skillById(s.player.skills[slot].id).stepIn ?? 0, dir).to;
    if (!to || !inOmen(to)) return { type: "skill", slot, dir }; // 予告されたマスへは踏み込まない
  }
  return null;
}

/**
 * 大ボスのギミックを解く先（突風をしのぐ柱の陰・近くの卵・守りが固いときや暗いときの燭台）。なければ null。
 * @param {GameState} s
 */
function gimmick(s) {
  const boss = s.monsters.find((m) => speciesById(m.species).boss);
  if (!boss || !s.bossMet) return null;
  const dist = (/** @type {{ x: number, y: number }} */ q) => distance(q, s.player);
  const shade = galeShelter(s);
  if (shade) { // 歩いて近い、空いている陰（いま陰にいればそのまま）
    const { width, height } = s.map;
    const field = distanceField(s.player, { width, height, canPass: (from, to) => canStep(s.map, from, to) });
    const steps = (/** @type {{ x: number, y: number }} */ q) => field[q.y * width + q.x];
    return shade.filter((q) => steps(q) >= 0).sort((a, b) => steps(a) - steps(b))[0] ?? null;
  }
  const marks = (s.marks ?? []).filter((k) => k.kind === "egg" && dist(k) <= 3).sort((a, b) => dist(a) - dist(b));
  if (marks.length > 0) return marks[0];
  if (boss.locked && boss.armor !== undefined && !boss.omen && s.bossRoom) { // 鎧のボスが固まったら、離れて突進を誘う
    const r = s.bossRoom;
    /** @type {{ x: number, y: number }[]} */
    const cells = [];
    for (let y = r.y; y < r.y + r.h; y++) for (let x = r.x; x < r.x + r.w; x++) if (!isOccupied(s, { x, y })) cells.push({ x, y });
    return cells.sort((a, b) => distance(b, boss) - distance(a, boss))[0] ?? null;
  }
  return s.candles.filter((c) => !c.lit).sort((a, b) => dist(a) - dist(b))[0] ?? null;
}

/**
 * 向かう先: 階段（封印中は中ボス）、最後の階はボス。
 * @param {GameState} s
 * @param {Style} style
 */
function objective(s, style) {
  const candle = s.candles.filter((c) => !c.lit).sort((a, b) => distance(a, s.player) - distance(b, s.player))[0];
  if (candle) return candle; // 燭台のボスは先に燭台を灯す
  const mark = (s.marks ?? []).filter((k) => k.kind === "egg" && distance(k, s.player) <= 3).sort((a, b) => distance(a, s.player) - distance(b, s.player))[0];
  if (mark) return mark; // 近くの卵はつぶす
  if (s.floor >= FLOORS.last) return s.monsters.find((m) => speciesById(m.species).boss) ?? null;
  const guard = s.monsters.find((m) => m.home);
  const others = s.monsters.filter((m) => !m.home && !m.shade); // 影は倒せないので狙わない
  if (guard && s.player.level < guard.level + style.margin && others.length > 0) { // 育つまでは周りの敵を倒す
    return others.reduce((a, b) => (distance(a, s.player) <= distance(b, s.player) ? a : b));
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
  const cells = around(m).filter((q) => !isFrontal(m, q) && canReach(s.map, m, q) && (!isOccupied(s, q) || (q.x === s.player.x && q.y === s.player.y)));
  return cells.sort((a, b) => distance(a, s.player) - distance(b, s.player))[0] ?? m;
}

/**
 * goal へ 1 歩（駒のいるマスは避ける。goal は通れる）。駒を避けた経路がなければ駒を無視した経路、それもなければ足踏み。
 * @param {GameState} s
 * @param {import("../src/core/body.js").Body} target
 * @returns {Action}
 */
function stepTo(s, target) {
  const goal = contact(s.player, target).to; // 大物はいちばん近いマスを目指す
  const path = findPath(s.player, goal, {
    canPass: (from, to) => canStep(s.map, from, to) && ((to.x === goal.x && to.y === goal.y) || !isOccupied(s, to) || s.allies.some((a) => a.x === to.x && a.y === to.y)),
  }) ?? findPath(s.player, goal, { canPass: (from, to) => canStep(s.map, from, to) }); // 通路を敵にふさがれていたら、駒を無視した道で進む（敵のマスへは攻撃になる）
  if (!path || path.length === 0) return { type: "wait" };
  const d = DIRECTIONS.find((dir) => { const v = delta(dir); return v.x === path[0].x - s.player.x && v.y === path[0].y - s.player.y; });
  if (!d) return { type: "wait" };
  const foe = s.monsters.some((m) => covers(m, path[0]) && !m.disguised);
  return foe ? { type: "attack", dir: d } : { type: "move", dir: d, bump: false }; // 標準の設定と同じく、移動では攻撃しない（GD 35.4）
}
