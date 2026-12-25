// 仲間（GD 10 章）: 倒したときの判定、申し出への返事（入れ替えを含む）、お別れ、置き場所。
import { countsAsNushi, eliteSlots } from "./elite.js";
import { queueOffer } from "./choices.js";
import { speciesById } from "../data/monsters.js";
import { ALLY, ALLY_TACTICS, MIDBOSS, MIDBOSS_ALLY, RARE_ALLY, RECRUIT } from "../data/rules.js";
import { uniqueMidBoss } from "../data/midbosses.js";
import { NUSHI } from "../data/nushi.js";
import { MESSAGES } from "../data/messages.js";
import { FUSE_TEXT } from "../data/fuse.js";
import { SKILL_RULES } from "../data/skills.js";
import { distance } from "./body.js";
import { isWalkable } from "./map.js";
import { canSee } from "./vision.js";
import { monsterName, monsterStats } from "./monster.js";
import { unitName } from "./unit-name.js";
import { isOccupied } from "./units.js";
import { pushEvent, pushLog } from "./log.js";
import { emptyEquipment, inheritEquipment, returnEquipment } from "./equipment.js";
import { allyPower, partySpecial, passiveAmount } from "./effective.js";
import { noAilments, rollLearn } from "./skills.js";
import { nextAllyPick, trimSkills } from "./ally-class.js";
import { askClass } from "./class-lock.js";

/** @typedef {import("./reduce.js").GameState} GameState */
/** @typedef {import("./monster.js").Monster} Monster */
/** @typedef {import("./monster.js").Ally} Ally */
/** @typedef {import("@kit/rng").Rng} Rng */
/** @typedef {import("@kit/grid").Point} Point */
/** @typedef {Pick<Monster, "species" | "level" | "ivs" | "shiny" | "x" | "y" | "skills" | "nushi" | "title" | "elite"> & { name?: string }} Offer 仲間に加わりたい個体（倒した敵のまま。スキル・ぬしの二つ名も引き継ぐ） */

/**
 * 仲間になる確率 = 種族の仲間率（専用の中ボスは MIDBOSS.recruitRate）+ プレイヤー Lv × 0.5% + 招き笛の補正、上限 75%。大ボスは 0。
 * @param {string} species
 * @param {number} playerLevel
 * @param {number} bonus 招き笛の補正
 * @returns {number}
 */
export function recruitChance(species, playerLevel, bonus) {
  const s = speciesById(species);
  if (s.boss) return 0;
  return Math.min(RECRUIT.max, (s.unique ? MIDBOSS.recruitRate : s.recruitRate) + playerLevel * RECRUIT.perLevel + bonus);
}

/**
 * 仲間に加わるときの Lv: 主人公の Lv − levelGap（最低 1）。敵だったときの Lv は引き継がない（GD 52 章）。
 * @param {number} playerLevel
 * @returns {number}
 */
export function recruitLevel(playerLevel) {
  return Math.max(1, playerLevel - RECRUIT.levelGap);
}

/** ふつうの敵か: ぬし・色違い・中ボス・大ボスと、もともと仲間にならない種族を除く @param {Monster} m */
const isCommon = (m) => !m.nushi && !m.shiny && !m.home && m.lair === undefined && speciesById(m.species).recruitRate > 0;

/**
 * 倒した敵 m の仲間判定。クラスのロック中は、ふつうの敵なら必ず申し出る（GD 220 章）。成功すれば draft.offer に入れる（満員なら入れ替えの申し出になる）。
 * 大ボス、まだ片割れが残っている中ボスは判定しない（rng を進めない）。
 * @param {GameState} draft
 * @param {Rng} rng
 * @param {Monster} m
 */
