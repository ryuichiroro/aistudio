// 中ボスの戦い方（GD 167 章）: 太鼓（近くと遠くの輪を交互に打つ）・投げ鎌（行きと帰りの 2 回）・面（通常の攻撃と技の通りやすさが入れかわる）・入れ替わり。midboss-styles.js の styleTurn から呼ぶ。
// 予告は大ボスと同じ m.omen を使い、at のターンに打つ。眠り・ひるみで消える（foe-styles.js の calmStyle）。
import { DIRECTIONS, step } from "@kit/grid";
import { MIDBOSS_TEXT, uniqueMidBoss } from "../data/midbosses.js";
import { cellsOf, centerOf, covers, distance } from "./body.js";
import { canDodge, escapable, strikeCells } from "./boss-danger.js";
import { pushEvent, pushLog } from "./log.js";
import { canStep, isWalkable } from "./map.js";
import { unitName } from "./unit-name.js";
import { canStand } from "./units.js";
import { bossInView, cameIntoView } from "./vision.js";

/** @typedef {import("./reduce.js").GameState} GameState */
/** @typedef {import("./monster.js").Monster} Monster */
/** @typedef {import("../data/midbosses.js").UniqueMidBoss} UniqueMidBoss */
/** @typedef {import("@kit/rng").Rng} Rng */
/** @typedef {import("@kit/grid").Point} Point */

/**
 * 予告する。at のターンの m の番に打つ。
 * @param {GameState} draft
 * @param {Monster} m
 * @param {Point[]} cells
 * @param {number} wait 打つまでのターン
 * @param {string} text
 * @param {"again" | "swap" | "back"} [then] 続きの動き
 */
function foretell(draft, m, cells, wait, text, then) {
  m.omen = { cells, turn: draft.turn, at: draft.turn + wait, ...(then ? { then } : {}) };
  pushLog(draft, text);
  pushEvent(draft, { kind: "omen", cells });
}

/**
 * m の体から near〜far マス離れた床。
 * @param {GameState} draft
 * @param {Monster} m
 * @param {number} near
 * @param {number} far
 * @returns {Point[]}
 */
export function ring(draft, m, near, far) {
  return cellsOf({ x: m.x - far, y: m.y - far, size: (m.size ?? 1) + far * 2 }).filter((p) => distance(p, m) >= near && isWalkable(draft.map, p));
}

/**
 * 太鼓: far マス以内に相手がいれば、隣の輪を予告して次のターンに打ち、同時に外の輪（2〜far マス）を予告して、その次のターンに打つ。そのあと interval ターン休む。
 * @param {GameState} draft
 * @param {Rng} rng
 * @param {Monster} m
 * @param {UniqueMidBoss} u
 * @returns {boolean} 番を使ったか
 */
export function drumTurn(draft, rng, m, u) {
  const far = u.range ?? 2;
  const name = unitName(draft, m);
  if (m.omen) {
    if (draft.turn < (m.omen.at ?? 0)) return true;
    const { cells, then } = m.omen;
    m.omen = undefined;
    m.charge = u.interval ?? 0;
    pushLog(draft, MIDBOSS_TEXT.drum(name));
    strikeCells(draft, rng, m, cells, u.power ?? 1);
    if (then && draft.status === "playing") foretell(draft, m, ring(draft, m, 2, far), 1, MIDBOSS_TEXT.drumFar(name));
    return true;
  }
  if (resting(m) || ![draft.player, ...draft.allies].some((f) => distance(f, m) <= far)) return false;
  foretell(draft, m, ring(draft, m, 1, 1), 1, MIDBOSS_TEXT.drumNear(name), "again");
  return true;
}

/** 休みのターンを 1 減らす。まだ休みなら true @param {Monster} m */
function resting(m) {
  if ((m.charge ?? 0) <= 0) return false;
  m.charge = (m.charge ?? 0) - 1;
  return true;
}

/**
 * 投げ鎌: range マス以内の直線に主人公か仲間がいれば予告し、次のターンに投げ、その次のターンに同じ線を戻ってくる。戻るまでは無防備（toughRate）。そのあと interval ターン休む。
 * @param {GameState} draft
 * @param {Rng} rng
 * @param {Monster} m
 * @param {UniqueMidBoss} u
 * @returns {boolean} 番を使ったか
 */
export function tossTurn(draft, rng, m, u) {
  const name = unitName(draft, m);
  if (m.omen) {
    if (draft.turn < (m.omen.at ?? 0)) return true;
    const { cells, then } = m.omen;
    m.omen = undefined;
    m.charge = u.interval ?? 0;
    pushLog(draft, then ? MIDBOSS_TEXT.toss(name) : MIDBOSS_TEXT.catch(name));
    strikeCells(draft, rng, m, cells, u.power ?? 1);
    if (then && draft.status === "playing") foretell(draft, m, cells, 1, MIDBOSS_TEXT.tossBack(name));
    return true;
  }
  if (resting(m)) return false;
  for (const f of [draft.player, ...draft.allies]) {
    if (distance(f, m) > (u.range ?? 1)) continue;
    const line = cellsOf(m).flatMap((from) => DIRECTIONS.map((dir) => ray(draft, m, from, dir, u.range ?? 1))).find((cells) => cells.some((c) => c.x === f.x && c.y === f.y));
    if (!line || !canDodge(draft, line)) continue;
    foretell(draft, m, line, 1, MIDBOSS_TEXT.tossOmen(name), "back");
    return true;
  }
  return false;
}

