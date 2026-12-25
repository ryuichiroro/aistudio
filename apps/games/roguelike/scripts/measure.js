// 自動プレイを 1 回遊んで、調整に使う数を細かく記録する（balance.js から使う）。core の state と events を見るだけで、ゲームは変えない。
import { reduce } from "../src/core/reduce.js";
import { MESSAGES } from "../src/data/messages.js";
import { measurementStart } from "./balance-stock.js";
import { allyDowns, heroKiller, recordZap } from "./balance-events.js";
import { speciesById } from "../src/data/monsters.js";
import { during, isFull, settle, startWith } from "./balance-conditions.js";
import { burnCount, recordBurn } from "./balance-burn.js";
import { pushCount, recordPush } from "./balance-push.js";
import { heroCount, recordHero } from "./balance-hero.js";
import { chainTally, recordChain } from "./balance-chain.js";
import { heroDown, quickDowns } from "./balance-quick.js";
import { matesFor, withBestMates } from "./balance-mates.js";
import { recordSkills } from "./balance-sum.js";
import { allyPower, playerPower } from "../src/core/effective.js";
import { bagTotal } from "../src/core/bag.js";
import { canSee } from "../src/core/vision.js";
import { FLOORS, PLAYER, RECRUIT, SATIETY } from "../src/data/rules.js";
import { STYLES, decide } from "./bot.js";

/** @typedef {import("../src/core/reduce.js").GameState} GameState */
/** @typedef {import("../src/core/reduce.js").Action} Action */
/** @typedef {import("../src/core/monster.js").Monster} Monster */
/** condition は仲間のクラスのロックなどの条件（既定は解放済み）、art は必ず覚える大技の id（省けばシードで半々）、skill は候補に出たら必ず覚える技の id、passive は候補に出たら必ず選ぶパッシブの id、species はストックから同行する種族の id、best は優秀な仲間を上限まで連れて行くか（balance-mates.js） @typedef {{ best?: boolean, condition?: import("./balance-conditions.js").Condition, species?: string, hero?: import("../src/data/hero-look.js").HeroId, art?: string, skill?: string, passive?: string }} RunOptions */
/** @typedef {{ floor: number, turn: number, level: number, allies: number, satiety: number, hp: number, atk: number, def: number, items: number }} FloorEntry 階に着いたときの様子（items は床のアイテムの数） */
/** @typedef {{ species: string, level: number, allies: number, won: boolean, turns: number }} MidFight 中ボス戦（気づかれてから） */
/** 大ボス戦（主人公が初めて見てから。turns は終わるまで）。hpLeft は終わったときの主人公の HP の割合 @typedef {{ level: number, won: boolean, turns: number, hpLeft: number }} BossFight */
/**
 * 1 回の冒険の記録。cause は倒れた原因: kind（foe 普通の敵 / mid 中ボス / boss 大ボス / hunger 空腹 / other）と種族 id、
 * ailed はそのとき毒・眠り・足止め・炎上だったもの。picked・used はアイテム id → 数。lowSatiety は満腹度が警告の値まで減った回数、starved は 0 になった回数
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
 * @property {import("./balance-events.js").AllyDown[]} [downs]
 * @property {import("./balance-quick.js").QuickDown[]} [quick] HP 満タンから 1 ターンで倒れた仲間
 * @property {import("./balance-quick.js").HeroDown | null} [last] 主人公が倒れたターンのとどめ
 * @property {import("./balance-events.js").ZapRecord} [zap]
 * @property {string | null} [killer] とどめを刺した種族。不明なら null
 * @property {{ species: string, firstDown: number | null, atEnd: boolean }} [stock]
 * @property {import("./balance-mates.js").Mate[]} [mates] 連れて行った優秀な仲間（best の計測だけ）
 * @property {import("./balance-sum.js").SkillUses} [skills] 技の使用回数（前の版の記録には無い）
 * @property {number} alliesLost
 * @property {number} [alliesLost1F] 1 階で仲間が倒れた回数（前の版の記録には無い。partyFull も）
 * @property {{ floor: number, turn: number } | null} [partyFull] 仲間が初めて枠いっぱいそろった階とターン
 * @property {number} alliesAtEnd
 * @property {number} shiny 見かけた色違いの数
 * @property {number} nushi 見かけたぬしの数
 * @property {import("./balance-hero.js").HeroCount} [hero] 主人公の特性・専用技・大技を使えた数（主人公を指定した計測だけ）
 * @property {import("./balance-push.js").PushCount} [push] 主人公が押した敵をぶつけた回数（前の版の記録には無い）
 * @property {import("./balance-chain.js").ChainCount} [chain] 技つなぎを続けた数（前の版の記録には無い）
 * @property {import("./balance-burn.js").BurnCount} [burn] 炎上と毒のかかり方と効き目（前の版の記録には無い）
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
 * @param {RunOptions} [options]
 * @returns {RunRecord}
 */
