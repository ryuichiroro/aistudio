// 敵と仲間の行動（GD 7・15 章）。共通部分: 見えている相手から最も近いものを選び、隣なら攻撃、でなければ近づく（step-toward.js）。
import { tauntedTarget } from "./ally-class.js";
import { ALLY_MOVE, MIDBOSS, MIDBOSS_PLACE } from "../data/rules.js";
import { canReach, cellsOf, centerOf, distance, sizeOf } from "./body.js";
import { randomPointInRoom, roomCenter } from "./dungeon.js";
import { speciesById } from "../data/monsters.js";
import { stepToward } from "./step-toward.js";
import { canSee, roamRooms, roomAt } from "./vision.js";
import { enlarge } from "./units.js";
import { keepOpen, leaveDoor, roomToOpen } from "./doors.js";
import { allyAttack, enemyAttack } from "./actions.js";
import { trySkill } from "./skill-ai.js";
import { helpStep, safeAt } from "./ally-gimmick.js";
import { allyMode, retreatSpot } from "./tactics.js";
import { advanceTank, rankThreats } from "./tank.js";
import { eliteTurn } from "./elite-fury.js";
import { keepsDistance, midBossLine, uniqueTurn } from "./midboss-ai.js";
import { lurkTurn, puppetTurn, styleTurn } from "./midboss-styles.js";
import { allyMayHit } from "./combo.js";
import { quarryFirst } from "./quarry.js";
import { canHitFrom, foesFor, holdsPlace, huntStep, moveTo, stepAside, stepBack, stepToAttack } from "./ally-fight.js";
import { sleepWatch, watchStep } from "./sleep-watch.js";
import { chainSupport, supportTarget } from "./ally-support.js";
import { bossAction } from "./boss-ai.js";
import { lordTurn } from "./lords.js";
import { monsterStats } from "./monster.js";
import { pushEvent } from "./log.js";
import { enchantedAllyTurn, enchantedFoeTurn } from "./enchant.js";
import { allyStyleTurn } from "./ally-styles.js";
import { calmStyle, foeStyleTurn } from "./foe-styles.js";
import { dormantTurn, fleeTurn, holdsAim } from "./traits.js";
/** @typedef {import("./reduce.js").GameState} GameState */
/** @typedef {import("./monster.js").Monster} Monster */
/** @typedef {import("./monster.js").Ally} Ally */
/** @typedef {import("@kit/rng").Rng} Rng */
/** @typedef {import("@kit/grid").Point} Point */
/** 魅了された者の動き方（GD 83 章） */
const MOVES = Object.freeze({ nearest: nearestVisible, stepToward: (/** @type {GameState} */ draft, /** @type {any} */ unit, /** @type {Point} */ goal) => stepToward(draft, unit, goal) });
/**
 * 敵 m の 1 回の行動。眠っていれば残りターンを 1 減らして何もしない。最初から眠っている敵は起きるまで動かない。HP が減ると逃げる敵は逃げる。使えるスキルがあれば使う。離れて撃つ敵は狙える間は寄らない（GD 28 章）。見えているプレイヤーか仲間のうち最も近い相手へ向かって攻撃し、いなければ部屋から部屋へ徘徊する。ぬしは、主人公が部屋の外にいる間は入口をあける（doors.js）。
 * @param {GameState} draft
 * @param {Rng} rng
 * @param {Monster} m
 */