/** 体の中のマス from から dir へまっすぐ、体の外 range マスまでの床 @param {GameState} draft @param {Monster} m @param {Point} from @param {import("@kit/grid").Dir} dir @param {number} range @returns {Point[]} */
export function ray(draft, m, from, dir, range) {
  /** @type {Point[]} */
  const cells = [];
  let at = from;
  while (cells.length < range) {
    const next = step(at, dir);
    if (!canStep(draft.map, at, next)) break;
    if (!covers(m, next)) cells.push(next);
    at = next;
  }
  return cells;
}

/**
 * 面: interval ターンごとに、怒り面（通常の攻撃が通りにくい）と笑い面（技が通りにくい）を付けかえる。番は使わない。知らせるのは、主人公から見えるときだけ（GD 255 章）。
 * @param {GameState} draft
 * @param {Monster} m
 * @param {UniqueMidBoss} u
 */
export function maskTurn(draft, m, u) {
  if (m.mask && resting(m)) return;
  m.mask = m.mask === "anger" ? "smile" : "anger";
  m.charge = (u.interval ?? 1) - 1;
  if (bossInView(draft, m)) tellMask(draft, m, m.mask);
}

/**
 * 今の面を、ログと大きな文字で知らせる。
 * @param {GameState} draft
 * @param {Monster} m
 * @param {NonNullable<Monster["mask"]>} mask
 */
function tellMask(draft, m, mask) {
  pushLog(draft, `${unitName(draft, m)}${MIDBOSS_TEXT.mask[mask]}`);
  pushEvent(draft, { kind: "hint", text: MIDBOSS_TEXT.maskHint[mask], by: m.id });
}

/**
 * ターンの終わりに呼ぶ: 見えない所から戻って面のボスがまた見えたら、今の面を 1 回だけ知らせる（このターンに知らせていれば出さない）。
 * @param {GameState} draft
 * @param {GameState} before ターンの初めの state
 */
export function tickMaskHint(draft, before) {
  for (const m of draft.monsters) {
    if (!m.mask || draft.events.some((e) => e.kind === "hint" && e.by === m.id)) continue;
    if (cameIntoView(draft, m, before)) tellMask(draft, m, m.mask);
  }
}

/**
 * 入れ替わり: range マス以内に主人公がいれば、自分のまわり radius マスを予告し、次のターンに主人公と場所を入れ替え、さらに 2 ターン後に予告したマスを打つ。
 * 主人公が歩いて逃げられないとき（足止め・ふさがれている）は入れ替わらない。
 * @param {GameState} draft
 * @param {Rng} rng
 * @param {Monster} m
 * @param {UniqueMidBoss} u
 * @returns {boolean} 番を使ったか
 */
export function swapTurn(draft, rng, m, u) {
  const name = unitName(draft, m);
  const hero = draft.player;
  if (m.omen) {
    const { cells, then, turn, at = 0 } = m.omen;
    if (then === "swap" && draft.turn > turn) {
      m.omen = trade(draft, m, cells) ? { cells, turn, at } : undefined;
      if (!m.omen) m.charge = u.interval ?? 0;
      else pushLog(draft, MIDBOSS_TEXT.swap(name));
      return true;
    }
    if (draft.turn < at) return true;
    m.omen = undefined;
    m.charge = u.interval ?? 0;
    pushLog(draft, MIDBOSS_TEXT.burst(name));
    strikeCells(draft, rng, m, cells, u.power ?? 1);
    return true;
  }
  if (resting(m) || hero.ail.bind > 0 || hero.ail.sleep > 0 || distance(hero, m) > (u.range ?? 1)) return false;
  foretell(draft, m, ring(draft, m, 0, u.radius ?? 1), 3, MIDBOSS_TEXT.swapOmen(name), "swap");
  return true;
}

/**
 * 主人公と場所を入れ替える。主人公は m のいたマスのうち 2 歩で cells の外へ出られる所へ、m は主人公のいたマスを含む空いた所へ。できなければ何も変えず false。
 * @param {GameState} draft
 * @param {Monster} m
 * @param {readonly Point[]} cells
 * @returns {boolean}
 */
function trade(draft, m, cells) {
  const hero = draft.player;
  if (hero.ail.bind > 0 || hero.ail.sleep > 0) return false;
  const was = { x: hero.x, y: hero.y };
  const body = { x: m.x, y: m.y };
  const n = (m.size ?? 1) - 1;
  for (const c of cellsOf(m)) {
    Object.assign(hero, c);
    for (let y = was.y - n; y <= was.y; y++) for (let x = was.x - n; x <= was.x; x++) {
      if (!canStand(draft, m, { x, y })) continue;
      Object.assign(m, { x, y });
      if (escapable(draft, cells, 2)) {
        pushEvent(draft, { kind: "effect", at: c, effect: "warp" });
        pushEvent(draft, { kind: "effect", at: centerOf(m), effect: "warp" });
        return true;
      }
      Object.assign(m, body);
    }
  }
  Object.assign(hero, was);
  return false;
}

/**
 * 主人公と仲間が中ボスに与えるダメージの倍率: 面は付けている面に合わない攻撃が通りにくく、投げた鎌が戻るまでは無防備。ほかは 1。
 * @param {Monster} m
 * @param {Readonly<import("../data/skills.js").Skill>} [skill] 通常の攻撃なら省く
 * @returns {number}
 */
export function toughRate(m, skill) {
  const u = m.home ? uniqueMidBoss(m.species) : null;
  if (u?.style === "mask" && m.mask) return (m.mask === "anger") === (skill === undefined) ? u.resist ?? 1 : 1;
  return u?.style === "toss" && m.omen && !m.omen.then ? u.openRate ?? 1 : 1;
}
