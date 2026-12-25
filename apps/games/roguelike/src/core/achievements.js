// 実績の判定（GD 188・245 章）。純粋関数だけ。保存と通知は input/achievements.js。
import { countsAsNushi } from "./elite.js";
import { ACHIEVEMENTS, ALLY_ORDER_ID, CRIT_STREAK, DECLINE_GOAL, FUSE_GOALS, TOP_ALLY_RANK } from "../data/achievements.js";
import { DUNGEONS } from "../data/dungeons.js";
import { EXPEDITIONS } from "../data/expeditions.js";
import { UNIQUE_MIDBOSSES } from "../data/midbosses.js";
import { itemById } from "../data/items.js";
import { speciesById } from "../data/monsters.js";
import { FLOORS, LEVEL, RECRUIT } from "../data/rules.js";
import { clearCounts } from "./achievement-counts.js";
import { withBossMate } from "./boss-recruit.js";
import { updateDex } from "./dex.js";
import { bossesCleared } from "./expeditions.js";
import { wornTitle } from "./hero-title.js";
import { withMastery } from "./effective.js";
import { lostAllies } from "./revive.js";
import { rankOf } from "./stats.js";
import { stairsSealed } from "./units.js";

/** @typedef {import("./log.js").GameEvent} GameEvent */
/** @typedef {import("./reduce.js").GameState} GameState */
/** @typedef {{ cleared: boolean, topAlly: boolean, topTeam: boolean, nushi: number, fuse: number, heroMax: boolean, allyMax: boolean, bossKinds?: number, recruited?: boolean, firstGuard?: boolean, secondFloor?: boolean, fullParty?: boolean, lastFloor?: boolean, topHit?: number, declined?: number, supports?: number, clears?: number, clearHeroes?: number } & Partial<DexFacts>} Records 実績の判定に使う記録。declined は申し出を断った累計、supports は後ろからの援護の累計、clears はクリアの回数、clearHeroes はクリアした主人公の人数、bossKinds は図鑑に記録された大ボスの撃破種類数、topHit はそのターンに主人公か仲間が 1 発で敵に与えた最大のダメージ */
/** @typedef {{ bossKinds: number, shinyMet: boolean, shinyAlly: boolean, nushiMet: boolean, nushiAlly: boolean, lordMet: boolean, lordAlly: boolean, epicItem: boolean, shinyAllies: number }} DexFacts 図鑑から分かること（shinyAllies は仲間にした色違いの合計） */
/** @typedef {{ done: string[], nushi?: number, declined?: number, supports?: number, off?: string[], classLocked?: boolean, title?: string | null }} Achieved 保存する達成状態（title は名乗る称号をもらった実績の id。null は称号なし、項目がなければ一度も選んでいない。classLocked は仲間のクラスがまだロック中か。なければ解放済み。達成した実績の id と、仲間にしたぬしの累計、申し出を断った累計 declined、後ろからの援護の累計 supports。数え始める前の保存には累計がない。off は効果を OFF にした実績の id で、なければすべて ON） */

