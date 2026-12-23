// 固有の戦い方（GD 164 章）のうち、自分の番の動き: 突進・狙撃・点火・構えと、床の粘液。仲間の動きは ally-styles.js、攻撃を受けたときは foe-guard.js、数値と文は data/newcomers2.js。
import { DIRECTIONS, step } from "@kit/grid";
import { TILE } from "../data/dungeon.js";
import { FOE_STYLES, STYLE_TEXT } from "../data/newcomers2.js";
import { MIDBOSS_TEXT } from "../data/midbosses.js";
import { FORMATION_WEB } from "../data/talents.js";
import { damageEnemy } from "./actions.js";
import { around, bearing, centerOf, covers, distance } from "./body.js";
import { canDodge, strikeCells } from "./boss-danger.js";
import { realDamage } from "./boss-gate.js";
import { rollDamage } from "./combat.js";
import { monsterPower } from "./effective.js";
import { styleOf } from "./foe-guard.js";
import { pushEvent, pushLog } from "./log.js";
import { canStep, tileAt } from "./map.js";
import { aimable } from "./midboss-guard.js";
import { isStrongFoe, monsterStats } from "./monster.js";
import { unitName } from "./unit-name.js";
import { isOccupied } from "./units.js";
import { canSee } from "./vision.js";

/** @typedef {import("./reduce.js").GameState} GameState */
/** @typedef {import("./monster.js").Monster} Monster */
/** @typedef {import("@kit/rng").Rng} Rng */
/** @typedef {import("@kit/grid").Point} Point */

const same = (/** @type {Point} */ a, /** @type {Point} */ b) => a.x === b.x && a.y === b.y;

/**
 * 眠り・ひるみで動けない敵の、予告・点火・構えを解く（敵の番の初めに呼ぶ）。
 * @param {GameState} draft
 * @param {Monster} m
 */
export function calmStyle(draft, m) {
  if (!(styleOf(m) || (m.home && m.omen)) || !(m.sleep > 0 || m.ail.sleep > 0 || m.stagger === draft.turn)) return;
  delete m.omen;
  delete m.fuse;
  delete m.stance;
}

/**
 * 固有の戦い方を持つ敵の番。番を使ったら true（false ならふつうの動き）。
 * @param {GameState} draft
 * @param {Rng} rng
 * @param {Monster} m
 * @returns {boolean}
 */
export function foeStyleTurn(draft, rng, m) {
  switch (styleOf(m)) {
    case "dash": return aimedTurn(draft, m, FOE_STYLES.dash, STYLE_TEXT.dash, true, (cells) => dash(draft, rng, m, cells));
    case "snipe": return aimedTurn(draft, m, FOE_STYLES.snipe, STYLE_TEXT.snipe, false, (cells) => snipe(draft, rng, m, cells));
    case "bomb": return bombTurn(draft, rng, m);
    case "stance": return stanceTurn(draft, m);
    default: return false;
  }
}

/**
 * 直線を予告し、次のターンに act する（突進と狙撃）。予告のあとに動かされたか、突進で足止めされていたら取りやめる。主人公がよけられない予告はしない。
 * @param {GameState} draft
 * @param {Monster} m
 * @param {{ range: number, rest: number }} rule
 * @param {(name: string) => string} text 予告のログ
 * @param {boolean} body 体ごと進むか（ほかの敵で止まり、足止め中はできない）
 * @param {(cells: Point[]) => void} act
 * @returns {boolean}
 */
function aimedTurn(draft, m, rule, text, body, act) {
  const stuck = body && m.ail.bind > 0;
  if (m.omen) {
    if (m.omen.turn >= draft.turn) return true; // 予告したターンは構えたまま
    const { cells, path } = m.omen;
    delete m.omen;
    m.charge = rule.rest;
    if (stuck || !path || !same(path[0], m)) return false;
    act(cells);
    return true;
  }
  if ((m.charge ?? 0) > 0 || stuck) return false;
  for (const f of [draft.player, ...draft.allies]) {
    const d = distance(m, f);
    if (d < 2 || d > rule.range || !canSee(draft.map, m, f)) continue;
    const cells = DIRECTIONS.map((dir) => ray(draft, m, dir, rule.range, body)).find((line) => line.some((c) => same(c, f)));
    if (!cells || !canDodge(draft, cells)) continue;
    m.omen = { cells, path: [{ x: m.x, y: m.y }], turn: draft.turn }; // path は予告したときにいたマス
    pushLog(draft, text(unitName(draft, m)));
    pushEvent(draft, { kind: "omen", cells });
    return true;
  }
  return false;
}

