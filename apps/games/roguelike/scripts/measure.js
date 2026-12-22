// 自動プレイを 1 回遊んで、調整に使う数を細かく記録する（balance.js から使う）。core の state と events を見るだけで、ゲームは変えない。
import { createGame, reduce } from "../src/core/reduce.js";
import { speciesById } from "../src/data/monsters.js";
import { lockClasses } from "../src/core/class-lock.js";
import { playerPower } from "../src/core/effective.js";
import { bagTotal } from "../src/core/bag.js";
import { canSee } from "../src/core/vision.js";
import { FLOORS, PLAYER, RECRUIT, SATIETY } from "../src/data/rules.js";
import { STYLES, decide } from "./bot.js";

/** @typedef {import("../src/core/reduce.js").GameState} GameState */
/** @typedef {import("../src/core/reduce.js").Action} Action */
/** @typedef {import("../src/core/monster.js").Monster} Monster */
/** @typedef {{ floor: number, turn: number, level: number, allies: number, satiety: number, hp: number, atk: number, def: number, items: number }} FloorEntry 階に着いたときの様子（items は床のアイテムの数） */
/** @typedef {{ species: string, level: number, allies: number, won: boolean, turns: number }} MidFight 中ボス戦（気づかれてから） */
/** 大ボス戦（主人公が初めて見てから。turns は終わるまで）。hpLeft は終わったときの主人公の HP の割合 @typedef {{ level: number, won: boolean, turns: number, hpLeft: number }} BossFight */
/**
 * 1 回の冒険の記録。cause は倒れた原因: kind（foe 普通の敵 / mid 中ボス / boss 大ボス / hunger 空腹 / other）と種族 id、
 * ailed はそのとき毒・眠り・足止めだったもの。picked・used はアイテム id → 数。lowSatiety は満腹度が警告の値まで減った回数、starved は 0 になった回数
 * @typedef {object} RunRecord
 * @property {number} seed
 * @property {"cleared" | "dead" | "stuck"} result
 * @property {number} floor
 * @property {number} turns
 * @property {number} level
 * @property {number} kills
 * @property {FloorEntry[]} floors
 * @property {{ kind: "foe" | "mid" | "boss" | "hunger" | "other", species: string, ailed: string[] } | null} cause
 * @property {Record<number, MidFight>} mids
 * @property {string} boss
 * @property {BossFight | null} [bossFight] 大ボスを見ていなければ null（前の版の記録には無い）
 * @property {Record<string, number>} picked
 * @property {Record<string, number>} used
 * @property {string[]} left 終わったときの持ち物
 * @property {{ weapon: string | null, armor: string | null, accessory: string | null }} equipment
 * @property {number} lowSatiety
 * @property {number} starved
 * @property {number[]} offers 階ごとの申し出の回数（0 番目が 1 階）
 * @property {number} recruits
 * @property {number} alliesLost
 * @property {number} [alliesLost1F] 1 階で仲間が倒れた回数（前の版の記録には無い。partyFull も）
 * @property {{ floor: number, turn: number } | null} [partyFull] 仲間が初めて枠いっぱいそろった階とターン
 * @property {number} alliesAtEnd
 * @property {number} shiny 見かけた色違いの数
 * @property {number} nushi 見かけたぬしの数
 */

/** 1 回の冒険の上限ターンと、何も進まないまま続けるターン数（どちらも超えたら打ち切り） */
const TURN_LIMIT = 8000;
const STALL_TURNS = 400;

/**
 * seed の冒険を style の遊び方で 1 回遊び、記録を返す。同じ引数なら同じ結果。
 * @param {number} seed
 * @param {keyof typeof STYLES} style
 * @param {boolean} [quiet] ログを省く（既定。速いだけで記録は同じ）
 * @param {import("../src/data/dungeons.js").DungeonId} [dungeon] 挑むダンジョン（既定は通常）
 * @param {boolean} [locked] 仲間のクラスをロックして始めるか（まっさらな保存データと同じ。既定は解放済み）
 * @returns {RunRecord}
 */
export function measureRun(seed, style, quiet = true, dungeon = "normal", locked = false) {
  let s = createGame(seed, { dungeon });
  if (locked) s = lockClasses(s);
  if (quiet) s = { ...s, quiet, log: [] };
  /** @type {RunRecord} */
  const r = {
    seed, result: "stuck", floor: 1, turns: 0, level: 1, kills: 0, floors: [entry(s)], cause: null, mids: {}, boss: "", bossFight: null, picked: Object.fromEntries(PLAYER.startItems.map((k) => [k, PLAYER.startItems.filter((x) => x === k).length])), used: {}, left: [],
    equipment: { weapon: null, armor: null, accessory: null }, lowSatiety: 0, starved: 0, offers: Array.from({ length: FLOORS.last }, () => 0), recruits: 0, alliesLost: 0, alliesLost1F: 0, partyFull: null, alliesAtEnd: 0, shiny: 0, nushi: 0,
  };
  /** @type {Set<number>} 見かけた色違い・ぬしの id */
  const met = new Set();
  let mark = "";
  let since = 0;
  while (s.status === "playing" && s.turn < TURN_LIMIT && s.turn - since < STALL_TURNS) {
    const before = s;
    /** @type {Action} */
    let action = decide(s, STYLES[style]);
    s = reduce(before, action);
    if (s === before) { action = { type: "wait" }; s = reduce(before, action); }
    record(r, before, s, action, met);
    const next = progressKey(s);
    if (next !== mark) { mark = next; since = s.turn; }
  }
  return {
    ...r, result: s.status === "cleared" ? "cleared" : s.status === "dead" ? "dead" : "stuck", floor: s.floor, turns: s.turn, level: s.player.level, kills: s.kills,
    left: s.inventory, equipment: s.player.equipment, recruits: s.recruits, alliesAtEnd: s.allies.length,
  };
}