export function rollRecruit(draft, rng, m) {
  const normal = recruitChance(m.species, draft.player.level, draft.recruitBonus + partySpecial(draft, "recruit") + passiveAmount(draft.player, "recruit"));
  const chance = m.nushi ? Math.max(normal, NUSHI.recruitRate) : draft.allies.length === 0 ? Math.min(RECRUIT.max, normal * RECRUIT.aloneRate) : normal; // ぬしは仲間になりたがりやすい（GD 32 章）
  const lord = m.lair !== undefined; // ぬし専用モンスターは必ず（ほかの申し出より先に。GD 91 章）
  if (!lord && (chance <= 0 || (m.home && draft.monsters.some((o) => o !== m && o.home)))) return;
  const sure = draft.classLocked === true && isCommon(m);
  const charmed = draft.charm === true && !sure && !m.nushi && !m.home; // なつき団子: 次に倒した普通の敵（GD 40 章）
  if (charmed) draft.charm = false;
  if (!rng.chance(sure || charmed || lord ? 1 : chance)) return;
  const name = monsterName(m);
  const level = recruitLevel(draft.player.level);
  const skills = eliteSlots(m, m.skills.map((s) => ({ id: s.id, cd: 0 }))); // 特殊個体の強化技は残る（GD 277 章）
  for (let l = m.level + 1; l <= level && skills.length < SKILL_RULES.max; l++) { // Lv が上がって加わるときは、その間の習得判定もする
    const id = rollLearn(rng, m.species, l, skills);
    if (id) skills.push({ id, cd: 0 });
  }
  queueOffer(draft, { species: m.species, level, ivs: { ...m.ivs }, shiny: m.shiny, x: m.x, y: m.y, skills, ...(m.nushi ? { nushi: true, title: m.title } : {}), ...(m.elite ? { elite: true } : {}) }, lord);
  pushLog(draft, draft.allies.length >= RECRUIT.maxAllies ? MESSAGES.recruitOfferFull(name) : MESSAGES.recruitOffer(name));
}

/**
 * 仲間になるときの能力の倍率: 専用の中ボス（GD 155 章）・色違い・ぬし（GD 169 章）。重なれば掛け合わせる。ふつうの仲間は 1。
 * @param {Pick<Offer, "species" | "shiny" | "nushi">} offer
 * @returns {{ power: number, hpRate: number }}
 */
export function allyBoost(offer) {
  const boosts = [
    ...(uniqueMidBoss(offer.species) ? [MIDBOSS_ALLY] : []),
    ...(offer.shiny ? [RARE_ALLY.shiny] : []),
    ...(offer.nushi && !speciesById(offer.species).lord ? [RARE_ALLY.nushi] : []),
  ];
  return boosts.reduce((a, b) => ({ power: a.power * b.power, hpRate: a.hpRate * b.hpRate }), { power: 1, hpRate: 1 });
}

/**
 * 申し出の個体を仲間として作る（HP 全快、経験値 0、装備なし）。中ボス・色違い・ぬしは能力が高め（allyBoost）。位置は申し出の場所、id は state.nextId。
 * @param {Pick<GameState, "nextId" | "allyRate">} state
 * @param {Offer} offer
 * @returns {Ally}
 */
export function allyFromOffer(state, offer) {
  const boost = allyBoost(offer);
  /** @type {Ally} */
  const ally = {
    id: state.nextId, species: offer.species, level: offer.level, ivs: { ...offer.ivs }, shiny: offer.shiny,
    x: offer.x, y: offer.y, hp: 0, goal: null, sleep: 0, scale: 1, home: null, exp: 0, regen: 0, hidden: 0, equipment: emptyEquipment(),
    skills: offer.skills.map((s) => ({ id: s.id, cd: 0, ...(s.plus ? { plus: s.plus } : {}) })), ail: noAilments(), buff: null, useSkills: true, tactic: ALLY_TACTICS.tactics[0],
    ...(offer.name === undefined ? {} : { name: offer.name }),
    ...(offer.nushi ? { nushi: true, title: offer.title } : {}),
    ...(offer.elite ? { elite: true } : {}),
    ...(boost.hpRate > 1 ? boost : {}),
    ...(state.allyRate ? { mastery: state.allyRate } : {}),
  };
  ally.hp = monsterStats(ally).hp;
  return ally;
}

/**
 * 申し出にこの返事ができるか。満員で加えるなら replaceId（今いる仲間の id）が要り、空きがあれば replaceId は付けない。断るのはいつでもよい。
 * @param {GameState} state
 * @param {boolean} accept
 * @param {number | undefined} replaceId
 * @returns {boolean}
 */
export function canAnswer(state, accept, replaceId) {
  if (!state.offer) return false;
  if (!accept) return true;
  const full = state.allies.length >= RECRUIT.maxAllies;
  return full ? state.allies.some((a) => a.id === replaceId) : replaceId === undefined;
}

/**
 * 今の申し出を片付け、次の申し出があれば出す。
 * @param {GameState} draft
 */
export function takeOffer(draft) {
  const [next, ...rest] = draft.offerQueue ?? [];
  draft.offer = next ?? null;
  if (rest.length) draft.offerQueue = rest;
  else delete draft.offerQueue;
}

