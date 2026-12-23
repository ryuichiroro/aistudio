// 中ボスのギミックのうち、攻撃を受けたとき・倒れたとき・床を踏んだときの処理（GD 34 章）。actions.js と turn.js から使う。
import { rejoinClass } from "./class-lock.js";
import { heroName } from "./hero-name.js";
import { DIRECTIONS, delta } from "@kit/grid";
import { around, bearing, centerOf, distance, sizeOf } from "./body.js";
import { rollDamage } from "./combat.js";
import { monsterStats } from "./monster.js";
import { unitName } from "./unit-name.js";
import { canStand, enlarge } from "./units.js";
import { pushEvent, pushLog } from "./log.js";
import { MIDBOSS_TEXT, uniqueMidBoss } from "../data/midbosses.js";
import { BOSS_TEXT } from "../data/bosses.js";
import { STYLE_TEXT } from "../data/newcomers2.js";
import { stanceBack, styleOf } from "./foe-guard.js";

/** @typedef {import("./reduce.js").GameState} GameState */
/** @typedef {import("./reduce.js").Player} Player */
/** @typedef {import("./monster.js").Monster} Monster */
/** @typedef {import("./monster.js").Ally} Ally */
/** @typedef {import("@kit/rng").Rng} Rng */
/** @typedef {import("@kit/grid").Point} Point */
/** @typedef {import("@kit/grid").Dir} Dir */
/** @typedef {{ kind: "web" | "bud" | "pillar" | "egg" | "slime", x: number, y: number, t: number, ours?: boolean }} Mark 粘液と味方の糸は t ターンで消え、ours なら敵だけを止める。中ボスの糸と柱は t を使わず、芽と卵は t ターンで咲くかかえる。 */

/**
 * 仲間が狙う相手か（影・化けた姿・土の中・天井の上・休んでいるぬし専用モンスターは狙わない。仲間は見分けて本体を狙う）。
 * @param {Monster} m
 * @returns {boolean}
 */
export function aimable(m) {
  return !m.shade && !m.disguised && !m.under && !m.still && !m.aloft;
}

/**
 * from から to を向く 8 方向（同じマスなら null）。
 * @param {Point} from
 * @param {Point} to
 * @returns {Dir | null}
 */
export function dirToward(from, to) {
  const v = bearing(from, to);
  return DIRECTIONS.find((d) => delta(d).x === v.x && delta(d).y === v.y) ?? null;
}

/**
 * 鏡の中ボスの正面（向きとの角度が 45 度以内）から来た攻撃か。
 * @param {Monster} m
 * @param {Point} from
 * @returns {boolean}
 */
export function isFrontal(m, from) {
  if (!m.facing) return false;
  const f = delta(m.facing);
  const v = bearing(m, from);
  return v.x * f.x + v.y * f.y >= 1;
}

/**
 * 直接の攻撃を受ける前の処理。null ならふつうに当たる。数なら攻撃はそこで終わり、攻撃した者がその数のダメージを受ける（0 なら何も起きない）。
 * 反撃の構え（GD 164 章）も同じ。土の中のアシモグリには届かない。ウツシミの正面からの攻撃ははね返る（攻撃した者の攻撃 vs 守り）。rng ははね返すときだけ進む。
 * @param {GameState} draft
 * @param {Rng} rng
 * @param {Monster} target
 * @param {Player | Ally} attacker
 * @param {number} atk 攻撃した者の攻撃
 * @param {number} def 攻撃した者の守り
 * @returns {number | null}
 */
export function parryAttack(draft, rng, target, attacker, atk, def) {
  if (target.under) {
    pushLog(draft, MIDBOSS_TEXT.untouchable(unitName(draft, target)));
    return 0;
  }
  const countered = stanceBack(draft, rng, target, attacker, def);
  if (countered !== null) return countered;
  if (target.disguised || !isFrontal(target, attacker)) return null;
  const damage = rollDamage(rng, atk, def);
  const who = attacker === draft.player ? heroName(draft) : unitName(draft, /** @type {Ally} */ (attacker));
  pushLog(draft, MIDBOSS_TEXT.reflect(unitName(draft, target), who, damage));
  pushEvent(draft, { kind: "effect", at: centerOf(target), effect: "boost" });
  return damage;
}