/** @param {GameState} s @returns {FloorEntry} */
function entry(s) {
  const v = playerPower(s);
  return { floor: s.floor, turn: s.turn, level: s.player.level, allies: s.allies.length, satiety: s.player.satiety, hp: v.hp, atk: v.atk, def: v.def, items: s.items.length };
}

/** @param {GameState} s 進んだかを見る印（階・倒した数・アイテム・強敵の HP） */
function progressKey(s) {
  return [s.floor, s.kills, s.items.length, s.inventory.length, ...s.monsters.filter(strong).map((m) => `${m.hp}/${m.gate ?? 0}`)].join(",");
}

/** @param {Monster} m */
const strong = (m) => m.home !== null || speciesById(m.species).boss === true;

/**
 * 1 手の前後を見比べて r に書き足す。
 * @param {RunRecord} r
 * @param {GameState} before
 * @param {GameState} s
 * @param {Action} action
 * @param {Set<number>} met
 */
function record(r, before, s, action, met) {
  const count = (/** @type {Record<string, number>} */ map, /** @type {string} */ id) => { map[id] = (map[id] ?? 0) + 1; };
  if (action.type === "use") { // 眠っていて使えなかったターンは数えない
    const id = before.inventory[action.index];
    const have = (/** @type {GameState} */ x) => bagTotal(x, id);
    if (have(s) < have(before)) count(r.used, id);
  }
  if (s.floor !== before.floor) r.floors.push(entry(s));
  else for (const it of before.items) if (it.x === s.player.x && it.y === s.player.y && !s.items.some((o) => o.x === it.x && o.y === it.y)) count(r.picked, it.kind);
  if (s.offer && !before.offer) r.offers[s.floor - 1] += 1;
  const swallowed = s.monsters.flatMap((m) => (m.swallowed ? [m.swallowed.ally.id] : []));
  if (action.type !== "recruit" && action.type !== "fuse") {
    const lost = before.allies.filter((a) => !s.allies.some((b) => b.id === a.id) && !swallowed.includes(a.id)).length;
    r.alliesLost += lost;
    if (before.floor === 1) r.alliesLost1F = (r.alliesLost1F ?? 0) + lost;
  }
  if (!r.partyFull && s.allies.length >= RECRUIT.maxAllies) r.partyFull = { floor: s.floor, turn: s.turn };
  const [low, , zero] = SATIETY.warnAt;
  if (before.player.satiety > low && s.player.satiety <= low) r.lowSatiety += 1;
  if (before.player.satiety > zero && s.player.satiety <= zero) r.starved += 1;
  for (const m of s.monsters) {
    if ((!m.shiny && !m.nushi) || met.has(m.id) || !canSee(s.map, s.player, m)) continue;
    met.add(m.id);
    if (m.shiny) r.shiny += 1;
    if (m.nushi) r.nushi += 1;
  }
  const mid = s.monsters.find((m) => m.home && !m.shade && m.alert !== undefined);
  if (mid && !r.mids[s.floor]) r.mids[s.floor] = { species: mid.species, level: s.player.level, allies: s.allies.length, won: false, turns: s.turn };
  const fight = r.mids[s.floor];
  if (fight && !fight.won && s.status !== "dead" && !s.monsters.some((m) => m.home)) { fight.won = true; fight.turns = s.turn - fight.turns; }
  if (!r.boss && s.bossRoom) r.boss = s.monsters.find((m) => speciesById(m.species).boss)?.species ?? "";
  const metTurn = s.monsters.find((m) => speciesById(m.species).boss)?.metTurn;
  if (!r.bossFight && metTurn !== undefined) r.bossFight = { level: s.player.level, won: false, turns: metTurn, hpLeft: 0 };
  if (r.bossFight && s.status !== "playing") r.bossFight = { ...r.bossFight, won: s.status === "cleared", turns: s.turn - r.bossFight.turns, hpLeft: Math.max(0, s.player.hp) / playerPower(s).hp };
  if (s.status === "dead") r.cause = causeOf(before, s);
}

/**
 * 倒れた原因: そのターンに最後に主人公へ当てた敵。いなければ空腹、それでもなければ近くの強敵の技。
 * @param {GameState} before
 * @param {GameState} s
 * @returns {NonNullable<RunRecord["cause"]>}
 */
function causeOf(before, s) {
  const ail = before.player.ail;
  const ailed = /** @type {const} */ (["sleep", "poison", "bind"]).filter((k) => ail[k] > 0);
  const hits = s.events.flatMap((e) => (e.kind === "attack" && e.target === "player" && e.hit && e.attacker !== "player" ? [e.attacker] : []));
  const all = [...s.monsters, ...before.monsters];
  const by = all.find((m) => m.id === hits.at(-1)) ?? (s.player.satiety <= 0 ? null : all.find(strong) ?? null);
  if (!by) return { kind: s.player.satiety <= 0 ? "hunger" : "other", species: "", ailed };
  return { kind: speciesById(by.species).boss ? "boss" : by.home || by.shade ? "mid" : "foe", species: by.species, ailed };
}