/**
 * m から dir へまっすぐ range マスまでの床（壁で止まる。body ならほかの敵でも止まる）。
 * @param {GameState} draft
 * @param {Monster} m
 * @param {import("@kit/grid").Dir} dir
 * @param {number} range
 * @param {boolean} body
 * @returns {Point[]}
 */
function ray(draft, m, dir, range, body) {
  /** @type {Point[]} */
  const cells = [];
  /** @type {Point} */
  let at = { x: m.x, y: m.y };
  while (cells.length < range) {
    const next = step(at, dir);
    if (!canStep(draft.map, at, next) || (body && draft.monsters.some((o) => covers(o, next)))) break;
    cells.push(next);
    at = next;
  }
  return cells;
}

/**
 * cells に沿って走り、初めに当たった相手を打って止まる。だれにも当たらず壁まで走ったら目を回す。
 * @param {GameState} draft
 * @param {Rng} rng
 * @param {Monster} m
 * @param {Point[]} cells
 */
function dash(draft, rng, m, cells) {
  const v = bearing(m, cells[0]);
  for (const c of cells) {
    if ([draft.player, ...draft.allies].some((f) => same(f, c))) { strikeCells(draft, rng, m, [c], FOE_STYLES.dash.power); return; }
    if (isOccupied(draft, c)) return;
    m.x = c.x;
    m.y = c.y;
  }
  if (canStep(draft.map, m, { x: m.x + v.x, y: m.y + v.y })) return;
  m.sleep = FOE_STYLES.dash.stun;
  pushLog(draft, STYLE_TEXT.crash(unitName(draft, m)));
  pushEvent(draft, { kind: "crash", at: { x: m.x, y: m.y } });
}

/**
 * 射線の上で、いちばん手前にいる相手を撃つ。
 * @param {GameState} draft
 * @param {Rng} rng
 * @param {Monster} m
 * @param {Point[]} cells
 */
function snipe(draft, rng, m, cells) {
  const hit = cells.find((c) => [draft.player, ...draft.allies].some((f) => same(f, c)));
  if (hit) { strikeCells(draft, rng, m, [hit], FOE_STYLES.snipe.power); return; }
  pushLog(draft, STYLE_TEXT.missed(unitName(draft, m)));
  pushEvent(draft, { kind: "blast", cells: cells.slice(-1) });
}

/** 爆発の届く床 @param {GameState} draft @param {Monster} m @returns {Point[]} */
const burstCells = (draft, m) => around(m, FOE_STYLES.bomb.radius).filter((p) => tileAt(draft.map, p) !== TILE.wall);

/**
 * HP が at 以下になると点火し、turns ターン後に爆発する。その間は動かない。押されれば、爆発する場所も動く。
 * @param {GameState} draft
 * @param {Rng} rng
 * @param {Monster} m
 * @returns {boolean}
 */
function bombTurn(draft, rng, m) {
  const rule = FOE_STYLES.bomb;
  if (m.fuse === undefined) {
    if (m.hp > monsterStats(m).hp * rule.at) return false;
    m.fuse = rule.turns;
    m.omen = { cells: burstCells(draft, m), turn: draft.turn };
    pushLog(draft, STYLE_TEXT.light(unitName(draft, m)));
    pushEvent(draft, { kind: "omen", cells: m.omen.cells });
    return true;
  }
  if (m.omen && m.omen.turn >= draft.turn) return true;
  m.fuse -= 1;
  m.omen = { cells: burstCells(draft, m), turn: draft.turn };
  if (m.fuse <= 0) burst(draft, rng, m, m.omen.cells);
  return true;
}

/**
 * 爆発: cells の主人公・仲間・ほかの敵を打ち、自分は消える（自分の経験値はない。巻き込まれて倒れた敵の経験値は入る）。
 * @param {GameState} draft
 * @param {Rng} rng
 * @param {Monster} m
 * @param {Point[]} cells
 */
