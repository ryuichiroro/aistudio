// ぬし専用モンスター（GD 91 章）: 住みかの決め方、近づいたときの警告、目覚めと予告攻撃。数値・文言は data/lords.js。住みかの部屋から出ない。
import { createRng } from "@kit/rng";
import { distanceField, findPath } from "@kit/pathfinding";
import { LORD, LORD_DANGER, LORD_TEXT, LORDS, lordInfo } from "../data/lords.js";
import { dungeonById } from "../data/dungeons.js";
import { COMBAT } from "../data/rules.js";
import { TILE } from "../data/dungeon.js";
import { strikeCells } from "./boss-danger.js";
import { cellsOf, centerOf, covers, distance } from "./body.js";
import { roomCenter } from "./dungeon.js";
import { allyPower, monsterPower, playerPower } from "./effective.js";
import { pushEvent, pushLog } from "./log.js";
import { canStep, isWalkable, tileAt } from "./map.js";
import { roomDistance, walkDistances } from "./midboss-place.js";
import { createMonster, enemyHpRate, floorScale, foePower, monsterName, monsterStats } from "./monster.js";
import { rollIvs } from "./stats.js";
import { enlarge, isOccupied } from "./units.js";

/** @typedef {import("./reduce.js").GameState} GameState */
/** @typedef {import("./monster.js").Monster} Monster */
/** @typedef {import("./dungeon.js").Room} Room */
/** @typedef {import("@kit/grid").Point} Point */
/** @typedef {import("@kit/rng").Rng} Rng */

/** マスが部屋の中か @param {Room} r @param {Point} p */
const inRoom = (r, p) => p.x >= r.x && p.x < r.x + r.w && p.y >= r.y && p.y < r.y + r.h;

/** 部屋のマス @param {Room} r @returns {Point[]} */
const cellsIn = (r) => Array.from({ length: r.w * r.h }, (_, i) => ({ x: r.x + (i % r.w), y: r.y + Math.floor(i / r.w) }));

/** 部屋の通れるマス @param {GameState} draft @param {Room} r */
const floorOf = (draft, r) => cellsIn(r).filter((p) => isWalkable(draft.map, p));

/**
 * 階に入ったとき、LORD.rate × ダンジョンの倍率（lordScale）の確率で 1 体を住まわせる。乱数はシードと階から別に作るので、ほかの出来事は変わらない。どの種族かもシードと階で決まり、1 回の冒険で同じ種族は 2 度出ない。
 * 住みかは、始まりの部屋・中ボスの部屋・階段の部屋を除く広い部屋のうち、避けて階段まで行けるもの。なければ住まない。
 * @param {GameState} draft
 * @param {string} [forced] 必ず出す種族（開発用）
 */
export function placeLord(draft, forced) {
  const rng = createRng((draft.seed ^ Math.imul(draft.floor, 0x9e3779b1)) >>> 0);
  if (draft.floor < LORD.floors.min || draft.floor > LORD.floors.max || (rng.float() >= LORD.rate * dungeonById(draft.dungeon).lordScale && !forced)) return;
  const { map, player, midRoom } = draft;
  const at = map.tiles.indexOf(TILE.stairs);
  if (at < 0) return;
  const stairs = { x: at % map.width, y: Math.floor(at / map.width) };
  const rooms = map.rooms.filter((r) => {
    if (r.w < LORD.room.w || r.h < LORD.room.h || inRoom(r, player) || inRoom(r, stairs)) return false;
    if (midRoom && cellsIn(r).some((p) => inRoom(midRoom, p))) return false;
    return findPath(player, stairs, { canPass: (from, to) => canStep(map, from, to) && !inRoom(r, to) }) !== null;
  });
  if (rooms.length === 0) return;
  const room = rng.pick(rooms);
  const c = roomCenter(room);
  const species = forced ?? LORDS[(draft.seed + draft.floor) % LORDS.length].species;
  const spots = floorOf(draft, room).filter((p) => tileAt(map, p) === TILE.floor && !isOccupied(draft, p)).sort((a, b) => distance(a, c) - distance(b, c));
  for (const p of spots) {
    const m = createMonster(rng, { id: draft.nextId, species, level: draft.floor + LORD.levelBonus, x: p.x, y: p.y, scale: floorScale(draft.floor) * LORD.statScale });
    if (!enlarge(draft, m) || !cellsOf(m).every((q) => inRoom(room, q))) continue;
    Object.assign(m, { ivs: rollIvs(rng, true), shiny: false, nushi: true, still: true, lair: { ...room }, hpRate: enemyHpRate(draft.floor) * LORD.hpRate, power: foePower(draft.floor, draft.dungeon) });
    m.hp = monsterStats(m).hp;
    draft.monsters.push(m);
    draft.nextId += 1;
    pushLog(draft, LORD_TEXT.arrive(monsterName(m)));
    pushEvent(draft, { kind: "nushi", at: centerOf(m), id: m.id, name: monsterName(m) });
    return;
  }
}