export function enemyTurn(draft, rng, m) {
  if (m.cramped) enlarge(draft, m, m.home !== null); // 狭くて 1 マスのままだった大物（GD 51 章）
  calmStyle(draft, m);
  if (m.stagger === draft.turn) return; // 足払いのひるみ（GD 144 章）。速い敵の 2 回目も動けない
  if (m.sleep > 0) { m.sleep -= 1; return; }
  if (m.ail.sleep > 0) { m.ail.sleep -= 1; return; }
  if (dormantTurn(draft, m)) return;
  if (enchantedFoeTurn(draft, rng, m, MOVES)) return;
  if (m.lair) { if (!lordTurn(draft, rng, m, stepToward) && !trySkill(draft, rng, m)) bossTurn(draft, rng, m, m.lair); return; }
  if (m.home && lurkTurn(draft, m)) return;
  if (m.home && holdOnNotice(draft, m)) return;
  if (m.elite && eliteTurn(draft, rng, m)) return; // 特殊個体の本気（GD 277 章）
  if (m.home && (uniqueTurn(draft, rng, m) || styleTurn(draft, rng, m))) return;
  if (draft.bossRoom && speciesById(m.species).boss && yieldDoor(draft, m, draft.bossRoom)) return;
  if (draft.bossRoom && speciesById(m.species).boss && bossAction(draft, rng, m)) return;
  const open = m.nushi ? roomToOpen(draft, m) : null;
  if (open && leaveDoor(draft, m, open, stepToward) === "moved") return;
  if (foeStyleTurn(draft, rng, m)) return; // 予告の突進・狙撃・点火・構え（GD 164 章）
  if (!m.home && fleeTurn(draft, m)) return;
  if (trySkill(draft, rng, m)) return;
  if (m.home) { guardTurn(draft, rng, m, m.home); return; }
  if (draft.bossRoom && speciesById(m.species).boss) { bossTurn(draft, rng, m, draft.bossRoom, keepOpen(draft, m, roomToOpen(draft, m))); return; }
  if (holdsAim(draft, m)) return;
  const target = tauntedTarget(draft, m, [draft.player, ...draft.allies]); // タンクは狙われやすい（GD 157 章）
  if (target) {
    if (approach(draft, m, target, () => enemyAttack(draft, rng, m, target))) return;
    m.goal = { x: target.x, y: target.y };
  } else if (!m.goal || distance(m, m.goal) === 0) {
    m.goal = randomPointInRoom(rng, (sizeOf(m) > 1 ? roomAt(draft.map, m) : null) ?? rng.pick(roamRooms(draft))); // 大物は通路を通れないので、今の部屋の中を歩く。ほかはボスの部屋へは向かわない（GD 153 章）
  }
  if (!stepToward(draft, m, m.goal, keepOpen(draft, m, open))) m.goal = null;
}
/**
 * 中ボスの猶予（GD 26.5）: 初めて相手が見えたターンから noticeTurns ターンは動かない。気づいたときに頭上の「！」の事実を出す。動かないなら true。
 * @param {GameState} draft
 * @param {Monster} m
 * @returns {boolean}
 */
function holdOnNotice(draft, m) {
  if (m.alert === undefined) {
    if (!nearestVisible(draft, m, [draft.player, ...draft.allies])) return false;
    m.alert = MIDBOSS_PLACE.noticeTurns;
    pushEvent(draft, { kind: "notice", at: centerOf(m), id: m.id });
    midBossLine(draft, m);
  }
  if (m.alert <= 0) return false;
  m.alert -= 1;
  return true;
}

/**
 * 中ボスの 1 回の行動（GD 4.1）: 見えている相手が隣なら攻撃、持ち場から leash マス以内で近づけるなら近づき、そうでなければ持ち場へ戻る。
 * @param {GameState} draft
 * @param {Rng} rng
 * @param {Monster} m
 * @param {Point} home
 */
function guardTurn(draft, rng, m, home) {
  const target = nearestVisible(draft, m, [draft.player, ...draft.allies]);
  if (target && approach(draft, m, target, () => enemyAttack(draft, rng, m, target))) return;
  const away = distance({ x: m.x, y: m.y }, home);
  const nearHome = (/** @type {Point} */ p) => distance(p, home) <= Math.max(MIDBOSS.leash, away - 1); // 外へ押し出されていたら、持ち場に近づく動きは許す（GD 263 章）
  if (target && keepsDistance(m) && away <= MIDBOSS.leash) return; // ワープする中ボスは自分から寄らず、相手が見えている間は持ち場へも戻らない
  if (target && stepToward(draft, m, target, nearHome)) return;
  if (m.x !== home.x || m.y !== home.y) stepToward(draft, m, home);
}

/**
 * ボスとぬし専用モンスターの 1 回の行動（GD 4・91 章）: 部屋から出ない。見えている相手が隣なら攻撃、部屋の中で近づけるなら近づき、部屋の外にいたら部屋へ戻る。
 * @param {GameState} draft
 * @param {Rng} rng
 * @param {Monster} m
 * @param {import("./dungeon.js").Room} room
 * @param {(p: Point) => boolean} [open] 進んでよいマスか（入口をふさがないため）
 */
function bossTurn(draft, rng, m, room, open = () => true) {
  /** @param {Point} p */
  const inRoom = (p) => cellsOf({ x: p.x, y: p.y, size: m.size }).every((c) => c.x >= room.x && c.x < room.x + room.w && c.y >= room.y && c.y < room.y + room.h);
  const target = nearestVisible(draft, m, [draft.player, ...draft.allies]);
  if (target && approach(draft, m, target, () => enemyAttack(draft, rng, m, target))) return;
  if (target && stepToward(draft, m, target, (p) => inRoom(p) && open(p))) return;
  if (!inRoom(m)) stepToward(draft, m, roomCenter(room));
}