/** 条件の種類 → 満たしたか @type {Readonly<Record<import("../data/achievements.js").Achievement["when"], (events: readonly GameEvent[], records: Records, goal: number) => boolean>>} */
const CONDITIONS = Object.freeze({
  recruited: (events, records) => !!records.recruited || events.some((e) => e.kind === "recruit"),
  firstGuard: (events, records) => !!records.firstGuard || events.some((e) => e.kind === "defeat" && e.guardFloor === 1),
  secondFloor: (events, records) => !!records.secondFloor || events.some((e) => e.kind === "floor" && e.floor === 2),
  fullParty: (events, records) => !!records.fullParty || records.topTeam || events.some((e) => e.kind === "effect" && (e.partySize ?? 0) >= RECRUIT.maxAllies),
  allySupport: (events) => events.some((e) => e.kind === "attack" && e.allySupport === true),
  shinyMet: (_, records) => !!records.shinyMet,
  nushiMet: (_, records) => !!records.nushiMet,
  lordMet: (_, records) => !!records.lordMet,
  shinyAlly: (_, records) => !!records.shinyAlly,
  nushiAlly: (_, records) => !!records.nushiAlly,
  epicItem: (_, records) => !!records.epicItem,
  lastFloor: (_, records) => !!records.lastFloor,
  bigHit: (_, records, goal) => (records.topHit ?? 0) >= goal,
  critStreak: (events) => events.some((e) => e.kind === "attack" && (e.critStreak ?? 0) >= CRIT_STREAK),
  lordAlly: (_, records) => !!records.lordAlly,
  declined: (_, records) => (records.declined ?? 0) >= DECLINE_GOAL,
  clear: (events, records) => records.cleared || events.some((e) => e.kind === "defeat" && e.boss),
  topAlly: (_, records) => records.topAlly,
  topTeam: (_, records) => records.topTeam,
  nushi: (_, records, goal) => records.nushi >= goal,
  fuse: (_, records, goal) => records.fuse >= goal,
  heroMax: (_, records) => records.heroMax,
  allyMax: (_, records) => records.allyMax,
  partyClear: (events) => events.some((e) => e.kind === "defeat" && e.boss && e.partyClear === true),
  soloClear: (events) => events.some((e) => e.kind === "defeat" && e.boss && e.soloClear === true),
  bossKinds: (_, records, goal) => (records.bossKinds ?? 0) >= goal,
  clears: (_, records, goal) => (records.clears ?? 0) >= goal,
  supports: (_, records, goal) => (records.supports ?? 0) >= goal,
  shinyAllies: (_, records, goal) => (records.shinyAllies ?? 0) >= goal,
  clearHeroes: (_, records, goal) => (records.clearHeroes ?? 0) >= goal,
});

/** 個体値ランクが SS の個体がいるか @param {readonly { ivs: import("./stats.js").Stats }[]} members 仲間やストック @returns {boolean} */
export function hasTopAlly(members) {
  return members.some((m) => rankOf(m.ivs) === TOP_ALLY_RANK);
}

/** 冒険中の隊: 加わったターンのうちに倒れた仲間と、持ち帰り候補の大ボスも含む @param {GameState} state */
const partyOf = (state) => [...withBossMate(state).allies, ...lostAllies(state)];

/** 仲間の枠いっぱいが同時に SS か。そのターンのうちに倒れた仲間も、倒れる前にそろっていたものとして数える（持ち帰り候補の大ボスは隊に入らないので数えない） @param {GameState} state @returns {boolean} */
function isTopTeam(state) {
  const down = state.events.flatMap((e) => (e.kind === "allyDown" ? [e.id] : []));
  return [...state.allies, ...lostAllies(state).filter((a) => down.includes(a.id))].filter((a) => hasTopAlly([a])).length >= RECRUIT.maxAllies;
}

/** 隊のいちばん高い合成値 @param {GameState} state @returns {number} */
function topFuse(state) {
  return Math.max(0, ...partyOf(state).map((a) => a.fuse ?? 0));
}

/** 主人公か仲間（このターンに倒れた者も）が、そのターンに 1 発で敵に与えた最大のダメージ。同士討ちと、魅了された敵の攻撃は数えない @param {GameState} state @returns {number} */
function topHit(state) {
  const party = new Set(/** @type {import("./log.js").UnitRef[]} */ (["player", ...partyOf(state).map((a) => a.id)]));
  return Math.max(0, ...state.events.map((e) => (e.kind === "attack" && e.hit && party.has(e.attacker) && !party.has(e.target) ? e.damage : 0)));
}