/**
 * 今の力での危険度: 倒すまでの手数（主人公と仲間の通常の攻撃）÷ 倒されるまでの手数（通常の攻撃）で決める。
 * @param {GameState} state
 * @param {Monster} m
 * @returns {typeof LORD_DANGER[number]}
 */
export function dangerOf(state, m) {
  const foe = monsterPower(m);
  const hit = (/** @type {number} */ atk, /** @type {number} */ def) => Math.max(COMBAT.minDamage, atk * COMBAT.atkScale - def);
  const me = playerPower(state);
  const ours = hit(me.atk, foe.def) + state.allies.reduce((sum, a) => sum + hit(allyPower(a).atk, foe.def), 0);
  const ratio = m.hp / ours / (state.player.hp / hit(foe.atk, me.def));
  return LORD_DANGER.find((d) => ratio > d.over) ?? LORD_DANGER[LORD_DANGER.length - 1];
}

/**
 * 住みかの警告: 主人公が warnDistance 以内に近づいたら、危険度つきで 1 回知らせる。離れて（2 倍より遠くへ行って）また近づくと、もう一度知らせる。
 * @param {GameState} draft
 */
export function warnLord(draft) {
  for (const m of draft.monsters) {
    if (!m.lair || !m.still) continue;
    const d = roomDistance(walkDistances(draft.map, draft.player, LORD.warnDistance * 2), draft.map, m.lair);
    if (d < 0) { m.warned = false; continue; }
    if (m.warned || d > LORD.warnDistance) continue;
    m.warned = true;
    const { stars, label } = dangerOf(draft, m);
    pushLog(draft, LORD_TEXT.warn(monsterName(m), stars));
    pushLog(draft, label);
    pushEvent(draft, { kind: "danger", at: centerOf(m), id: m.id, stars });
  }
}

/**
 * ぬし専用モンスターの番。行動を使ったら true（使わなければスキルと通常の行動へ）。
 * 住みかにだれもいなければ、真ん中へ戻って休み、HP を回復する。だれかが入ると目覚め（そのターンは動かない）、予告攻撃を数えながら戦う。
 * @param {GameState} draft
 * @param {Rng} rng
 * @param {Monster} m
 * @param {(draft: GameState, unit: Monster, goal: Point) => boolean} stepToward
 * @returns {boolean}
 */
export function lordTurn(draft, rng, m, stepToward) {
  const info = lordInfo(m.species);
  const room = m.lair;
  if (!info || !room) return false;
  const party = [draft.player, ...draft.allies].filter((u) => inRoom(room, u));
  const max = monsterStats(m).hp;
  if (party.length === 0) {
    m.omen = undefined;
    m.still = true;
    m.hp = Math.min(max, m.hp + Math.ceil(max * LORD.heal));
    if (distance(m, roomCenter(room)) > 0) stepToward(draft, m, roomCenter(room));
    return true;
  }
  if (m.still) {
    m.still = false;
    m.charge = 1;
    pushLog(draft, LORD_TEXT.line(monsterName(m), info.line));
    pushEvent(draft, { kind: "notice", at: centerOf(m), id: m.id });
    pushEvent(draft, { kind: "bossRoom", name: monsterName(m) });
    return true;
  }
  const rage = m.hp <= max * LORD.rage;
  if (rage && !m.enraged) {
    m.enraged = true;
    pushLog(draft, LORD_TEXT.rage(monsterName(m)));
    pushEvent(draft, { kind: "effect", at: centerOf(m), effect: "boost" });
  }
  if (m.omen) {
    if (m.omen.turn >= draft.turn) return true;
    const { cells } = m.omen;
    m.omen = undefined;
    const again = info.style === "laser" && !m.diagonal; // 十字のあと、すぐに斜め
    if (info.style === "laser") m.diagonal = again;
    m.charge = again ? 0 : info.interval - (rage ? 1 : 0);
    pushLog(draft, LORD_TEXT.act(monsterName(m), info.blast));
    strikeCells(draft, rng, m, cells, info.power * (rage ? LORD.ragePower : 1), LORD.allyRate);
    return true;
  }
  if ((m.charge ?? 0) > 0) { m.charge = (m.charge ?? 0) - 1; return false; }
  if (info.style === "vortex") pullIn(draft, m, party);
  const cells = leaveWayOut(draft, omenCells(draft, rng, m, room, party), info.delay);
  m.omen = { cells, turn: draft.turn + info.delay - 1 };
  pushLog(draft, LORD_TEXT.act(monsterName(m), info.omen));
  pushEvent(draft, { kind: "omen", cells });
  return true;
}

