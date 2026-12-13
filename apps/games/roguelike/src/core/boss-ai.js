// 大ボス（GD 25・33 章）: 冒険ごとの選び方、ボス部屋の支度、燭台、予告つきの範囲攻撃。ほかのギミックは boss-gimmicks.js、HP の関門は boss-gate.js。
import { DIRECTIONS, step } from "@kit/grid";
import { MESSAGES } from "../data/messages.js";
import { BOSS_CHOICES, bossInfo } from "../data/bosses.js";
import { contact, covers, distance } from "./body.js";
import { monsterName } from "./monster.js";
import { canStep, isWalkable } from "./map.js";
import { isOccupied } from "./units.js";
import { rollDamage } from "./combat.js";
import { playerPower, allyPower, monsterPower } from "./effective.js";
import { hurtParty } from "./actions.js";
import { pushEvent, pushLog } from "./log.js";
import { galeTurn } from "./boss-gale.js";
import { armorTurn, broodTurn, darkTurn, flinchBoss } from "./boss-gimmicks.js";

/** @typedef {import("./reduce.js").GameState} GameState */
/** @typedef {import("./monster.js").Monster} Monster */
/** @typedef {import("./monster.js").Ally} Ally */
/** @typedef {import("@kit/rng").Rng} Rng */
/** @typedef {import("@kit/grid").Point} Point */
/** @typedef {{ x: number, y: number, lit: boolean }} Candle 燭台（ボス部屋の仕掛け） */

/**
 * 冒険の大ボスを選ぶ（BOSS_CHOICES から 1 体）。forced があればそれ（開発用）。rng は 1 回進む（forced でも同じ）。
 * @param {Rng} rng
 * @param {string} [forced]
 * @returns {string}
 */
export function pickBoss(rng, forced) {
  const picked = rng.pick(BOSS_CHOICES);
  return forced && BOSS_CHOICES.includes(forced) ? forced : picked;
}

/**
 * ボス部屋の支度: 暗闇のボスなら部屋の 4 隅の内側に消えた燭台（ほかは空）。鎧のボスは鎧を着る。
 * @param {GameState} draft
 * @param {import("./dungeon.js").Room} room
 * @param {Monster} boss
 * @param {Point} [inset] 燭台を置く、角からの内側のマス数
 */
export function setupBossRoom(draft, room, boss, inset = { x: 1, y: 1 }) {
  draft.candles = [];
  const info = bossInfo(boss.species);
  if (info?.style === "armor") boss.armor = info.layers ?? 0;
  if (info?.style !== "dark") return;
  const xs = [room.x + inset.x, room.x + room.w - 1 - inset.x];
  const ys = [room.y + inset.y, room.y + room.h - 1 - inset.y];
  for (const y of ys) for (const x of xs) if (isWalkable(draft.map, { x, y })) draft.candles.push({ x, y, lit: false });
}

/**
 * 主人公か仲間が乗っている消えた燭台を灯す（駒が乗っている燭台は隣でよい。プレイヤーの行動のあとに呼ぶ）。すべて灯ったら暗闇のボスがひるむ。
 * @param {GameState} draft
 */
export function lightCandles(draft) {
  if (draft.candles.length === 0) return;
  const party = [draft.player, ...draft.allies];
  let changed = false;
  draft.candles = draft.candles.map((c) => {
    const blocked = draft.monsters.some((m) => covers(m, c)); // ボスなどが乗っている燭台は、隣に立てば灯る
    if (c.lit || !party.some((u) => (u.x === c.x && u.y === c.y) || (blocked && distance(u, c) <= 1))) return c;
    changed = true;
    pushLog(draft, MESSAGES.candleLit);
    pushEvent(draft, { kind: "effect", at: { x: c.x, y: c.y }, effect: "boost" });
    return { ...c, lit: true };
  });
  if (!changed || !draft.candles.every((c) => c.lit)) return;
  const boss = draft.monsters.find((m) => bossInfo(m.species)?.style === "dark");
  if (boss) flinchBoss(draft, boss);
}

/**
 * 大ボスの戦い方。このターンの行動を使ったら true（使わなければ通常の行動へ）。部屋に入るまでは何もしない。
 * @param {GameState} draft
 * @param {Rng} rng
 * @param {Monster} m
 * @returns {boolean}
 */
export function bossAction(draft, rng, m) {
  const info = bossInfo(m.species);
  if (!info || !draft.bossMet) return false;
  switch (info.style) {
    case "armor": return armorTurn(draft, rng, m, info);
    case "gale": return galeTurn(draft, rng, m, info, () => omenTurn(draft, rng, m, info), (cells, power) => strikeCells(draft, rng, m, cells, power, info.allyRate));
    case "brood": return broodTurn(draft, rng, m, info);
    case "dark": return darkTurn(draft, m, info);
    default: return false;
  }
}