/**
 * 仲間 a（並びの index 番目）の 1 回の行動（GD 15・16・26.6・39 章）。主人公が何をしたターンでも毎ターン動く。眠っていれば何もしない。
 * 作戦と状況（tactics.js の allyMode）で分ける: fallBack は回復スキルがあれば使い、なければ後ろへ下がる。stay は回復だけ使って付いてくる（攻撃しない）。
 * 撤退中に主人公のそばにいるなら、そばのまま敵から遠いマスへ動く（tactics.js の retreatSpot）。follow と fallBack は付いていき、動けなかったとき（道をふさがれた・もう下がれない）だけ隣の敵を攻撃する（主人公から離れた follow は、曲がった列の援護も）。fight は次の順（立ち位置は ally-fight.js）:
 * 0. 入口にいるか、後ろの仲間を詰まらせているなら、攻撃を続けられる位置へ 1 歩よける（タンクは詰まらせているときだけ）
 * 0.5. けしかけた敵（GD 249.4）がいて今のマスから狙えなければ、狙えるマスへ動く（回復・治療のスキルが先）
 * 1. 使えるスキルがあれば使う（skill-ai.js の判断）
 * 2. 隣に敵がいれば攻撃する
 * 3. タンクは前進・交換を試す。その場に残る仲間は直線上の味方越しに援護する（部屋の外では、前に出て攻撃できるなら先に 4）
 * 4. 主人公から engageRange 以内に見えている敵がいれば、攻撃できる一番近い空きマスへ回り込む。埋まっていれば援護できるマスへ、それもなければ部屋の外では曲がった列の援護（GD 224 章）、だめなら通り道を空ける
 * 4.5. 戦える敵がみな眠っていれば、補助の技が届くマスか、起きたらすぐ戦えるマスへ動いて待つ（sleep-watch.js。GD 250 章）
 * 5. それ以外は主人公の通った跡 trail の index 番目のマスへ向かい、真後ろに一列で付いていく
 * @param {GameState} draft
 * @param {Rng} rng
 * @param {Ally} a
 * @param {number} index
 * @returns {import("./ally-fight.js").AllyResult}
 */
export function allyTurn(draft, rng, a, index) {
  if (a.ail.sleep > 0) { a.ail.sleep -= 1; return "idle"; }
  if (puppetTurn(draft, rng, a, stepToward) || enchantedAllyTurn(draft, rng, a, MOVES)) return "idle";
  const help = helpStep(draft, a);
  if (help && help !== "hold") return moveTo(a, help);
  const mode = allyMode(draft, a); // ギミックのために動かない間（GD 105 章）も作戦どおり。戦うならその場で、下がる・付いてくるなら危ないマスを踏まずに動く（GD 216 章）
  const adjacent = () => {
    const foes = draft.monsters.filter(m => allyMayHit(m) && canHitFrom(draft, a, [m]));
    return quarryFirst(draft, a.role === "tank" ? rankThreats(draft, a, foes) : foes)[0];
  };
  if (mode !== "fight") {
    if ((mode === "fallBack" || mode === "stay") && trySkill(draft, rng, a, ["heal"])) return "idle";
    const from = { x: a.x, y: a.y };
    const spot = retreatSpot(draft, a);
    if (spot) moveTo(a, spot);
    else follow(draft, a, index);
    if (help && !safeAt(draft, a)) moveTo(a, from);
    if (mode === "stay" || a.x !== from.x || a.y !== from.y) return "idle";
    const blocker = adjacent();
    if (!blocker) return mode === "follow" && !help && draft.retreat.turns === 0 && supportChain(draft, rng, a) ? "acted" : "idle";
    allyAttack(draft, rng, a, draft.monsters.indexOf(blocker)); // 動けない（ふさがれた・もう下がれない）ときだけ隣の敵を攻撃
    return "acted";
  }
  const aside = help ? null : stepAside(draft, a);
  if (aside) return moveTo(a, aside);
  if (!help && allyStyleTurn(draft, rng, a)) return "acted";
  const hunt = help ? null : huntStep(draft, a);
  if (hunt) return trySkill(draft, rng, a, ["heal", "cure"]) ? "acted" : moveTo(a, hunt);
  const behind = help ? null : supportTarget(draft, a);
  const watch = help ? null : sleepWatch(draft, a);
  if (trySkill(draft, rng, a, watch?.kinds, help === "hold", roomAt(draft.map, a) ? null : behind, watch?.healBelow)) return "acted";
  const target = adjacent();
  if (target) { allyAttack(draft, rng, a, draft.monsters.indexOf(target)); return "acted"; }
  if (help) return "idle";
  if (a.role === "tank" && advanceTank(draft, a)) return "moved";
  const toward = a.ail.bind ? null : stepToAttack(draft, a); // 足止め中は動けない
  if (toward && !roomAt(draft.map, a)) return moveTo(a, toward);
  if (behind) { support(draft, rng, a, behind, distance(a, behind) - 1); return "acted"; }
  if (foesFor(draft, a).length === 0) {
    const from = { x: a.x, y: a.y };
    const next = watch ? watchStep(draft, a, watch) : "follow";
    if (next === "follow") follow(draft, a, index);
    else if (next !== "stay") return moveTo(a, next);
    return a.x === from.x && a.y === from.y && supportChain(draft, rng, a) ? "acted" : "idle";
  }
  if (toward) return moveTo(a, toward);
  const back = a.ail.bind ? null : stepBack(draft, a);
  if (back?.support) return moveTo(a, back.step);
  if (supportChain(draft, rng, a)) return "acted";
  if (a.ail.bind) return "idle";
  if (back) { moveTo(a, back.step); return "stuck"; }
  if (!holdsPlace(draft, a)) follow(draft, a, index);
  return "stuck";
}