/**
 * 主人公が delay 手で出られる赤くないマスが 1 つもなければ、行けるうちいちばん遠いマスを予告から外す（よけられない攻撃にしない）。
 * @param {GameState} draft
 * @param {Point[]} cells
 * @param {number} delay
 * @returns {Point[]}
 */
function leaveWayOut(draft, cells, delay) {
  const { width, height } = draft.map;
  /** @param {Point} from @param {Point} to */
  const canPass = (from, to) => canStep(draft.map, from, to) && !draft.monsters.some((o) => covers(o, to));
  const dist = distanceField(draft.player, { width, height, canPass, limit: delay });
  const at = (/** @type {Point} */ p) => dist[p.y * width + p.x];
  const marked = new Set(cells.map((p) => p.y * width + p.x));
  if (dist.some((d, i) => d >= 0 && d <= delay && !marked.has(i))) return cells;
  const far = cells.reduce((a, p) => (at(p) > at(a) ? p : a));
  return cells.filter((p) => p !== far);
}

/** 部屋の中の相手を、体の手前まで引き寄せる @param {GameState} draft @param {Monster} m @param {Point[]} party */
function pullIn(draft, m, party) {
  const c = centerOf(m);
  for (const u of party) {
    for (let i = 0; i < LORD.vortex.pull; i++) {
      const to = { x: u.x + Math.sign(Math.trunc(c.x - u.x)), y: u.y + Math.sign(Math.trunc(c.y - u.y)) };
      if (covers(m, to) || isOccupied(draft, to) || !canStep(draft.map, u, to)) break;
      u.x = to.x;
      u.y = to.y;
    }
  }
}

/**
 * 予告するマス。
 * @param {GameState} draft
 * @param {Rng} rng
 * @param {Monster} m
 * @param {Room} room
 * @param {Point[]} party 部屋にいる主人公と仲間
 * @returns {Point[]}
 */
function omenCells(draft, rng, m, room, party) {
  const style = lordInfo(m.species)?.style;
  const c = centerOf(m);
  const hero = draft.player;
  const cells = floorOf(draft, room).filter((p) => !covers(m, p));
  if (style === "breath") {
    const near = party.reduce((a, u) => (distance(u, m) < distance(a, m) ? u : a));
    const [vx, vy] = [near.x - c.x, near.y - c.y];
    const len = Math.hypot(vx, vy) || 1;
    return cells.filter((p) => {
      const along = ((p.x - c.x) * vx + (p.y - c.y) * vy) / len;
      return along > 0 && Math.abs((p.x - c.x) * vy - (p.y - c.y) * vx) / len <= 1 + along * 0.3;
    });
  }
  if (style === "laser") {
    return cells.filter((p) => {
      const [dx, dy] = [Math.abs(p.x - c.x), Math.abs(p.y - c.y)];
      return m.diagonal ? Math.abs(dx - dy) < 1 : Math.min(dx, dy) < 1;
    });
  }
  if (style === "vortex") return cells.filter((p) => distance(m, p) <= LORD.vortex.radius);
  if (style === "reap") { // 主人公が 3 手で入れる所に、安全な場所を 1 つは置く
    const dist = walkDistances(draft.map, hero, 3);
    const close = cells.filter((p) => dist[p.y * draft.map.width + p.x] >= 2 && !isOccupied(draft, p));
    const safe = [rng.pick(close.length > 0 ? close : cells), ...Array.from({ length: LORD.safe - 1 }, () => rng.pick(cells))];
    return cells.filter((p) => !safe.some((s) => distance(s, p) <= 1));
  }
  const feet = (/** @type {Point} */ p) => party.some((u) => Math.abs(u.x - p.x) + Math.abs(u.y - p.y) <= 1);
  return cells.filter((p) => {
    const star = rng.chance(LORD.meteor);
    return feet(p) || (star && distance(p, hero) > 1);
  });
}