/** 図鑑から分かること。ぬし専用モンスターも図鑑ではぬしの姿なので、種族で分ける @param {import("./dex.js").Dex} dex @returns {DexFacts} */
export function dexFacts(dex) {
  const all = Object.entries(dex.species).map(([id, entry]) => ({ ...entry, lord: speciesById(id).lord === true }));
  const nushi = all.filter((e) => !e.lord), lords = all.filter((e) => e.lord);
  return { bossKinds: bossesCleared(dex),
    shinyMet: all.some((e) => e.seen.shiny > 0), shinyAlly: all.some((e) => e.recruited.shiny > 0), shinyAllies: all.reduce((n, e) => n + e.recruited.shiny, 0),
    nushiMet: nushi.some((e) => e.seen.nushi > 0), nushiAlly: nushi.some((e) => e.recruited.nushi > 0),
    lordMet: lords.some((e) => e.seen.nushi > 0), lordAlly: lords.some((e) => e.recruited.nushi > 0),
    epicItem: (dex.items ?? []).some((id) => itemById(id).rarity === "epic") };
}

/** 最大 Lv か @param {{ level: number }} unit @returns {boolean} */
const isMax = (unit) => unit.level >= LEVEL.maxLevel;

/** そのターンに仲間にしたぬしの数 @param {readonly GameEvent[]} events @returns {number} */
export function nushiJoined(events) {
  return events.filter((e) => e.kind === "recruit" && e.nushi).length;
}

/** そのターンに窓で断った申し出の数（「仲間にしない」で断った分は入らない。GD 258 章） @param {readonly GameEvent[]} events @returns {number} */
export function offersDeclined(events) {
  return events.filter((e) => e.kind === "decline").length;
}

/** 仲間にしたぬしの累計の始まり: 保存した累計（なければ・壊れていれば 0）と、ストックにいるぬしの数の多いほう @param {Achieved} saved @param {Records} records @returns {number} */
export function nushiTotal(saved, records) {
  return Math.max(Number.isSafeInteger(saved.nushi) ? saved.nushi ?? 0 : 0, records.nushi);
}

/**
 * 冒険中の判定に使うもの。踏破はそのターンの事実で決まるので、ここでは false。
 * @param {GameState} state
 * @param {number} nushi 仲間にしたぬしの累計
 * @param {DexFacts} [facts] 図鑑から分かること
 * @param {number} [declined] 申し出を断った累計
 * @param {Partial<Records>} [counts] ほかの累計（援護・クリアの回数・クリアした主人公の人数）
 * @returns {Records}
 */
export function recordsInRun(state, nushi, facts, declined = 0, counts) {
  return { ...counts, cleared: false, topAlly: hasTopAlly(partyOf(state)), topTeam: isTopTeam(state), nushi, declined, fuse: topFuse(state), heroMax: isMax(state.player), allyMax: partyOf(state).some(isMax), ...facts,
    fullParty: state.allies.length >= RECRUIT.maxAllies, lastFloor: state.floor >= FLOORS.last, topHit: topHit(state) };
}

/**
 * 新しく達成した実績の id（定義の順）。達成済みのものは返さない。
 * @param {readonly GameEvent[]} events そのターンの事実（state.events）
 * @param {Records} records これまでの記録
 * @param {readonly string[]} done 達成済みの id
 * @returns {string[]}
 */
export function newAchievements(events, records, done) {
  const fused = ACHIEVEMENTS.some((a) => a.when === "fuse" && done.includes(a.id));
  const known = { ...records, ...(done.includes(ALLY_ORDER_ID) || done.includes("topTeam") ? { fullParty: true } : {}), ...(fused ? { fuse: Math.max(records.fuse, FUSE_GOALS.first) } : {}) };
  return ACHIEVEMENTS.filter((a) => !done.includes(a.id) && CONDITIONS[a.when](events, known, a.goal ?? 0)).map((a) => a.id);
}

