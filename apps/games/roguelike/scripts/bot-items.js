// 自動プレイのアイテム・装備・仲間の選び方（bot.js の careful が使う）。
import { DIRECTIONS, delta } from "@kit/grid";
import { covers, distance } from "../src/core/body.js";
import { canRest, restAllowed } from "../src/core/rest.js";
import { lostAllies } from "../src/core/revive.js";
import { EQUIP_SLOTS, RECRUIT } from "../src/data/rules.js";
import { itemById } from "../src/data/items.js";
import { speciesById } from "../src/data/monsters.js";
import { canStep } from "../src/core/map.js";
import { burnStage } from "../src/core/skills.js";
import { canSee } from "../src/core/vision.js";
import { playerPower } from "../src/core/effective.js";
import { allyFromOffer } from "../src/core/allies.js";
import { baseOf, defaultPlan, fuseGain } from "../src/core/fuse.js";
import { monsterStats } from "../src/core/monster.js";

/** @typedef {import("../src/core/reduce.js").GameState} GameState */
/** @typedef {import("../src/core/reduce.js").Action} Action */
/** @typedef {import("../src/core/monster.js").Monster} Monster */

/** 強敵とみなす距離、敵の群れとみなす数 */
const STRONG_WITHIN = 5;
const CROWD = 3;
/** 追い詰められたとみなす HP の割合（跳び札・払い札で逃げる） */
const ESCAPE_AT = 0.25;
/** 炎上を治す目安（段階と残りターンが、どちらもこれ以上） */
const BURN_CURE = Object.freeze({ stage: 2, turns: 3 });
/** 装飾の好み（大きいほど優先） @type {Readonly<Record<string, number>>} */
const ACCESSORY = Object.freeze({ lordheart: 10, nushicrown: 9, nushipearl: 8, nushicore: 7, talisman: 6, starshard: 5.5, cloverclasp: 3.2, anklet: 5, swiftsocks: 4.5, twinstar: 5.2, vanfeather: 4.2, warfan: 3.8, healring: 3.3, ogremask: 0.8, hourring: 3.5, bangle: 4, earring: 3, pendant: 2, sash: 1 });

/** @param {GameState} s @param {Monster} m 狙える敵か（影・変装・土の中・空中は除く） */
const open = (s, m) => !m.shade && !m.disguised && !m.under && !m.aloft && !m.locked && canSee(s.map, s.player, m);

/**
 * 戦いの中で使うアイテム（なければ null）。強敵が近い・敵が多い・HP が danger を下回ったときだけ使う。
 * @param {GameState} s
 * @param {number} danger
 * @returns {Action | null}
 */
export function battleItem(s, danger) {
  const p = s.player;
  const foes = s.monsters.filter((m) => open(s, m));
  const near = foes.filter((m) => distance(m, p) <= STRONG_WITHIN);
  if (near.length === 0) return null;
  const ratio = p.hp / playerPower(s).hp;
  const strong = near.some((m) => m.home || m.nushi || speciesById(m.species).boss);
  if (!strong && near.length < CROWD && ratio >= danger) return null;
  const awake = near.filter((m) => m.sleep === 0 && !m.dormant);
  for (let index = 0; index < s.inventory.length; index++) {
    const item = itemById(s.inventory[index]);
    const use = /** @type {Action} */ ({ type: "use", index });
    switch (item.effect) {
      case "blast": return use;
      case "sleep": if (awake.length > 0) return use; break;
      case "weaken": if (awake.some((m) => !m.buff)) return use; break;
      case "poisonFog": if (near.some((m) => m.ail.poison === 0)) return use; break;
      case "boost": if (!s.boost) return use; break;
      case "guard": if (!p.buff) return use; break;
      case "cure": if (p.ail.poison > 2 || p.ail.bind > 1 || (burnStage(p) >= BURN_CURE.stage && (p.ail.burn ?? 0) >= BURN_CURE.turns)) return use; break;
      case "refresh": if (p.skills.filter((k) => k.cd > 0).length >= 2) return use; break;
      case "warp": if (ratio < ESCAPE_AT) return use; break;
      case "banish": if (ratio < ESCAPE_AT && near.some((m) => !m.home && !speciesById(m.species).boss)) return use; break;
      case "lull": if (awake.every((m) => m.ail.sleep > 0)) break; // falls through
      case "snare": if (item.effect === "snare" && awake.every((m) => m.ail.bind > 0)) break; // falls through
      case "throw": case "pierce": case "bomb": {
        const dir = DIRECTIONS.find((d) => aims(s, d, item.range ?? 1, near));
        if (dir) return { type: "use", index, dir };
        break;
      }
    }
  }
  return null;
}

/**
 * p から向き dir へ range マスまでの直線に foes のどれかがいるか（壁の角は越えない）。
 * @param {GameState} s
 * @param {import("@kit/grid").Dir} dir
 * @param {number} range
 * @param {readonly Monster[]} foes
 */
