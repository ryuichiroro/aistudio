// 主人公の押す技（突き飛ばし・風きり刃）と、壁や駒へのぶつけ・壁当て（GD 263 章）。押せる距離と足止めは data/hero-synergy.js の push。仲間と敵の押す技は skill-strike.js の pushAway。
import { HERO_SYNERGY, SYNERGY_RULES, SYNERGY_TEXT } from "../data/hero-synergy.js";
import { uniqueMidBoss } from "../data/midbosses.js";
import { speciesById } from "../data/monsters.js";
import { MIDBOSS } from "../data/rules.js";
import { damageEnemy } from "./actions.js";
import { bearing, canReach, canStepBody, cellsOf, centerOf, distance } from "./body.js";
import { realDamage } from "./boss-gate.js";
import { rollDamage } from "./combat.js";
import { monsterPower, passiveAmount, playerPower } from "./effective.js";
import { wardsAilments } from "./gear-effects.js";
import { infect } from "./hero-synergy.js";
import { catchFire } from "./kindle.js";
import { pushEvent, pushLog } from "./log.js";
import { aimable } from "./midboss-guard.js";
import { isStrongFoe } from "./monster.js";
import { followUp } from "./skill-strike.js";
import { addAilment, burnStage } from "./skills.js";
import { unitName } from "./unit-name.js";
import { isBlocked } from "./units.js";
import { heroSight } from "./vision.js";

/** @typedef {import("./reduce.js").GameState} GameState */
/** @typedef {import("./monster.js").Monster} Monster */
/** @typedef {import("./monster.js").Ally} Ally */
/** @typedef {import("@kit/rng").Rng} Rng */
/** @typedef {import("@kit/grid").Point} Point */
/** @typedef {Readonly<import("../data/skills.js").Skill>} Skill */
/** 押した結果。to は止まるマス（左上）、touched はぶつかった駒（壁だけなら空）、ぶつからずに止まれば null @typedef {{ to: Point, touched: (Monster | Ally)[] | null }} Slide */
/** 使う前に見せる行き先。into は何にぶつかるか、v は押す向き、fixed は動かない敵 @typedef {{ foe: Monster, to: Point, v: Point, into: "wall" | "foe" | "ally" | null, fixed: boolean }} PushView */

/** 壁当てで受け止めた仲間の追撃（攻撃 ×1.0）。id を空にして、演出は通常の攻撃と同じにする @type {Skill} */
const CATCH = Object.freeze({ id: "", name: "", kind: "strike", power: SYNERGY_RULES.catchPower, cooldown: 0, desc: "" });

/**
 * 今は押せない敵か。中ボス・ぬし専用モンスター・大ボスは、予告中・守りが固まっている間・力をためている間も踏ん張る。
 * @param {Monster} m
 * @returns {boolean}
 */
export function braced(m) {
  if (!aimable(m)) return true;
  if (!isStrongFoe(m)) return false;
  return Boolean(m.omen || m.locked) || (uniqueMidBoss(m.species)?.style === "charge" && (m.charge ?? 0) > 0); // charge は、ほかの型では技の間隔の数え
}

/** m を押せるマス数 @param {Monster} m @param {NonNullable<import("../data/hero-synergy.js").Synergy["push"]>} rule */
const cellsFor = (m, rule) => (speciesById(m.species).boss ? rule.boss : isStrongFoe(m) ? rule.mid : rule.foe);

/** 押し出してよいマスか: 大ボスとぬし専用モンスターは部屋の中、中ボスは持ち場から leash + pushOut マスまで（もっと外にいるなら、持ち場に近づくマスも） @param {GameState} state @param {Monster} m @returns {(p: Point) => boolean} */
function boundsOf(state, m) {
  const room = m.lair ?? (speciesById(m.species).boss ? state.bossRoom : null);
  if (room) return (p) => cellsOf({ x: p.x, y: p.y, size: m.size }).every((c) => c.x >= room.x && c.x < room.x + room.w && c.y >= room.y && c.y < room.y + room.h);
  const { home } = m;
  if (!home) return () => true;
  const limit = Math.max(MIDBOSS.leash + SYNERGY_RULES.pushOut, distance({ x: m.x, y: m.y }, home) - 1);
  return (p) => distance(p, home) <= limit;
}

/**
 * 主人公が m を押したときの行き先。実際に押すときと、使う前の表示で共通。大きい体は、全部のマスが通れるときだけ動く。
 * @param {GameState} state
 * @param {Monster} m
 * @param {number} cells
 * @returns {Slide}
 */
function slide(state, m, cells) {
  const v = bearing(state.player, m);
  const inside = boundsOf(state, m);
  let to = { x: m.x, y: m.y };
  for (let i = 0; i < cells; i++) {
    const body = { ...to, size: m.size };
    const next = { x: to.x + v.x, y: to.y + v.y };
    if (!canStepBody(state.map, body, next) || isBlocked(state, m, next)) {
      const ahead = { ...next, size: m.size };
      return { to, touched: [...state.monsters, ...state.allies].filter((u) => u !== m && distance(u, ahead) === 0 && canReach(state.map, body, u)) };
    }
    if (!inside(next)) break; // 部屋や持ち場の境目は、ぶつかったことにしない
    to = next;
  }
  return { to, touched: null };
}

/**
 * 主人公の技が当たる敵 foes の行き先（使う前の表示）。いることを知らせてはいけない敵（化けた敵・土の中・見えない敵）は、いないものとして調べる。
 * @param {GameState} state
 * @param {string} skill 技の id
 * @param {readonly Monster[]} foes
 * @returns {PushView[]} 押さない技なら空
 */