/**
 * スキル・アイテムを含むすべてのダメージの前の処理。実際に与えるダメージを返す。
 * 影は散り（本体が数ターンで呼び戻す）、土の中には効かない。化けていれば正体を現す。力をためている間は受けた量を数え、breakAt 以上でひるむ（stun ターン動けない）。
 * 操る中ボスが傷を負うと、操られている仲間の糸が切れる。
 * @param {GameState} draft
 * @param {Monster} target
 * @param {number} damage
 * @returns {number}
 */
export function absorbHit(draft, target, damage) {
  if (target.shade) { // 影は散って、しばらくすると本体の隣に戻る（midboss-styles.js）
    pushLog(draft, MIDBOSS_TEXT.hollow(unitName(draft, target)));
    draft.monsters.splice(draft.monsters.indexOf(target), 1);
    pushEvent(draft, { kind: "effect", at: centerOf(target), effect: "warp" });
    return 0;
  }
  if (target.under) return 0;
  if (target.disguised) reveal(draft, target);
  const u = uniqueMidBoss(target.species);
  if (!u || !target.home) return damage;
  if (u.style === "charge" && (target.charge ?? 0) > 0) {
    target.taken = (target.taken ?? 0) + damage;
    if (target.taken >= monsterStats(target).hp * (u.breakAt ?? 1)) {
      target.charge = 0;
      target.taken = 0;
      target.sleep = u.stun ?? 0;
      pushLog(draft, MIDBOSS_TEXT.flinch(unitName(draft, target)));
    }
  }
  if (u.style === "puppet") freePuppets(draft);
  return damage;
}

/**
 * 化けていた中ボスが正体を現す。
 * @param {GameState} draft
 * @param {Monster} m
 */
export function reveal(draft, m) {
  delete m.disguised;
  const { x, y } = draft.player;
  enlarge(draft, m, true); // 化けている間は 1 マス、正体を現すと 4 マス。囲まれていたら押しのける
  pushLog(draft, MIDBOSS_TEXT.reveal(unitName(draft, m)));
  if (draft.player.x !== x || draft.player.y !== y) pushLog(draft, MIDBOSS_TEXT.shoved(heroName(draft)));
  pushEvent(draft, { kind: "effect", at: centerOf(m), effect: "warp" });
}

/**
 * 中ボスが倒れたときの後始末: 影を消し、飲み込んだ仲間を吐き出し、操りの糸を切り、床の糸と芽を消す。
 * @param {GameState} draft
 * @param {Monster} m
 */
export function midBossDown(draft, m) {
  for (const s of draft.monsters.filter((x) => x.shade && x.by === m.id)) {
    draft.monsters.splice(draft.monsters.indexOf(s), 1);
    pushEvent(draft, { kind: "effect", at: centerOf(s), effect: "warp" });
  }
  if (m.swallowed) spitOut(draft, m);
  if (uniqueMidBoss(m.species)?.style === "puppet") freePuppets(draft);
  if (!draft.monsters.some((x) => x.home && x.id !== m.id)) {
    const webs = draft.marks?.filter((mark) => mark.kind === "web" && mark.ours);
    if (webs?.length) draft.marks = webs;
    else delete draft.marks;
  }
}

/**
 * 飲み込んだ仲間を、中ボスの近くの空いた床（なければ中ボスのいたマス）へ吐き出す。
 * @param {GameState} draft
 * @param {Monster} m
 */