function burst(draft, rng, m, cells) {
  const { power } = FOE_STYLES.bomb;
  pushLog(draft, STYLE_TEXT.burst(unitName(draft, m)));
  strikeCells(draft, rng, m, cells, power);
  for (const o of draft.monsters.filter((x) => x !== m && aimable(x) && cells.some((c) => covers(x, c)))) {
    if (draft.status !== "playing") break;
    const damage = rollDamage(rng, monsterPower(m).atk * power, monsterPower(o).def);
    const dealt = realDamage(draft, o, damage);
    pushLog(draft, STYLE_TEXT.caught(unitName(draft, o), dealt));
    pushEvent(draft, { kind: "damage", at: centerOf(o), target: o.id, amount: dealt });
    damageEnemy(draft, rng, o, damage, draft.player);
  }
  draft.monsters.splice(draft.monsters.indexOf(m), 1);
  pushEvent(draft, { kind: "defeat", at: centerOf(m), id: m.id, boss: false });
}

/**
 * 相手が近づくと turns ターン構える（打ち返しは foe-guard.js）。構えている間は動かない。
 * @param {GameState} draft
 * @param {Monster} m
 * @returns {boolean}
 */
function stanceTurn(draft, m) {
  const rule = FOE_STYLES.stance;
  if (m.stance) return true;
  if ((m.charge ?? 0) > 0 || ![draft.player, ...draft.allies].some((f) => distance(m, f) <= rule.range && canSee(draft.map, m, f))) return false;
  m.stance = rule.turns + 1; // このターンの終わりに 1 減る
  pushLog(draft, STYLE_TEXT.stance(unitName(draft, m), rule.turns));
  return true;
}

/**
 * ターンの終わり: 戦い方のクールタイム・構え・床の粘液と味方の糸の残りを 1 減らす。
 * @param {GameState} draft
 */
export function tickStyles(draft) {
  for (const u of [...draft.monsters, ...draft.allies]) {
    if (!styleOf(u)) continue;
    if (u.charge) u.charge -= 1;
    if (!u.stance) continue;
    u.stance -= 1;
    if (u.stance > 0) continue;
    delete u.stance;
    u.charge = FOE_STYLES.stance.rest;
  }
  if (!draft.marks?.length) return;
  const timed = (/** @type {import("./midboss-guard.js").Mark} */ k) => k.kind === "slime" || (k.kind === "web" && k.ours);
  if (!draft.marks.some(timed)) return;
  for (const k of draft.marks) if (timed(k)) k.t -= 1;
  draft.marks = draft.marks.filter((k) => !timed(k) || k.t > 0);
}

/**
 * 粘液の戦い方の者 u が was から動いていれば、was の床に粘液を残す（最大 max。古いものから消える）。仲間のものは敵だけを止める。
 * @param {GameState} draft
 * @param {Monster} u
 * @param {Point} was
 */
export function leaveSlime(draft, u, was) {
  if (styleOf(u) !== "slime" || same(u, was) || tileAt(draft.map, was) !== TILE.floor || isOccupied(draft, was)) return;
  const marks = draft.marks ?? [];
  if (marks.some((k) => same(k, was))) return;
  const { turns, max } = FOE_STYLES.slime;
  marks.push({ kind: "slime", x: was.x, y: was.y, t: turns, ...("equipment" in u ? { ours: true } : {}) });
  if (marks.filter((k) => k.kind === "slime").length > max) marks.splice(marks.findIndex((k) => k.kind === "slime"), 1);
  draft.marks = marks;
}

/**
 * 粘液や味方の糸を踏んだ通常の敵の足を止める。敵が動いたあとに呼ぶ。
 * @param {GameState} draft
 * @param {Monster} m
 */
export function stickFoe(draft, m) {
  const i = draft.marks?.findIndex((k) => covers(m, k) && ((k.kind === "web" && k.ours) || (k.kind === "slime" && styleOf(m) !== "slime"))) ?? -1;
  if (i < 0 || !draft.marks || !draft.monsters.includes(m) || isStrongFoe(m)) return;
  const [mark] = draft.marks.splice(i, 1);
  const web = mark.kind === "web";
  m.ail.bind = Math.max(m.ail.bind, web ? FORMATION_WEB.bind : FOE_STYLES.slime.bind);
  pushLog(draft, web ? MIDBOSS_TEXT.webbed(unitName(draft, m)) : STYLE_TEXT.slimed(unitName(draft, m)));
  pushEvent(draft, { kind: "effect", at: centerOf(m), effect: "bind" });
}