/**
 * 味方 over 体越しに foe を援護する。
 * @param {GameState} draft
 * @param {Rng} rng
 * @param {Ally} a
 * @param {Monster} foe
 * @param {number} over
 */
function support(draft, rng, a, foe, over) {
  allyAttack(draft, rng, a, draft.monsters.indexOf(foe), ALLY_MOVE.supportRate * ALLY_MOVE.supportRows[over - 1], draft.supportRate);
}

/** 曲がった列の援護ができれば、して true @param {GameState} draft @param {Rng} rng @param {Ally} a @returns {boolean} */
function supportChain(draft, rng, a) {
  const chain = chainSupport(draft, a);
  if (chain) support(draft, rng, a, chain.foe, chain.over);
  return chain !== null;
}

/**
 * 一列の追従: 主人公の通った跡の index 番目（なければ主人公）へ 1 歩。もう着いていれば動かない。跡へ進めなければ主人公へ近づく（隣なら待つ）。
 * @param {GameState} draft
 * @param {Ally} a
 * @param {number} index
 */
function follow(draft, a, index) {
  const spot = draft.trail[index] ?? draft.player;
  if (spot.x === a.x && spot.y === a.y) return;
  if (stepToward(draft, a, spot)) return;
  if (distance(a, draft.player) > 1) stepToward(draft, a, draft.player);
}

/**
 * candidates のうち from から見えていて最も近いもの（同じ距離なら並びの先）。いなければ null。
 * @template {Point} T
 * @param {GameState} draft
 * @param {Point} from
 * @param {T[]} candidates
 * @returns {T | null}
 */
export function nearestVisible(draft, from, candidates) {
  /** @type {T | null} */
  let best = null;
  for (const c of candidates) {
    if (best && distance(from, c) >= distance(from, best)) continue;
    if (canSee(draft.map, from, c)) best = c;
  }
  return best;
}

/**
 * target が隣で角に阻まれていなければ attack を呼んで true。そうでなければ何もせず false。
 * @param {GameState} draft
 * @param {Point} unit
 * @param {Point} target
 * @param {() => void} attack
 * @returns {boolean}
 */
function approach(draft, unit, target, attack) {
  if (!canReach(draft.map, unit, target)) return false;
  attack();
  return true;
}

/**
 * 主人公が部屋の外にいる間、大ボスは入口をふさいでいればどく（ふさぐと中へ入れないため。GD 33・51・100 章）。まだ出会っていない（傷もない）とき・関門で固まったときは、どいたあとその場で待つ。
 * @param {GameState} draft
 * @param {Monster} m
 * @param {import("./dungeon.js").Room} room ボス部屋
 * @returns {boolean} 待つのに番を使ったか
 */
function yieldDoor(draft, m, room) {
  return !m.aloft && !roomAt({ ...draft.map, rooms: [room] }, draft.player) && waitsClear(draft, m, leaveDoor(draft, m, room, stepToward));
}

/** どいた結果で番を使うか @param {GameState} draft @param {Monster} m @param {"clear" | "moved" | "stuck"} left leaveDoor の結果 */
function waitsClear(draft, m, left) {
  const idle = m.locked || (!draft.bossMet && m.hp >= monsterStats(m).hp);
  return left === "moved" || (left === "clear" && idle);
}
