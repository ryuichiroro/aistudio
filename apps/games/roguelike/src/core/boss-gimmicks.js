// 大ボスのギミック（GD 33 章）: 鎧と突進・風と舞い上がり・3 形態と卵・暗闇と燭台。boss-ai.js の bossAction から呼ぶ。関門は boss-gate.js。
import { DIRECTIONS, delta, step } from "@kit/grid";
import { BOSS_TEXT, bossInfo } from "../data/bosses.js";
import { around, cellsOf, centerOf, covers, distance } from "./body.js";
import { createMonster, enemyHpRate, floorScale, foePower, monsterName, rollLevel, speciesForFloor } from "./monster.js";
import { isWalkable, tileAt } from "./map.js";
import { TILE } from "../data/dungeon.js";
import { canStand, isOccupied } from "./units.js";
import { enemyAttack } from "./actions.js";
import { pushEvent, pushLog } from "./log.js";
import { dirToward } from "./midboss-guard.js";
import { WIND_DIRS, unlockGate } from "./boss-gate.js";

/** @typedef {import("./reduce.js").GameState} GameState */
/** @typedef {import("./reduce.js").Player} Player */
/** @typedef {import("./monster.js").Monster} Monster */
/** @typedef {import("./monster.js").Ally} Ally */
/** @typedef {import("../data/bosses.js").BossInfo} BossInfo */
/** @typedef {import("@kit/rng").Rng} Rng */
/** @typedef {import("@kit/grid").Point} Point */

/**
 * ボス部屋の中か。
 * @param {GameState} draft
 * @param {Point} p
 */
function inRoom(draft, p) {
  const r = draft.bossRoom;
  return !!r && p.x >= r.x && p.x < r.x + r.w && p.y >= r.y && p.y < r.y + r.h;
}

/**
 * m の体を p（左上のマス）に置くと、全部がボス部屋の通れるマスに入るか（駒は見ない）。
 * @param {GameState} draft
 * @param {Monster} m
 * @param {Point} p
 */
function bodyFits(draft, m, p) {
  return cellsOf({ x: p.x, y: p.y, size: m.size }).every((c) => inRoom(draft, c) && isWalkable(draft.map, c));
}

/**
 * いちばん近い相手（主人公か仲間）。
 * @param {GameState} draft
 * @param {Point} from
 * @returns {Player | Ally}
 */
function nearestFoe(draft, from) {
  return [draft.player, ...draft.allies].reduce((a, u) => (distance(u, from) < distance(a, from) ? u : a));
}

/**
 * 鎧のボス: every ターンごとに、いちばん近い相手の方向へ壁まで突進する列を予告し、次のターンに突進する。
 * 列の上の相手は power 倍で打たれる。主人公に当たれば止まり、主人公がよけていれば（仲間ははね飛ばして）壁にぶつかり、stun ターン気絶して鎧が 1 層はがれ、関門で止まっていれば解ける。
 * @param {GameState} draft
 * @param {Rng} rng
 * @param {Monster} m
 * @param {BossInfo} info
 * @returns {boolean}
 */
export function armorTurn(draft, rng, m, info) {
  if (m.omen) {
    if (m.omen.turn >= draft.turn) return true;
    const cells = m.omen.cells;
    const path = m.omen.path ?? cells;
    const party = [draft.player, ...draft.allies];
    const hit = new Set();
    m.omen = undefined;
    pushLog(draft, BOSS_TEXT.dash(monsterName(m)));
    pushEvent(draft, { kind: "blast", cells });
    let blocked = false;
    for (const at of path) {
      const on = party.filter((u) => covers({ ...at, size: m.size }, u));
      for (const foe of on.filter((u) => !hit.has(u))) { // 通り道の相手は 1 回ずつ打たれる（仲間ははね飛ばして進む）
        hit.add(foe);
        powerAttack(draft, rng, m, foe, info.power ?? 1);
        if (draft.status !== "playing") return true;
      }
      if (on.includes(draft.player)) return true; // 主人公に当たったら止まる
      if (blocked) continue;
      if (canStand(draft, m, at)) { m.x = at.x; m.y = at.y; }
      else if (on.length === 0) blocked = true;
    }
    m.sleep = info.stun ?? 0;
    pushLog(draft, BOSS_TEXT.crash(monsterName(m)));
    pushEvent(draft, { kind: "effect", at: centerOf(m), effect: "bind" });
    if ((m.armor ?? 0) > 0) {
      m.armor = (m.armor ?? 0) - 1;
      pushLog(draft, BOSS_TEXT.peel(monsterName(m), m.armor));
    }
    unlockGate(draft, m);
    return true;
  }
  m.charge = (m.charge ?? 0) + 1;
  if (m.charge < (info.every ?? 1)) return false;
  if (!inRoom(draft, draft.player)) return false; // 部屋の外へは突進しない（入口の前で気絶してふさぐため。GD 100 章）
  const dir = dirToward(m, nearestFoe(draft, m));
  if (!dir) return false;
  /** 体の左上のマスの通り道 @type {Point[]} */
  const path = [];
  for (let p = step(m, dir); bodyFits(draft, m, p); p = step(p, dir)) path.push(p);
  /** @type {Point[]} */
  const cells = [];
  for (const c of path.flatMap((p) => cellsOf({ ...p, size: m.size }))) if (!covers(m, c) && !cells.some((o) => o.x === c.x && o.y === c.y)) cells.push(c);
  if (path.length < 2) return backOff(draft, m); // 壁が近すぎる・相手が部屋の外: 部屋の中ほどへ下がって構え直す
  m.charge = 0;
  m.omen = { cells, path, turn: draft.turn };
  pushLog(draft, BOSS_TEXT.dashOmen(monsterName(m)));
  pushEvent(draft, { kind: "omen", cells });
  return true;
}