export function spitOut(draft, m) {
  if (!m.swallowed) return;
  const ally = m.swallowed.ally;
  delete m.swallowed;
  const cell = fitBeside(draft, m) ?? { x: m.x, y: m.y };
  const back = { ...ally, x: cell.x, y: cell.y, goal: null };
  draft.allies.push(back);
  rejoinClass(draft, back);
  pushLog(draft, MIDBOSS_TEXT.spit(unitName(draft, ally)));
  pushEvent(draft, { kind: "effect", at: cell, effect: "warp", partySize: draft.allies.length });
}

/**
 * 操られている仲間の糸をすべて切る。
 * @param {GameState} draft
 */
export function freePuppets(draft) {
  for (const a of draft.allies) {
    if (!a.puppet) continue;
    delete a.puppet;
    pushLog(draft, MIDBOSS_TEXT.freed(unitName(draft, a)));
  }
}

/**
 * 主人公と仲間が床の印のマスにいれば: 糸は切れて 1 ターン足止め、花の芽は摘み取り、卵はつぶす。
 * @param {GameState} draft
 */
export function stepOnMarks(draft) {
  if (!draft.marks?.length) return;
  for (const u of [draft.player, ...draft.allies]) {
    const i = draft.marks.findIndex((k) => k.x === u.x && k.y === u.y && !k.ours && !(k.kind === "slime" && styleOf(u) === "slime"));
    if (i < 0) continue;
    const mark = draft.marks[i];
    draft.marks.splice(i, 1);
    const who = u === draft.player ? heroName(draft) : unitName(draft, /** @type {Ally} */ (u));
    if (mark.kind === "web" || mark.kind === "slime") {
      u.ail.bind = Math.max(u.ail.bind, 2); // このターンの終わりに 1 減るので、次のターンだけ動けない
      pushLog(draft, mark.kind === "web" ? MIDBOSS_TEXT.webbed(who) : STYLE_TEXT.slimed(who));
      pushEvent(draft, { kind: "effect", at: { x: u.x, y: u.y }, effect: "bind" });
    } else {
      pushLog(draft, mark.kind === "bud" ? MIDBOSS_TEXT.pick(who) : BOSS_TEXT.crush(who));
    }
  }
}

/**
 * 置いたばかりの中ボスの支度: 化ける中ボスは化けて隠れ、影を連れる中ボスは隣に影を 1 体置く（影は持ち場を持たないので封印に数えない）。
 * @param {GameState} draft
 * @param {Monster} m
 */
export function setupMidBoss(draft, m) {
  const u = uniqueMidBoss(m.species);
  if (u?.style === "mimic") m.disguised = true;
  if (u?.style === "shade") spawnShade(draft, m);
}

/**
 * 本体の隣（主人公の隣は避ける）に影を 1 体置く。影は持ち場を持たないので封印に数えない。置けたら true。
 * @param {GameState} draft
 * @param {Monster} m 本体
 * @returns {boolean}
 */
export function spawnShade(draft, m) {
  const u = uniqueMidBoss(m.species);
  const cell = fitBeside(draft, m, sizeOf(m), (p) => distance({ ...p, size: m.size }, draft.player) > 1);
  if (!cell || !u) return false;
  draft.monsters.push({ ...m, id: draft.nextId, x: cell.x, y: cell.y, home: null, shade: true, by: m.id, scale: m.scale * (u.power ?? 1),
    skills: m.skills.map((s) => ({ ...s })), ail: { ...m.ail }, alert: 0 });
  draft.nextId += 1;
  return true;
}

/**
 * m のすぐ隣で、一辺 size の体が収まる空いた場所（左上のマス）。なければ null。
 * @param {GameState} state
 * @param {import("./body.js").Body} m
 * @param {number} [size]
 * @param {(p: import("@kit/grid").Point) => boolean} [ok] ほかの条件
 * @returns {import("@kit/grid").Point | null}
 */
export function fitBeside(state, m, size = 1, ok = () => true) {
  return around(m, size).find((p) => canStand(state, { ...p, size }, p) && ok(p)) ?? null;
}
