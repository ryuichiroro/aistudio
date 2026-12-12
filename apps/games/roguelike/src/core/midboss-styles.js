// P29 の中ボスの戦い方（GD 34 章）: 糸・化ける・鏡・食べる・花の芽・潜る・力をためる・操る。気づいたあとの各ターンに ai.js から呼ぶ。
// 影（フタツカゲ）と化ける中ボスの支度・攻撃を受けたときの処理は midboss-guard.js。
import { MIDBOSS } from "../data/rules.js";
import { MIDBOSS_TEXT, uniqueMidBoss } from "../data/midbosses.js";
import { around, cellsOf, centerOf, distance, sizeOf } from "./body.js";
import { monsterName, monsterStats } from "./monster.js";
import { isWalkable, tileAt } from "./map.js";
import { TILE } from "../data/dungeon.js";
import { canStand, isOccupied } from "./units.js";
import { enemyAttack, hurtParty } from "./actions.js";
import { allyPower, playerPower } from "./effective.js";
import { rollAttack } from "./combat.js";
import { pushEvent, pushLog } from "./log.js";
import { dirToward, reveal, spawnShade, spitOut } from "./midboss-guard.js";

/** @typedef {import("./reduce.js").GameState} GameState */
/** @typedef {import("./reduce.js").Player} Player */
/** @typedef {import("./monster.js").Monster} Monster */
/** @typedef {import("./monster.js").Ally} Ally */
/** @typedef {import("./midboss-guard.js").Mark} Mark */
/** @typedef {import("../data/midbosses.js").UniqueMidBoss} UniqueMidBoss */
/** @typedef {import("@kit/rng").Rng} Rng */
/** @typedef {import("@kit/grid").Point} Point */

/**
 * 化けている中ボスのターン: 隣に相手が来たら正体を現す（そのターンはそれだけ）。化けている間は何もしない。行動を使ったら true。
 * @param {GameState} draft
 * @param {Monster} m
 * @returns {boolean}
 */
export function lurkTurn(draft, m) {
  if (!m.disguised) return false;
  if ([draft.player, ...draft.allies].some((f) => distance(f, m) <= 1)) reveal(draft, m);
  return true;
}

/**
 * P29 の中ボスの、気づいたあとの 1 ターン。行動を使ったら true（false ならふつうの持ち場の動き）。
 * @param {GameState} draft
 * @param {Rng} rng
 * @param {Monster} m
 * @returns {boolean}
 */
export function styleTurn(draft, rng, m) {
  const u = uniqueMidBoss(m.species);
  if (!u || m.alert === undefined || !m.home) return false;
  const foes = [draft.player, ...draft.allies];
  const near = foes.reduce((/** @type {Player | Ally | null} */ best, f) => (!best || distance(f, m) < distance(best, m) ? f : best), null);
  switch (u.style) {
    case "web": return every(m, u, () => spinWebs(draft, rng, m, u, foes));
    case "mirror":
      if (!m.facing || ((m.charge = (m.charge ?? 0) + 1) % (u.interval ?? 1) === 0)) turnMirror(draft, m, near);
      return false;
    case "glutton": return gluttonTurn(draft, m, u);
    case "bloom": return bloomTurn(draft, rng, m, u);
    case "burrow": return burrowTurn(draft, rng, m, u, foes);
    case "charge": return chargeTurn(draft, rng, m, u, foes);
    case "puppet": return every(m, u, () => pullStrings(draft, m, u));
    case "shade": return !draft.monsters.some((x) => x.shade && x.by === m.id) && every(m, u, () => recallShade(draft, m));
    default: return false;
  }
}

/**
 * interval ターンごとに act を試す（数えは charge）。
 * @param {Monster} m
 * @param {UniqueMidBoss} u
 * @param {() => boolean} act
 * @returns {boolean}
 */
function every(m, u, act) {
  m.charge = (m.charge ?? 0) + 1;
  return m.charge % (u.interval ?? 1) === 0 && act();
}

/**
 * 持ち場の近く（leash + radius 以内）の、空いていて印のない床。
 * @param {GameState} draft
 * @param {Point} center
 * @param {number} radius
 * @returns {Point[]}
 */