/**
 * 申し出に答える（canAnswer が true のときだけ呼ぶ）。加えるなら倒れた場所の近く（だめならプレイヤーの近く）に置く。
 * 入れ替えなら replaceId の仲間を素材にして、同じ隊列の順番と場所（空いていなければ近く）に入れる。装備も引き継ぐ（GD 156・177 章）。
 * @param {GameState} draft
 * @param {boolean} accept
 * @param {number} [replaceId]
 * @param {(fresh: Ally, old: Ally) => Ally} [merge] 入れ替えで、素材の力を新しい仲間に合わせる（fuse.js の mergeWith）
 */
export function answerOffer(draft, accept, replaceId, merge = (fresh) => fresh) {
  const offer = draft.offer;
  if (!offer) return;
  let ally = allyFromOffer(draft, offer);
  const name = monsterName(ally);
  if (!accept) { takeOffer(draft); pushEvent(draft, { kind: "decline" }); pushLog(draft, MESSAGES.recruitDecline(name)); return; }
  const index = draft.allies.findIndex((a) => a.id === replaceId);
  const old = draft.allies[index];
  const placement = old ? { ...draft, allies: draft.allies.filter((a) => a !== old) } : draft;
  const pos = freeCellNear(placement, old ?? offer) ?? freeCellNear(placement, draft.player);
  if (!pos) return;
  takeOffer(draft);
  trimSkills(ally); // 3 つ目からのスキルはあとで選ぶ（GD 157 章）。受け継ぐ技を外さないよう、合成より先に
  const joinedIvs = { ...ally.ivs }; // 合成で上がる前の値（GD 12.2）
  if (old) {
    inheritEquipment(draft, old, ally);
    ally = merge(ally, old);
    ally.hp = allyPower(ally).hp; // 引き継いだ装備の分も満タンで迎える
    pushLog(draft, FUSE_TEXT.done(name, monsterName(old), ally.fuse ?? 0));
  }
  ally.x = pos.x;
  ally.y = pos.y;
  ally.joinedIvs = joinedIvs;
  if (old) draft.allies[index] = ally;
  else draft.allies.push(ally);
  draft.nextId += 1;
  draft.recruits += 1;
  pushEvent(draft, { kind: "recruit", id: ally.id, nushi: countsAsNushi(ally) });
  pushLog(draft, MESSAGES.recruitJoin(name));
  askClass(draft, { who: ally.id, kind: "class" });
  if (draft.classLocked) nextAllyPick(draft); // クラスを選ばないので、すぐスキルの 2 択へ
}

/**
 * id の仲間と別れる（戻らない）。装備は持ち物へ。いなければ何もしない。
 * @param {GameState} draft
 * @param {number} id
 */
export function farewell(draft, id) {
  const index = draft.allies.findIndex((a) => a.id === id);
  if (index < 0) return;
  const [ally] = draft.allies.splice(index, 1);
  returnEquipment(draft, ally);
  pushLog(draft, MESSAGES.farewell(unitName(draft, ally)));
}

/**
 * ターンの終わりに、はぐれた仲間をプレイヤーの近くへワープさせる（ログに出す）。
 * プレイヤーから warpDistance 以上離れたか、keepDistance より遠くでプレイヤーから見えない状態が warpHiddenTurns ターン続いた仲間が対象。
 * 置くのは主人公が通ってきた跡のうち空いている一番近いマス（一本道で急に前へ出ないように。GD 66 章）。跡が空いていなければ近くの空きマス。
 * @param {GameState} draft
 */
export function warpStrayAllies(draft) {
  const player = draft.player;
  for (const a of draft.allies) {
    const dist = distance(a, player);
    a.hidden = dist > ALLY.keepDistance && !canSee(draft.map, player, a) ? a.hidden + 1 : 0;
    if (dist < ALLY.warpDistance && a.hidden < ALLY.warpHiddenTurns) continue;
    const pos = draft.trail.find((p) => isWalkable(draft.map, p) && !isOccupied(draft, p)) ?? freeCellNear(draft, player);
    if (!pos) continue;
    Object.assign(a, { x: pos.x, y: pos.y, goal: null, hidden: 0 });
    pushLog(draft, MESSAGES.allyWarp(unitName(draft, a)));
  }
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
    draft.allies.push({ ...a, x: pos.x, y: pos.y, goal: null, hidden: 0 });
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