/**
 * 既存の記録をまとめる。クリア記録ができる前の踏破も、ハイスコアと図鑑の大ボス撃破から分かる。
 * @param {import("./expeditions.js").Expeditions} expeditions
 * @param {readonly import("./highscores.js").ScoreEntry[]} scores
 * @param {import("./dex.js").Dex} dex
 * @param {GameState | null} [run] 途中セーブの冒険（合成値と仲間の Lv はストックに残らないので、ここだけで分かる）
 * @returns {Records}
 */
export function recordsOf(expeditions, scores, dex, run = null) {
  const heroes = [...expeditions.clears, ...scores, ...(run ? [run.player] : [])];
  const facts = dexFacts(run ? updateDex(dex, run, run) : dex); // 図鑑に残っていなくても、途中セーブで見えている敵と持ち物は分かる
  const { bossKinds } = facts;
  const members = [...expeditions.stock, ...(run ? partyOf(run) : [])].map((m) => ({ shiny: !m.nushi && m.shiny, nushi: countsAsNushi(m) && !speciesById(m.species).lord, lord: m.nushi === true && speciesById(m.species).lord === true }));
  const mate = (/** @type {"shiny" | "nushi" | "lord"} */ kind) => members.some((m) => m[kind]);
  const cleared = expeditions.clears.length > 0 || scores.some((s) => s.cleared) || bossKinds > 0;
  const firstGuard = (run?.floor === 1 && run.midRoom != null && !stairsSealed(run)) || UNIQUE_MIDBOSSES.some(({ species, floors }) =>
    floors.min === 1 && floors.max === 1 && (dex.bosses[species]?.defeated ?? 0) > 0);
  return { cleared, ...clearCounts(expeditions.clears), topAlly: hasTopAlly(expeditions.stock), topTeam: run !== null && isTopTeam(run), nushi: expeditions.stock.filter(countsAsNushi).length, fuse: run ? topFuse(run) : 0,
    heroMax: heroes.some(isMax), allyMax: run !== null && partyOf(run).some(isMax), ...facts,
    shinyMet: facts.shinyMet || mate("shiny"), shinyAlly: facts.shinyAlly || mate("shiny"), nushiMet: facts.nushiMet || mate("nushi"), nushiAlly: facts.nushiAlly || mate("nushi"),
    lordMet: facts.lordMet || mate("lord"), lordAlly: facts.lordAlly || mate("lord"),
    lastFloor: cleared || [run, ...scores].some((s) => (s?.floor ?? 0) >= FLOORS.last),
    recruited: (run?.recruits ?? 0) > 0 || scores.some((s) => s.recruits > 0), firstGuard,
    secondFloor: cleared || (run?.floor ?? 0) >= 2 || scores.some((s) => s.floor >= 2),
    fullParty: (run?.allies.length ?? 0) >= RECRUIT.maxAllies || expeditions.clears.some((c) => c.party.length >= RECRUIT.maxAllies) };
}

/**
 * 選べるダンジョン（解放する実績がないものは最初から選べる）。
 * @param {readonly string[]} done 達成済みの id
 * @returns {Readonly<import("../data/dungeons.js").Dungeon>[]}
 */
export function openDungeons(done) {
  return DUNGEONS.filter((d) => {
    const keys = ACHIEVEMENTS.filter((a) => a.unlocks === d.id);
    return keys.length === 0 || keys.some((a) => done.includes(a.id));
  });
}

/** ON / OFF を選べる性能アップ（パッシブ）のある実績か。ダンジョンの解放・称号・連れて帰った仲間を残せる数は選べない @param {Readonly<import("../data/achievements.js").Achievement>} a @returns {boolean} */
export const isPassive = ({ departSlots, allyRate, fuseUp, stockLevel, supportRate }) => Boolean(departSlots || allyRate || fuseUp || stockLevel || supportRate);

/** 効果が効いている実績の id: 達成済みから、OFF にしたパッシブを除く（GD 199 章） @param {readonly string[]} done 達成済みの id @param {readonly string[]} off @returns {string[]} */
export function activePerks(done, off) {
  return done.filter((id) => !off.includes(id) || !ACHIEVEMENTS.some((a) => a.id === id && isPassive(a)));
}