function freeCells(draft, center, radius) {
  /** @type {Point[]} */
  const cells = [];
  const far = radius + sizeOf(center) - 1;
  for (let y = center.y - radius; y <= center.y + far; y++) {
    for (let x = center.x - radius; x <= center.x + far; x++) {
      const p = { x, y };
      if (tileAt(draft.map, p) !== TILE.floor || isOccupied(draft, p) || draft.marks?.some((k) => k.x === x && k.y === y)) continue;
      cells.push(p);
    }
  }
  return cells;
}

/**
 * @param {GameState} draft
 * @param {Mark[]} marks
 */
function addMarks(draft, marks) {
  draft.marks = [...(draft.marks ?? []), ...marks];
}

/**
 * 糸を張る: 持ち場から leash + radius 以内の床のうち、相手に近いほうから count 本（全部で max 本まで）。張ったら true。
 * @param {GameState} draft
 * @param {Rng} rng
 * @param {Monster} m
 * @param {UniqueMidBoss} u
 * @param {(Player | Ally)[]} foes
 * @returns {boolean}
 */
function spinWebs(draft, rng, m, u, foes) {
  const room = (u.max ?? 0) - (draft.marks ?? []).filter((k) => k.kind === "web").length;
  const near = (/** @type {Point} */ p) => Math.min(...foes.map((f) => distance(f, p)));
  const cells = freeCells(draft, m.home ?? m, MIDBOSS.leash + (u.radius ?? 1)).filter((p) => near(p) >= 1).sort((a, b) => near(a) - near(b)).slice(0, (u.count ?? 0) * 3);
  const n = Math.min(u.count ?? 0, room, cells.length);
  if (n <= 0) return false;
  addMarks(draft, rng.shuffle(cells).slice(0, n).map((p) => ({ kind: /** @type {const} */ ("web"), x: p.x, y: p.y, t: 0 })));
  pushLog(draft, MIDBOSS_TEXT.web(monsterName(m)));
  return true;
}

/**
 * 鏡を相手へ向け直す。
 * @param {GameState} draft
 * @param {Monster} m
 * @param {Point | null} target
 */
function turnMirror(draft, m, target) {
  const dir = target && dirToward(m, target);
  if (!dir || dir === m.facing) return;
  m.facing = dir;
  pushLog(draft, MIDBOSS_TEXT.turn(monsterName(m)));
}

/**
 * 食べる中ボス: 飲み込んだ仲間は turns ターンで吐き出す。隣の仲間を飲み込む（cooldown ターンに 1 回）。隣か足もとのアイテムを食べて回復し、能力が grow 倍になる。
 * @param {GameState} draft
 * @param {Monster} m
 * @param {UniqueMidBoss} u
 * @returns {boolean}
 */
function gluttonTurn(draft, m, u) {
  if (m.charge && m.charge > 0) m.charge -= 1;
  if (m.swallowed) {
    if (m.swallowed.turns <= 1) { spitOut(draft, m); m.charge = u.cooldown ?? 0; return true; }
    m.swallowed = { ...m.swallowed, turns: m.swallowed.turns - 1 };
  }
  const food = draft.items.findIndex((it) => distance(it, m) <= 1);
  if (food >= 0) {
    pushEvent(draft, { kind: "effect", at: { x: draft.items[food].x, y: draft.items[food].y }, effect: "boost" });
    draft.items.splice(food, 1);
    m.scale *= u.grow ?? 1;
    m.hp = Math.min(monsterStats(m).hp, m.hp + Math.floor(monsterStats(m).hp * (u.heal ?? 0)));
    pushLog(draft, MIDBOSS_TEXT.eat(monsterName(m)));
    return true;
  }
  const prey = !m.swallowed && !(m.charge && m.charge > 0) ? draft.allies.find((a) => distance(a, m) === 1) : undefined;
  if (!prey) return false;
  draft.allies.splice(draft.allies.indexOf(prey), 1);
  m.swallowed = { ally: prey, turns: u.turns ?? 1 };
  pushLog(draft, MIDBOSS_TEXT.swallow(monsterName(m), monsterName(prey)));
  pushEvent(draft, { kind: "effect", at: { x: prey.x, y: prey.y }, effect: "warp" });
  return true;
}

/**
 * 花の芽: 芽が無くなって turns ターンたつと（気づいた直後はすぐ）周りに count 個出す。芽は毎ターン 1 ずつ育ち、咲くと中ボスが heal 回復して芽はまた育ち直す。
 * @param {GameState} draft
 * @param {Rng} rng
 * @param {Monster} m
 * @param {UniqueMidBoss} u
 * @returns {boolean}
 */