/**
 * 予告と範囲攻撃（GD 25 章）: 予告があり、予告したターンより後なら、予告したマスにいる相手へ撃つ（当たらなくても予告は消える）。
 * 予告がなく charge が 0 で range 以内に相手がいれば、いちばん近い相手の足元を中心に予告する。volley なら range 以内のほかの相手の足元も（主人公が 1 歩でよけられなくなる分は除く）。
 * 行動を使ったら true（swift なら予告は行動に数えず、続けて動ける）。
 * @param {GameState} draft
 * @param {Rng} rng
 * @param {Monster} m
 * @param {import("../data/bosses.js").BossInfo} info
 * @returns {boolean}
 */
export function omenTurn(draft, rng, m, info) {
  if (m.omen) {
    if (m.omen.turn >= draft.turn) return true; // 予告したターンは構えたまま
    const cells = m.omen.cells;
    m.omen = undefined;
    m.charge = info.interval ?? 0;
    pushLog(draft, MESSAGES.bossBlast(monsterName(m)));
    strikeCells(draft, rng, m, cells, info.power ?? 1, info.allyRate);
    return true;
  }
  if ((m.charge ?? 0) > 0) { m.charge = (m.charge ?? 0) - 1; return false; }
  const foes = [draft.player, ...draft.allies].filter((u) => distance(u, m) <= (info.range ?? 0));
  if (foes.length === 0) return false;
  const target = foes.reduce((a, u) => (distance(u, m) < distance(a, m) ? u : a));
  let cells = blastCells(draft, target, info.radius ?? 0);
  for (const u of info.volley ? foes.filter((f) => f !== target) : []) {
    const more = [...cells, ...blastCells(draft, u, info.radius ?? 0).filter((p) => !cells.some((c) => c.x === p.x && c.y === p.y))];
    if (canDodge(draft, more)) cells = more;
  }
  m.omen = { cells, turn: draft.turn };
  pushLog(draft, MESSAGES.bossOmen(monsterName(m)));
  pushEvent(draft, { kind: "omen", cells });
  return !info.swift;
}

/**
 * at を中心に縦横の歩数 r 以内の、通れるマス。
 * @param {GameState} draft
 * @param {Point} at
 * @param {number} r
 * @returns {Point[]}
 */
function blastCells(draft, at, r) {
  /** @type {Point[]} */
  const cells = [];
  for (let dy = -r; dy <= r; dy++) {
    for (let dx = -r; dx <= r; dx++) {
      const p = { x: at.x + dx, y: at.y + dy };
      if (Math.abs(dx) + Math.abs(dy) <= r && isWalkable(draft.map, p)) cells.push(p);
    }
  }
  return cells;
}

/**
 * 主人公が cells の外にいるか、1 歩で外の空いたマスへ出られるか。
 * @param {GameState} draft
 * @param {readonly Point[]} cells
 * @returns {boolean}
 */
function canDodge(draft, cells) {
  const inside = (/** @type {Point} */ p) => cells.some((c) => c.x === p.x && c.y === p.y);
  const me = draft.player;
  return !inside(me) || DIRECTIONS.some((d) => { const p = step(me, d); return canStep(draft.map, me, p) && !isOccupied(draft, p) && !inside(p); });
}

/**
 * 予告したマスにいる主人公と仲間すべてに、攻撃 × power のダメージ（必ず当たる）。
 * @param {GameState} draft
 * @param {Rng} rng
 * @param {Monster} m
 * @param {Point[]} cells
 * @param {number} power
 * @param {number} [allyRate] 仲間が受ける割合（既定は 1）
 */
export function strikeCells(draft, rng, m, cells, power, allyRate = 1) {
  pushEvent(draft, { kind: "blast", cells });
  const atk = monsterPower(m).atk * power;
  for (const u of [draft.player, ...draft.allies]) {
    if (draft.status !== "playing" || !cells.some((c) => c.x === u.x && c.y === u.y)) continue;
    const isPlayer = u === draft.player;
    const def = isPlayer ? playerPower(draft).def : allyPower(/** @type {Ally} */ (u)).def;
    const damage = Math.max(1, Math.round(rollDamage(rng, atk, def) * (isPlayer ? 1 : allyRate)));
    pushEvent(draft, { kind: "attack", ...contact(m, u), attacker: m.id, target: isPlayer ? "player" : /** @type {Ally} */ (u).id, hit: true, damage });
    pushLog(draft, isPlayer ? MESSAGES.enemyHit(monsterName(m), damage) : MESSAGES.enemyHitAlly(monsterName(m), monsterName(/** @type {Ally} */ (u)), damage));
    hurtParty(draft, u, damage);
  }
}