export function measureRun(seed, style, quiet = true, dungeon = "normal", { condition = "open", species, hero, art, skill, passive, best } = {}) {
  const start = measurementStart(seed, dungeon, species, hero);
  let s = startWith(best ? withBestMates(start, seed) : start, condition);
  let full = false;
  const stockId = species ? s.allies[0].stockId : undefined;
  /** @type {Set<import("../src/core/log.js").UnitRef>} */
  const bound = new Set();
  if (quiet) s = { ...s, quiet, log: [] };
  /** @type {RunRecord} */
  const r = {
    seed, result: "stuck", floor: 1, turns: 0, level: 1, kills: 0, floors: [entry(s)], cause: null, mids: {}, boss: "", bossFight: null, picked: Object.fromEntries(PLAYER.startItems.map((k) => [k, PLAYER.startItems.filter((x) => x === k).length])), used: {}, left: [],
    downs: [], quick: [], last: null, zap: { partyHits: 0, friendlyHits: 0, playerBoundTurns: 0, allyBoundTurns: 0, unmatchedHits: 0 }, killer: null,
    ...(species ? { stock: { species, firstDown: null, atEnd: false } } : {}),
    equipment: { weapon: null, armor: null, accessory: null }, lowSatiety: 0, starved: 0, offers: Array.from({ length: FLOORS.last }, () => 0), recruits: 0, alliesLost: 0, alliesLost1F: 0, partyFull: null, alliesAtEnd: 0, shiny: 0, nushi: 0,
    burn: burnCount(),
    push: pushCount(),
    skills: {},
    ...(best ? { mates: matesFor(seed) } : {}),
    chain: chainTally(),
    ...(hero ? { hero: heroCount() } : {}),
  };
  /** @type {Set<number>} 見かけた色違い・ぬしの id */
  const met = new Set();
  let mark = "";
  let since = 0;
  while (s.status === "playing" && s.turn < TURN_LIMIT && s.turn - since < STALL_TURNS) {
    const before = s;
    /** @type {Action} */
    let action = decide(s, STYLES[style], art, skill, passive);
    const from = during(before, action, condition, full);
    s = reduce(from, action);
    if (s === from) { action = { type: "wait" }; s = reduce(during(before, action, condition, full), action); }
    s = settle(s, condition);
    full ||= isFull(s);
    record(r, before, s, action, met);
    if (r.burn && s !== before) recordBurn(r.burn, before, s);
    if (r.skills && s !== before) recordSkills(r.skills, before, s);
    if (r.push && s !== before) recordPush(r.push, before, s);
    if (r.chain && s !== before) recordChain(r.chain, before, s);
    if (r.hero && s !== before) recordHero(r.hero, before, s, action);
    if (s !== before) {
      const downs = allyDowns(before, s);
      r.downs?.push(...downs);
      r.quick?.push(...quickDowns(before, s, (a) => allyPower(a).hp));
      if (r.stock && r.stock.firstDown === null && downs.some((d) => before.allies.some((a) => a.id === d.id && a.stockId === stockId))) r.stock.firstDown = before.floor;
      if (r.zap) recordZap(before, s, bound, r.zap);
    }
    const next = progressKey(s);
    if (next !== mark) { mark = next; since = s.turn; }
  }
  if (r.stock) r.stock.atEnd = s.allies.some((a) => a.stockId === stockId);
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
  if (s.status === "dead") {
    // 空腹の決着はイベントにない。必要な回の最後の手だけ、ログを有効にして同じ入力を読む。
    const starved = s.player.satiety === 0 && reduce({ ...before, quiet: false, log: [] }, action).log.includes(MESSAGES.starveDown);
    const killer = starved ? null : heroKiller(before, s);
    r.killer = killer?.species ?? null;
    r.last = starved ? null : heroDown(before, s, playerPower(before).hp);
    r.cause = causeOf(before, starved, killer);
  }
}

/**
 * 倒れた原因。攻撃元を特定できないものはその他にする。
 * @param {GameState} before
 * @param {boolean} starved @param {Monster | null} by
 * @returns {NonNullable<RunRecord["cause"]>}
 */
function causeOf(before, starved, by) {
  const ail = before.player.ail;
  const ailed = /** @type {const} */ (["sleep", "poison", "bind", "burn"]).filter((k) => (ail[k] ?? 0) > 0);
  if (!by) return { kind: starved ? "hunger" : "other", species: "", ailed };
  return { kind: speciesById(by.species).boss ? "boss" : by.home || by.shade ? "mid" : "foe", species: by.species, ailed };
}