function bloomTurn(draft, rng, m, u) {
  const buds = (draft.marks ?? []).filter((k) => k.kind === "bud");
  if (buds.length === 0) {
    m.charge = (m.charge ?? 0) - 1;
    if (m.charge > 0) return false;
    const cells = freeCells(draft, m, 2).filter((p) => distance(p, m) >= 1);
    if (cells.length === 0) return false;
    addMarks(draft, rng.shuffle(cells).slice(0, u.count ?? 1).map((p) => ({ kind: /** @type {const} */ ("bud"), x: p.x, y: p.y, t: u.turns ?? 1 })));
    m.charge = u.turns ?? 1;
    pushLog(draft, MIDBOSS_TEXT.sprout(monsterName(m)));
    return true;
  }
  for (const b of buds) {
    b.t -= 1;
    if (b.t > 0) continue;
    b.t = u.turns ?? 1;
    m.hp = Math.min(monsterStats(m).hp, m.hp + Math.floor(monsterStats(m).hp * (u.heal ?? 0)));
    pushLog(draft, MIDBOSS_TEXT.bloom(monsterName(m)));
    pushEvent(draft, { kind: "effect", at: { x: b.x, y: b.y }, effect: "boost" });
  }
  return false;
}

/**
 * 潜る中ボス: 地上で up ターン動いたら down ターン潜る。潜っている最後のターンの前に浮かぶマス（いちばん近い相手の隣）を予告し、次のターンにそこへ出て隣の相手に power 倍で不意打ち。
 * @param {GameState} draft
 * @param {Rng} rng
 * @param {Monster} m
 * @param {UniqueMidBoss} u
 * @param {(Player | Ally)[]} foes
 * @returns {boolean}
 */
function burrowTurn(draft, rng, m, u, foes) {
  if (!m.under) {
    m.charge = (m.charge ?? 0) + 1;
    if (m.charge < (u.up ?? 1)) return false;
    m.charge = 0;
    m.under = u.down ?? 1;
    pushLog(draft, MIDBOSS_TEXT.dive(monsterName(m)));
    pushEvent(draft, { kind: "effect", at: centerOf(m), effect: "warp" });
    return true;
  }
  m.under -= 1;
  if (m.under === 1 || (m.under === 0 && !m.rise)) {
    const target = foes.slice().sort((a, b) => distance(a, m) - distance(b, m))[0];
    const spot = around(target, sizeOf(m)).find((p) => canStand(draft, m, p) && distance(p, m.home ?? m) <= MIDBOSS.leash + 2);
    if (spot) {
      m.rise = spot;
      pushLog(draft, MIDBOSS_TEXT.rumble);
      pushEvent(draft, { kind: "omen", cells: cellsOf({ ...spot, size: m.size }) });
    }
    if (m.under === 1) return true;
  }
  if (m.under > 0) return true;
  delete m.under;
  const rise = m.rise;
  delete m.rise;
  if (rise && canStand(draft, m, rise)) { m.x = rise.x; m.y = rise.y; }
  pushLog(draft, MIDBOSS_TEXT.rise(monsterName(m)));
  pushEvent(draft, { kind: "effect", at: centerOf(m), effect: "warp" });
  for (const f of foes.filter((f) => distance(f, m) === 1)) powerAttack(draft, rng, m, f, u.power ?? 1);
  return true;
}

/**
 * 力をためる中ボス: radius + 1 以内に相手が来たらため始め、turns ターンためきると radius 以内の相手全員に power 倍で攻撃する。
 * ためている間は動かない（ひるませると止まる: midboss-guard.js の absorbHit）。
 * @param {GameState} draft
 * @param {Rng} rng
 * @param {Monster} m
 * @param {UniqueMidBoss} u
 * @param {(Player | Ally)[]} foes
 * @returns {boolean}
 */