/**
 * 部屋の中心へ 1 歩下がる（空いている隣のうち中心にいちばん近いマス。下がれたら true）。
 * @param {GameState} draft
 * @param {Monster} m
 * @returns {boolean}
 */
function backOff(draft, m) {
  const r = draft.bossRoom;
  if (!r) return false;
  const center = { x: r.x + Math.floor(r.w / 2), y: r.y + Math.floor(r.h / 2) };
  const to = DIRECTIONS.map((d) => step(m, d)).filter((p) => bodyFits(draft, m, p) && canStand(draft, m, p) && distance(p, center) < distance({ x: m.x, y: m.y }, center))
    .sort((a, b) => distance(a, center) - distance(b, center))[0];
  if (!to) return false;
  m.x = to.x;
  m.y = to.y;
  return true;
}

/**
 * 風のボス: 舞い上がっている間は範囲攻撃だけ（羽根がなくなったら降りて関門が解ける）。windEvery ターンごとに風向きを知らせ、次のターンに全員を push マス押し流す。
 * それ以外は予告つきの範囲攻撃（blast）。
 * @param {GameState} draft
 * @param {Rng} rng
 * @param {Monster} m
 * @param {BossInfo} info
 * @param {() => boolean} blast
 * @returns {boolean}
 */
export function galeTurn(draft, rng, m, info, blast) {
  if (m.aloft) {
    if ((draft.marks ?? []).some((k) => k.kind === "feather")) { blast(); return true; }
    delete m.aloft;
    pushLog(draft, BOSS_TEXT.land(monsterName(m)));
    pushEvent(draft, { kind: "effect", at: centerOf(m), effect: "warp" });
    unlockGate(draft, m);
    return true;
  }
  if (m.wind && m.wind.turn < draft.turn) {
    blow(draft, m.wind.dir, info.push ?? 0);
    m.wind = undefined;
    return true;
  }
  if (!m.wind && (m.gust = (m.gust ?? 0) + 1) >= (info.windEvery ?? Infinity)) {
    m.gust = 0;
    const dir = rng.pick(WIND_DIRS);
    m.wind = { dir, turn: draft.turn };
    pushLog(draft, BOSS_TEXT.windOmen(BOSS_TEXT.dirs[dir]));
    pushEvent(draft, { kind: "phase", at: centerOf(m), name: BOSS_TEXT.windBanner(BOSS_TEXT.dirs[dir]) });
  }
  return blast();
}

/**
 * 主人公と仲間を dir へ最大 n マス押し流す（風下の者から動かす。壁と駒で止まる）。
 * @param {GameState} draft
 * @param {import("@kit/grid").Dir} dir
 * @param {number} n
 */
function blow(draft, dir, n) {
  const v = delta(dir);
  const units = [draft.player, ...draft.allies].sort((a, b) => (b.x * v.x + b.y * v.y) - (a.x * v.x + a.y * v.y));
  for (const u of units) {
    for (let i = 0; i < n; i++) {
      const q = step(u, dir);
      if (!isWalkable(draft.map, q) || isOccupied(draft, q)) break;
      u.x = q.x;
      u.y = q.y;
    }
    pushEvent(draft, { kind: "effect", at: { x: u.x, y: u.y }, effect: "warp" });
  }
  pushLog(draft, BOSS_TEXT.wind);
}

/**
 * 形態の変わるボス: 卵は毎ターン育ち、かえるとその階の雑魚になる（踏むとつぶせる）。blink ターンごとに部屋の中を飛び移り、every ターンごとに隣へ卵を産む（eggs 個まで）。
 * @param {GameState} draft
 * @param {Rng} rng
 * @param {Monster} m
 * @param {BossInfo} info
 * @returns {boolean}
 */