export function pushViews(state, skill, foes) {
  const rule = HERO_SYNERGY[skill]?.push;
  if (!rule) return [];
  const sees = heroSight(state);
  const known = { ...state, monsters: state.monsters.filter((m) => !m.disguised && !m.under && sees(m)) };
  return foes.map((foe) => {
    const v = bearing(state.player, foe);
    const cells = cellsFor(foe, rule);
    if (cells === 0 || braced(foe)) return { foe, to: { x: foe.x, y: foe.y }, v, into: null, fixed: true };
    const { to, touched } = slide(known, foe, cells);
    const hitsFoe = touched?.some((u) => known.monsters.includes(/** @type {Monster} */ (u)) && (aimable(/** @type {Monster} */ (u)) || /** @type {Monster} */ (u).shade)); // 影は本体と見分けられないように、敵として出す
    const into = !touched ? null : hitsFoe ? "foe" : touched.some((u) => state.allies.includes(/** @type {Ally} */ (u))) ? "ally" : "wall";
    return { foe, to, v, into, fixed: false };
  });
}

/**
 * 主人公の技が m に当たったあと、m を押す。壁や駒にぶつかれば足が止まり、壁当て（パッシブ）があればダメージなども出る。押さない技なら何もしない。
 * @param {GameState} draft
 * @param {Rng} rng 壁当てがあるときだけ進む
 * @param {Monster} m
 * @param {Skill} skill
 * @param {boolean} [held] 技が当たる前から踏ん張っていたか（当たって正体を現したり、ひるんだりしても動かない）
 */
export function heroPush(draft, rng, m, skill, held = false) {
  const rule = HERO_SYNERGY[skill.id]?.push;
  const cells = rule ? cellsFor(m, rule) : 0;
  if (!rule || cells === 0) return;
  if (held || braced(m)) {
    if (isStrongFoe(m)) pushLog(draft, SYNERGY_TEXT.braced(unitName(draft, m)));
    return;
  }
  const { to, touched } = slide(draft, m, cells);
  m.x = to.x;
  m.y = to.y;
  if (!touched) return;
  const foes = draft.monsters.filter((o) => touched.includes(o) && aimable(o)); // 影・化けた敵・土の中の敵は、壁と同じ
  const ally = draft.allies.find((a) => touched.includes(a));
  pushEvent(draft, { kind: "crash", at: centerOf(m), unit: m.id, into: foes.length > 0 ? "foe" : ally ? "ally" : "wall" });
  stun(draft, m, rule, skill);
  const power = passiveAmount(draft.player, "slam");
  if (power > 0) slam(draft, rng, m, foes, ally, power, () => foes.forEach((o) => stun(draft, o, rule, skill)));
}

/** ぶつかった敵の足を止める（倒れた敵と、状態異常を防ぐ敵は除く） @param {GameState} draft @param {Monster} m @param {NonNullable<import("../data/hero-synergy.js").Synergy["push"]>} rule @param {Skill} skill */
function stun(draft, m, rule, skill) {
  if (!draft.monsters.includes(m) || wardsAilments(m)) return;
  addAilment(m, "bind", isStrongFoe(m) ? rule.strongBind : rule.bind, skill.id);
  pushLog(draft, SYNERGY_TEXT.bump(unitName(draft, m)));
}

/**
 * 壁当て: 押した敵 → ぶつけられた敵の順にダメージを与え、押した敵の毒と炎上を移し、受け止めた仲間が追撃する。毒と炎上は、押した敵が倒れても移るように先に控える。
 * @param {GameState} draft
 * @param {Rng} rng
 * @param {Monster} m 押した敵
 * @param {Monster[]} foes ぶつけられた敵
 * @param {Ally | undefined} ally 受け止めた仲間
 * @param {number} power 攻撃に掛ける倍率
 * @param {() => void} stop ぶつけられた敵の足を止める
 */
function slam(draft, rng, m, foes, ally, power, stop) {
  const poisoned = m.ail.poison > 0;
  const burning = burnStage(m) > 0;
  crush(draft, rng, m, power, SYNERGY_TEXT.slam);
  for (const o of foes) crush(draft, rng, o, power, SYNERGY_TEXT.slammed);
  if (draft.status !== "playing") return;
  stop();
  const left = foes.filter((o) => draft.monsters.includes(o));
  if (poisoned && infect(draft, left, SYNERGY_RULES.slamTurns, "slam")) pushLog(draft, SYNERGY_TEXT.spread);
  if (burning) catchFire(draft, left.filter((o) => burnStage(o) === 0), "slam", 1, SYNERGY_RULES.slamTurns);
  if (ally && ally.ail.sleep <= 0 && !ally.ail.enchant && !ally.puppet && ally.tactic !== "follow") followUp(draft, rng, ally, m, CATCH, () => pushLog(draft, SYNERGY_TEXT.caught(unitName(draft, ally))));
}

/** ぶつかったダメージ（主人公が与えた扱い） @param {GameState} draft @param {Rng} rng @param {Monster} m @param {number} power @param {(enemy: string, damage: number) => string} text */
function crush(draft, rng, m, power, text) {
  if (draft.status !== "playing" || !draft.monsters.includes(m)) return;
  const damage = rollDamage(rng, playerPower(draft).atk * power, monsterPower(m).def);
  const dealt = realDamage(draft, m, damage);
  pushLog(draft, text(unitName(draft, m), dealt));
  pushEvent(draft, { kind: "damage", at: centerOf(m), target: m.id, amount: dealt });
  damageEnemy(draft, rng, m, damage, draft.player);
}
