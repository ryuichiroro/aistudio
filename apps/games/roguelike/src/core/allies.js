// 仲間（GD 10 章）: 倒したときの判定、申し出への返事、置き場所。
import { speciesById } from "../data/monsters.js";
import { ALLY, RECRUIT } from "../data/rules.js";
import { MESSAGES } from "../data/messages.js";
import { isWalkable } from "./map.js";
import { monsterName, monsterStats } from "./monster.js";
import { isOccupied } from "./units.js";
import { pushLog } from "./log.js";

/** @typedef {import("./reduce.js").GameState} GameState */
/** @typedef {import("./monster.js").Monster} Monster */
/** @typedef {import("./monster.js").Ally} Ally */
/** @typedef {import("@kit/rng").Rng} Rng */
/** @typedef {import("@kit/grid").Point} Point */
/** @typedef {Pick<Monster, "species" | "level" | "ivs" | "shiny" | "x" | "y">} Offer 仲間に加わりたい個体（倒した敵のまま） */

/**
 * 仲間になる確率 = 種族の仲間率 + プレイヤー Lv × 0.5% + 招き笛の補正、上限 75%。ボスは 0。
 * @param {string} species
 * @param {number} playerLevel
 * @param {number} bonus 招き笛の補正
 * @returns {number}
 */
export function recruitChance(species, playerLevel, bonus) {
  const s = speciesById(species);
  if (s.boss) return 0;
  return Math.min(RECRUIT.max, s.recruitRate + playerLevel * RECRUIT.perLevel + bonus);
}

/**
 * 倒した敵 m の仲間判定。成功して空きがあれば draft.offer に入れ、満員ならあきらめる（ログのみ）。
 * ボスと、申し出が残っているときは判定しない（rng を進めない）。
 * @param {GameState} draft
 * @param {Rng} rng
 * @param {Monster} m
 */
export function rollRecruit(draft, rng, m) {
  const chance = recruitChance(m.species, draft.player.level, draft.recruitBonus);
  if (chance <= 0 || draft.offer || !rng.chance(chance)) return;
  const name = monsterName(m);
  if (draft.allies.length >= RECRUIT.maxAllies) { pushLog(draft, MESSAGES.recruitFull(name)); return; }
  draft.offer = { species: m.species, level: m.level, ivs: { ...m.ivs }, shiny: m.shiny, x: m.x, y: m.y };
  pushLog(draft, MESSAGES.recruitOffer(name));
}

/**
 * 申し出に答える。加えるなら倒れた場所の近く（だめならプレイヤーの近く）に HP 全快で置く。
 * @param {GameState} draft
 * @param {boolean} accept
 */
export function answerOffer(draft, accept) {
  const offer = draft.offer;
  if (!offer) return;
  draft.offer = null;
  const base = { ...offer, id: draft.nextId, hp: 0, goal: null };
  const name = monsterName(base);
  const pos = accept && draft.allies.length < RECRUIT.maxAllies ? freeCellNear(draft, offer) ?? freeCellNear(draft, draft.player) : null;
  if (!accept) { pushLog(draft, MESSAGES.recruitDecline(name)); return; }
  if (!pos) { pushLog(draft, MESSAGES.recruitFull(name)); return; }
  /** @type {Ally} */
  const ally = { ...base, x: pos.x, y: pos.y, exp: 0, regen: 0 };
  ally.hp = monsterStats(ally).hp;
  draft.allies.push(ally);
  draft.nextId += 1;
  draft.recruits += 1;
  pushLog(draft, MESSAGES.recruitJoin(name));
}

/**
 * 階に入ったとき、仲間を加わった順にプレイヤーの近くへ置き直す（半径 placeRadius に空きがなければ、その仲間は置けずに離れる。部屋の中なので通常は起きない）。
 * @param {GameState} draft
 */
export function placeAlliesNearPlayer(draft) {
  const placed = draft.allies;
  draft.allies = [];
  for (const a of placed) {
    const pos = freeCellNear(draft, draft.player);
    if (!pos) continue;
    draft.allies.push({ ...a, x: pos.x, y: pos.y, goal: null });
  }
}

/**
 * origin から近い順（チェビシェフ距離 0〜placeRadius、同じ距離は上の行・左から）に、立てて空いているマス。なければ null。
 * @param {GameState} state
 * @param {Point} origin
 * @returns {Point | null}
 */
export function freeCellNear(state, origin) {
  for (let r = 0; r <= ALLY.placeRadius; r++) {
    for (let dy = -r; dy <= r; dy++) {
      for (let dx = -r; dx <= r; dx++) {
        if (Math.max(Math.abs(dx), Math.abs(dy)) !== r) continue;
        const p = { x: origin.x + dx, y: origin.y + dy };
        if (isWalkable(state.map, p) && !isOccupied(state, p)) return p;
      }
    }
  }
  return null;
}