export function broodTurn(draft, rng, m, info) {
  for (const egg of (draft.marks ?? []).filter((k) => k.kind === "egg")) {
    egg.t -= 1;
    if (egg.t > 0 || isOccupied(draft, egg)) continue;
    draft.marks = (draft.marks ?? []).filter((k) => k !== egg);
    const young = createMonster(rng, { id: draft.nextId, species: rng.pick(speciesForFloor(draft.floor)), level: rollLevel(rng, draft.floor), x: egg.x, y: egg.y, scale: floorScale(draft.floor), hpRate: enemyHpRate(draft.floor), power: foePower(draft.floor) });
    draft.monsters.push({ ...young, by: m.id });
    draft.nextId += 1;
    pushLog(draft, BOSS_TEXT.hatch(monsterName(young)));
    pushEvent(draft, { kind: "effect", at: { x: egg.x, y: egg.y }, effect: "warp" });
  }
  if (info.blink && (m.charge = (m.charge ?? 0) + 1) % info.blink === 0) {
    const spots = roomSpots(draft, m).filter((p) => distance({ ...p, size: m.size }, draft.player) >= 3);
    if (spots.length > 0) {
      const to = rng.pick(spots);
      pushEvent(draft, { kind: "effect", at: centerOf(m), effect: "warp" });
      m.x = to.x;
      m.y = to.y;
      pushLog(draft, BOSS_TEXT.flutter(monsterName(m)));
      return true;
    }
  }
  if (!info.every || (m.gust = (m.gust ?? 0) + 1) < info.every) return false;
  if ((draft.marks ?? []).filter((k) => k.kind === "egg").length >= (info.eggs ?? 0)) return false;
  const cells = around(m).filter((p) => tileAt(draft.map, p) === TILE.floor && !isOccupied(draft, p) && !(draft.marks ?? []).some((k) => k.x === p.x && k.y === p.y));
  if (cells.length === 0) return false;
  m.gust = 0;
  const at = rng.pick(cells);
  draft.marks = [...(draft.marks ?? []), { kind: "egg", x: at.x, y: at.y, t: info.hatch ?? 1 }];
  pushLog(draft, BOSS_TEXT.egg(monsterName(m)));
  return true;
}

/**
 * ボス部屋の中で、m の体が収まる空いた場所（左上のマス。燭台には重ならない）。
 * @param {GameState} draft
 * @param {Monster} m
 * @returns {Point[]}
 */
function roomSpots(draft, m) {
  const r = draft.bossRoom;
  /** @type {Point[]} */
  const cells = [];
  if (!r) return cells;
  for (let y = r.y; y < r.y + r.h; y++) for (let x = r.x; x < r.x + r.w; x++) {
    const p = { x, y };
    if (bodyFits(draft, m, p) && canStand(draft, m, p) && !draft.candles.some((c) => covers({ ...p, size: m.size }, c))) cells.push(p);
  }
  return cells;
}

/**
 * 暗闇のボス: ひるみが終わったら煤の息で燭台を全部消す。ひるんでいないときは interval ターンごとに、いちばん近い灯った燭台を 1 つ消す。
 * @param {GameState} draft
 * @param {Monster} m
 * @param {BossInfo} info
 * @returns {boolean}
 */
export function darkTurn(draft, m, info) {
  if (m.exposed !== undefined) {
    if (draft.turn < m.exposed) return false;
    delete m.exposed;
    draft.candles = draft.candles.map((c) => ({ ...c, lit: false }));
    pushLog(draft, BOSS_TEXT.blowOut(monsterName(m)));
    pushEvent(draft, { kind: "blast", cells: draft.candles.map((c) => ({ x: c.x, y: c.y })) });
    return true;
  }
  if (m.locked) return false; // 守りが固まっている間は灯りを消さない（いつまでも解けなくならないように。GD 101 章）
  m.charge = (m.charge ?? 0) + 1;
  if (m.charge % (info.interval ?? 1) !== 0) return false;
  const lit = draft.candles.filter((c) => c.lit);
  if (lit.length === 0) return false;
  const target = lit.reduce((a, c) => (distance(c, m) < distance(a, m) ? c : a));
  draft.candles = draft.candles.map((c) => (c === target ? { ...c, lit: false } : c));
  pushLog(draft, BOSS_TEXT.snuffOne(monsterName(m)));
  pushEvent(draft, { kind: "effect", at: { x: target.x, y: target.y }, effect: "warp" });
  return true;
}

/**
 * 燭台がすべて灯った: 暗闇のボスがひるむ（flinch ターン動かず、大きなダメージが通る）。関門で止まっていれば解ける。
 * @param {GameState} draft
 * @param {Monster} m
 */
export function flinchBoss(draft, m) {
  const info = /** @type {BossInfo} */ (bossInfo(m.species));
  if (m.exposed !== undefined) return;
  m.sleep = info.flinch ?? 0;
  m.exposed = draft.turn + (info.flinch ?? 0) + 1;
  pushLog(draft, BOSS_TEXT.flinch(monsterName(m)));
  pushEvent(draft, { kind: "effect", at: centerOf(m), effect: "sleep" });
  unlockGate(draft, m);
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