function chargeTurn(draft, rng, m, u, foes) {
  const radius = u.radius ?? 1;
  if (m.charge && m.charge < 0) { m.charge += 1; return false; } // 打ったあとの休み
  if (!m.charge) {
    if (!foes.some((f) => distance(f, m) <= radius + 1)) return false;
    m.charge = 1;
    m.taken = 0;
    pushLog(draft, MIDBOSS_TEXT.chargeStart(monsterName(m)));
    pushEvent(draft, { kind: "effect", at: centerOf(m), effect: "boost" });
    return true;
  }
  if (m.charge < (u.turns ?? 1)) {
    m.charge += 1;
    pushLog(draft, MIDBOSS_TEXT.charging(monsterName(m), (u.turns ?? 1) - m.charge + 1));
    return true;
  }
  /** @type {Point[]} */
  const cells = [];
  const far = radius + sizeOf(m) - 1;
  for (let y = m.y - radius; y <= m.y + far; y++) for (let x = m.x - radius; x <= m.x + far; x++) if (isWalkable(draft.map, { x, y })) cells.push({ x, y });
  pushLog(draft, MIDBOSS_TEXT.release(monsterName(m)));
  pushEvent(draft, { kind: "blast", cells });
  for (const f of foes.filter((f) => distance(f, m) <= radius)) if (draft.status === "playing") powerAttack(draft, rng, m, f, u.power ?? 1);
  m.charge = -(u.stun ?? 0) - 1;
  m.taken = 0;
  return true;
}

/**
 * 攻撃 × power の一撃（能力アップを一時的に重ねて、ふつうの攻撃で当てる）。
 * @param {GameState} draft
 * @param {Rng} rng
 * @param {Monster} m
 * @param {Player | Ally} target
 * @param {number} power
 */
function powerAttack(draft, rng, m, target, power) {
  const buff = m.buff;
  m.buff = { atk: (buff?.atk ?? 1) * power, def: buff?.def ?? 1, turns: 1 };
  enemyAttack(draft, rng, m, target);
  m.buff = buff;
}

/**
 * 散った影を本体の隣へ呼び戻す。戻したら true。
 * @param {GameState} draft
 * @param {Monster} m
 * @returns {boolean}
 */
function recallShade(draft, m) {
  if (!spawnShade(draft, m)) return false;
  const shade = draft.monsters[draft.monsters.length - 1];
  pushLog(draft, MIDBOSS_TEXT.recall(monsterName(m)));
  pushEvent(draft, { kind: "effect", at: centerOf(shade), effect: "warp" });
  return true;
}

/**
 * 操る中ボス: range 以内のいちばん近い仲間（まだ操られていない）に糸をかけ、turns ターン主人公を襲わせる。かけたら true。
 * @param {GameState} draft
 * @param {Monster} m
 * @param {UniqueMidBoss} u
 * @returns {boolean}
 */
function pullStrings(draft, m, u) {
  const ally = draft.allies.filter((a) => !a.puppet && distance(a, m) <= (u.range ?? 1)).sort((a, b) => distance(a, m) - distance(b, m))[0];
  if (!ally) return false;
  ally.puppet = (u.turns ?? 1) + 1; // かけたターンの仲間の番から数える
  pushLog(draft, MIDBOSS_TEXT.puppet(monsterName(m), monsterName(ally)));
  pushEvent(draft, { kind: "effect", at: { x: ally.x, y: ally.y }, effect: "bind" });
  return true;
}

/**
 * 操られている仲間のターン: 主人公の隣なら攻撃し、そうでなければ近づく。終わったら正気に戻る。操られていれば true。
 * @param {GameState} draft
 * @param {Rng} rng
 * @param {Ally} a
 * @param {(draft: GameState, unit: Ally, goal: Point) => boolean} stepToward
 * @returns {boolean}
 */
export function puppetTurn(draft, rng, a, stepToward) {
  if (!a.puppet) return false;
  a.puppet -= 1;
  if (a.puppet <= 0) {
    delete a.puppet;
    pushLog(draft, MIDBOSS_TEXT.freed(monsterName(a)));
    return true;
  }
  const player = draft.player;
  if (distance(a, player) > 1) { stepToward(draft, a, player); return true; }
  const roll = rollAttack(rng, allyPower(a).atk, playerPower(draft).def);
  pushEvent(draft, { kind: "attack", from: { x: a.x, y: a.y }, to: { x: player.x, y: player.y }, attacker: a.id, target: "player", hit: roll.hit, damage: roll.hit ? roll.damage : 0 });
  if (!roll.hit) return true;
  pushLog(draft, MIDBOSS_TEXT.puppetHit(monsterName(a), roll.damage));
  hurtParty(draft, player, roll.damage);
  return true;
}