function aims(s, dir, range, foes) {
  const v = delta(dir);
  let at = { x: s.player.x, y: s.player.y };
  for (let i = 0; i < range; i++) {
    const next = { x: at.x + v.x, y: at.y + v.y };
    if (!canStep(s.map, at, next)) return false;
    if (foes.some((m) => covers(m, next))) return true;
    at = next;
  }
  return false;
}

/**
 * 敵が見えないときに片づけるもの: 良い装備への付け替え（余りは仲間へ）、その場で得をするアイテム。なければ null。
 * @param {GameState} s
 * @returns {Action | null}
 */
export function quietItem(s) {
  if (s.monsters.some((m) => open(s, m))) return null;
  for (let index = 0; index < s.inventory.length; index++) {
    const item = itemById(s.inventory[index]);
    if (item.effect === "equip" && item.slot) {
      const value = worth(item.id);
      if (value > worth(s.player.equipment[item.slot])) return { type: "equip", index, target: "player" };
      const ally = s.allies.find((a) => value > worth(a.equipment[/** @type {typeof EQUIP_SLOTS[number]} */ (item.slot)]));
      if (ally) return { type: "equip", index, target: ally.id };
    }
    if (item.effect === "exp" || item.effect === "reveal" || item.effect === "lure") return { type: "use", index };
    if (item.effect === "charm" && !s.charm) return { type: "use", index };
    if (item.effect === "callback" && s.fallen && s.allies.length < RECRUIT.maxAllies) return { type: "use", index };
    if (item.effect === "recruit" && s.recruitBonus === 0) return { type: "use", index };
    if (item.effect === "allyExp" && s.allies.length > 0) return { type: "use", index };
  }
  return null;
}

/** @param {string | null} id 装備の良さ（なしは 0） */
function worth(id) {
  if (!id) return 0;
  const item = itemById(id);
  return (item.bonus?.atk ?? 0) + (item.bonus?.def ?? 0) + (item.slot === "accessory" ? ACCESSORY[id] ?? 1 : item.special ? 1.5 : 0);
}

/**
 * 仲間の申し出への返事: 空きがあれば加え、満員なら能力の合計が今いちばん弱い仲間より高いときだけ入れ替え、そうでなければ多く上がる（同じなら強い）仲間に合成する。
 * @param {GameState} s
 * @returns {Action}
 */
export function answerOffer(s) {
  if (s.allies.length < RECRUIT.maxAllies) return { type: "recruit", accept: true };
  const total = (/** @type {Parameters<typeof monsterStats>[0]} */ m) => { const v = monsterStats(m); return v.hp / 2 + v.atk + v.def + v.spd / 2 + v.luk / 2; };
  const weak = s.allies.reduce((a, b) => (total(a) <= total(b) ? a : b));
  if (!s.offer) return { type: "recruit", accept: false };
  const fresh = baseOf(s, "offer");
  if (!fresh) return { type: "recruit", accept: false };
  if (total(fresh) > total({ ...weak, fuse: 0 })) return { type: "recruit", accept: true, replace: weak.id, plan: defaultPlan(fresh, weak) }; // 合成値は引き継ぐので、数えずに比べる（GD 177 章）
  const base = s.allies.filter((a) => fuseGain(a, fresh) > 0).sort((a, b) => fuseGain(b, fresh) - fuseGain(a, fresh) || total(b) - total(a))[0]; // 迎えないなら合成する（GD 176 章）
  return base ? { type: "fuse", base: base.id, material: "offer", plan: defaultPlan(base, fresh) } : { type: "recruit", accept: false };
}

/** 道しるべの加護で回復したくなる HP の割合 */
const REST_AT = 0.5;

/** @param {GameState} s 加護を使いたいか: HP が少ないか、空きがあって倒れた仲間がいる */
const wantsRest = (s) => s.player.hp < playerPower(s).hp * REST_AT || (lostAllies(s).length > 0 && s.allies.length < RECRUIT.maxAllies);

/**
 * 加護の残った道しるべの上で、使いたければ使う（HP が少なければ回復、そうでなければいちばん Lv の高い仲間をよみがえらせる）。
 * @param {GameState} s
 * @returns {Action | null}
 */
export function restAction(s) {
  if (!canRest(s) || !wantsRest(s)) return null;
  if (s.player.hp < playerPower(s).hp * REST_AT) return { type: "rest" };
  const best = lostAllies(s).toSorted((a, b) => b.level - a.level)[0];
  return restAllowed(s, best.id) ? { type: "rest", ally: best.id } : null;
}

/**
 * 加護を使いたいときに向かう、いちばん近い道しるべ（なければ null。大ボスの部屋に入ったあとは向かわない）。場所は最初から地図に出ている。
 * @param {GameState} s
 */
export function restSpot(s) {
  if (!wantsRest(s) || (s.bossRoom && s.bossMet)) return null;
  return (s.waypoints ?? []).filter((w) => !w.used && distance(w, s.player) > 0).sort((a, b) => distance(a, s.player) - distance(b, s.player))[0] ?? null;
}