/** 出発時にストックから連れて行ける数 @param {readonly string[]} done 効いている実績の id @returns {number} */
export function departSlots(done) {
  return Math.max(EXPEDITIONS.departSlots, ...ACHIEVEMENTS.filter((a) => done.includes(a.id)).map((a) => a.departSlots ?? 0));
}

/** 連れて帰った仲間を残しておける数（OFF にはできないので、達成済みの id で決まる。GD 260 章） @param {readonly string[]} done 達成済みの id @returns {number} */
export function stockLimit(done) {
  return Math.max(EXPEDITIONS.stockLimit, ...ACHIEVEMENTS.filter((a) => done.includes(a.id)).map((a) => a.stockSlots ?? 0));
}

/** ストックから連れて行く仲間が始まる Lv @param {readonly string[]} done 効いている実績の id @returns {number} */
export function stockLevel(done) {
  return Math.max(EXPEDITIONS.startLevel, ...ACHIEVEMENTS.filter((a) => done.includes(a.id)).map((a) => a.stockLevel ?? 0));
}

/**
 * 実績の効果（合成の上がり幅の合計、主人公の称号、仲間全員の能力の倍率、援護の倍率）を載せた state（変わらなければ同じ state）。
 * @param {GameState} state
 * @param {readonly string[]} done 効いている実績の id（activePerks）
 * @param {import("./hero-title.js").ChosenTitle} [chosen] 選んだ称号
 * @returns {GameState}
 */
export function withPerks(state, done, chosen) {
  const got = ACHIEVEMENTS.filter((a) => done.includes(a.id));
  const fuseUp = got.reduce((n, a) => n + (a.fuseUp ?? 0), 0);
  const heroTitle = wornTitle(done, chosen)?.title;
  const allyRate = Math.max(1, ...got.map((a) => a.allyRate ?? 1));
  const supportRate = Math.max(1, ...got.map((a) => a.supportRate ?? 1));
  const bossUnlock = Math.max(0, ...got.filter((a) => a.when === "bossKinds").map((a) => a.goal ?? 0));
  if ((state.fuseUp ?? 0) === fuseUp && state.heroTitle === heroTitle && (state.allyRate ?? 1) === allyRate && (state.supportRate ?? 1) === supportRate
    && (state.bossUnlock ?? 0) === bossUnlock && state.allies.every((a) => (a.mastery ?? 1) === allyRate)) return state;
  const { heroTitle: _, allyRate: __, bossUnlock: ___, supportRate: ____, ...rest } = state;
  return { ...rest, ...(fuseUp > 0 || state.fuseUp !== undefined ? { fuseUp } : {}), ...(heroTitle ? { heroTitle } : {}),
    ...(allyRate > 1 ? { allyRate } : {}), ...(supportRate > 1 ? { supportRate } : {}), ...(bossUnlock > 0 ? { bossUnlock } : {}), allies: state.allies.map((a) => withMastery(a, allyRate)) };
}

/**
 * 保存された値が達成状態の形か。
 * @param {unknown} v
 * @returns {v is Achieved}
 */
export function isAchieved(v) {
  return v !== null && typeof v === "object" && "done" in v && Array.isArray(v.done) && v.done.every((id) => typeof id === "string");
}

/**
 * 前の版の達成状態を今の形に直す。version 1 の「至高の相棒」は達成済みのまま残し、効果は今の定義（仲間の極意）になる。
 * 2 体連れて行ける効果は、版 2 で足した「至高の絆」を達成するまで外れる。
 * @param {unknown} data
 * @param {number} from 保存されていた版
 * @returns {unknown} 直せない版なら null（既定値に戻る）
 */
export function migrateAchieved(data, from) {
  if (from !== 1 || !isAchieved(data)) return null;
  return { ...data, done: data.done.filter((id) => id !== "topTeam") };
}
