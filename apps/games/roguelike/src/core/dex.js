// 図鑑の記録（GD 31 章）。冒険の state とは別のデータで、1 手ごとに前後の state とそのターンの出来事から更新する。純粋（保存は main.js が @kit/storage で行う）。
import { SPECIES, speciesById } from "../data/monsters.js";
import { formsOf } from "../data/bosses.js";
import { LINEAGES } from "../data/lineages.js";
import { FLOORS, RANKS } from "../data/rules.js";
import { THEMES } from "../data/themes/index.js";
import { inCells } from "./body.js";
import { countsAsNushi } from "./elite.js";
import { markItems } from "./dex-items.js";
import { partyView } from "./vision.js";
import { rankOf } from "./stats.js";

/** @typedef {import("./reduce.js").GameState} GameState */
/** @typedef {import("./monster.js").Monster} Monster */
/** @typedef {"normal" | "shiny" | "nushi"} DexForm 通常・色違い・ぬし（ぬしは P27 で出てくる。記録の枠は先に持つ） */
/** @typedef {Record<DexForm, number>} FormCounts */
/**
 * 種族 1 つの記録。seen は見つけたか（1 / 0）、defeated・recruited は回数。skills は見たことのあるスキルの id、bestRank は仲間にした中での最高ランク（なければ null）。
 * @typedef {{ seen: FormCounts, defeated: FormCounts, recruited: FormCounts, skills: string[], bestRank: string | null }} DexEntry
 */
/** @typedef {{ met: number, defeated: number, bestTurns: number | null }} BossRecord 中ボス・大ボスの記録（出会った回数・倒した回数・いちばん短い撃破ターン数） */
/** @typedef {{ species: Record<string, DexEntry>, bosses: Record<string, BossRecord>, items?: string[] }} Dex items は手に入れたことのあるアイテム・装備の id（GD 69 章。前の版の記録にはない） */

const FORMS = /** @type {const} */ (["normal", "shiny", "nushi"]);

/** @returns {Dex} 何も記録していない図鑑 */
export function emptyDex() {
  return { species: {}, bosses: {} };
}

/**
 * 保存されていた値が図鑑の形か（読み込みの確かめ）。
 * @param {unknown} v
 * @returns {v is Dex}
 */
export function isDex(v) {
  if (!v || typeof v !== "object") return false;
  const d = /** @type {Dex} */ (v);
  const counts = (/** @type {unknown} */ c) => !!c && typeof c === "object" && FORMS.every((f) => typeof (/** @type {any} */ (c))[f] === "number");
  if (!d.species || typeof d.species !== "object" || !d.bosses || typeof d.bosses !== "object") return false;
  if (d.items !== undefined && !(Array.isArray(d.items) && d.items.every((id) => typeof id === "string"))) return false;
  return Object.values(d.species).every((e) => counts(e?.seen) && counts(e?.defeated) && counts(e?.recruited) && Array.isArray(e.skills) && (e.bestRank === null || typeof e.bestRank === "string"))
    && Object.values(d.bosses).every((b) => typeof b?.met === "number" && typeof b?.defeated === "number" && (b.bestTurns === null || typeof b.bestTurns === "number"));
}

/**
 * 個体の姿（ぬしを先に見る。特殊個体もぬしの姿に数える）。
 * @param {{ shiny: boolean, nushi?: boolean, elite?: boolean }} m
 * @returns {DexForm}
 */
export function formOf(m) {
  return countsAsNushi(m) ? "nushi" : m.shiny ? "shiny" : "normal";
}

/**
 * 中ボス・大ボスか（図鑑のボスの記録をつける相手）。
 * @param {Monster} m
 * @returns {boolean}
 */
export function isBossLike(m) {
  return speciesById(m.species).boss === true || m.home !== null;
}

/**
 * 主人公が初めて見た中ボス・大ボスに、見たターン（metTurn）を書く（撃破ターン数の起点で、地図の印を出すかの判定にも使う）。化けている間は見たことにしない（GD 35.3）。draft を書き換える。
 * @param {GameState} draft
 */
export function markMet(draft) {
  const visible = new Set(partyView(draft));
  for (const m of draft.monsters) {
    if (m.metTurn === undefined && !m.disguised && isBossLike(m) && inCells(visible, m, draft.map.width)) m.metTurn = draft.turn;
  }
}

/** @returns {DexEntry} */
function newEntry() {
  return { seen: { normal: 0, shiny: 0, nushi: 0 }, defeated: { normal: 0, shiny: 0, nushi: 0 }, recruited: { normal: 0, shiny: 0, nushi: 0 }, skills: [], bestRank: null };
}

/**
 * 1 手の前後から図鑑を更新した新しい図鑑（dex は変えない。何も変わらなければ dex をそのまま返す）。
 * 見つけた: 主人公から見えている敵（化けている中ボスは正体を現してから、ぬし専用モンスターは対面の窓を読んでから）。倒した: そのターンの defeat の出来事。仲間にした: 増えた仲間（最高ランクも）。スキル: 敵か仲間が使った skill の出来事。
 * ボス: metTurn が付いたら「出会った」、倒して同じ種族の中ボス・大ボスがいなくなったら「倒した」（ターン数 = 倒したターン − metTurn）。
 * 手に入れた: 持っている・着けているアイテム（core/dex-items.js）。
 * 形態の変わる大ボスは、どの姿で出会っても倒しても全部の姿に同じ回数とターン数を付ける（GD 36.3。食い違っている前の版の記録は、多いほうの回数・短いほうのターン数に揃える）。
 * @param {Dex} dex
 * @param {GameState} prev
 * @param {GameState} next
 * @returns {Dex}
 */
export function updateDex(dex, prev, next) {
  const box = { out: /** @type {Dex | null} */ (null) }; // 書き換えるときだけ複製する
  const edit = () => (box.out ??= structuredClone(dex));
  const current = () => box.out ?? dex;
  /** @param {string} id */
  const entry = (id) => (edit().species[id] ??= newEntry());
  /** @param {string} id */
  const boss = (id) => (edit().bosses[id] ??= { met: 0, defeated: 0, bestTurns: null });
  /** 同じ 1 体の全部の姿の記録に、回数を 1 足して（turns があれば最短も直して）揃える @param {string} id @param {"met" | "defeated"} key @param {number} [turns] */
  const bossAll = (id, key, turns = Infinity) => {
    const list = formsOf(id).map(boss);
    const count = Math.max(...list.map((b) => b[key])) + 1;
    const best = Math.min(turns, ...list.map((b) => b.bestTurns ?? Infinity));
    for (const b of list) { b[key] = count; b.bestTurns = Number.isFinite(best) ? best : null; }
  };
  const visible = new Set(partyView(next));
  for (const m of next.monsters) {
    if (m.disguised || (m.lair && m.told !== "met") || !inCells(visible, m, next.map.width)) continue;
    const f = formOf(m);
    if (!(current().species[m.species]?.seen[f] > 0)) entry(m.species).seen[f] = 1;
  }
  for (const m of next.monsters) {
    if (m.metTurn === undefined) continue;
    const before = prev.monsters.find((p) => p.id === m.id);
    if (before?.metTurn !== undefined) continue; // 姿が変わっただけでは増えない
    if (prev.monsters.some((p) => p.species === m.species && p.metTurn !== undefined)) continue; // 分かれた中ボスは 1 回と数える
    bossAll(m.species, "met");
  }
  for (const e of next.events) {
    if (e.kind === "defeat") {
      const m = prev.monsters.find((p) => p.id === e.id);
      if (!m) continue;
      const forms = formsOf(m.species);
      const times = Math.max(...forms.map((id) => entry(id).defeated[formOf(m)])) + 1;
      for (const id of forms) entry(id).defeated[formOf(m)] = times;
      if (!isBossLike(m) || next.monsters.some((o) => o.species === m.species && isBossLike(o))) continue;
      const start = Math.min(...prev.monsters.filter((p) => p.species === m.species && p.metTurn !== undefined).map((p) => /** @type {number} */ (p.metTurn)));
      bossAll(m.species, "defeated", next.turn - start);
    } else if (e.kind === "skill" && e.unit !== "player") {
      const u = [...next.monsters, ...next.allies, ...prev.monsters].find((x) => x.id === e.unit);
      if (u && !entry(u.species).skills.includes(e.skill)) entry(u.species).skills.push(e.skill);
    }
  }
  for (const a of next.allies) {
    const before = prev.allies.find((p) => p.id === a.id);
    if (before && before.fuse === a.fuse) continue;
    const en = entry(a.species);
    if (!before) {
      en.recruited[formOf(a)] += 1;
      en.seen[formOf(a)] = 1;
    } // 合成で上がったランクも、最高ランクに残す（GD 178 章）
    const rank = rankOf(a.ivs);
    if (en.bestRank === null || rankIndex(rank) < rankIndex(en.bestRank)) en.bestRank = rank;
  }
  return markItems(box.out ? trimUnchanged(dex, box.out) : dex, prev, next);
}

/**
 * 変わっていなければ元の dex を返す（新しい項目を作っただけで記録が増えていないとき）。
 * @param {Dex} dex
 * @param {Dex} out
 * @returns {Dex}
 */
function trimUnchanged(dex, out) {
  return JSON.stringify(dex) === JSON.stringify(out) ? dex : out;
}

/**
 * ランクの並びでの位置（小さいほど高い）。
 * @param {string} rank
 * @returns {number}
 */
export function rankIndex(rank) {
  const i = RANKS.findIndex((r) => r.rank === rank);
  return i < 0 ? RANKS.length : i;
}

/**
 * 種族を見つけたか（どれかの姿で）。
 * @param {Dex} dex
 * @param {string} id
 * @returns {boolean}
 */
export function hasSeen(dex, id) {
  const e = dex.species[id];
  return !!e && FORMS.some((f) => e.seen[f] > 0);
}

/**
 * 図鑑の達成率: 見つけた種族の数 / 全部の種族の数（種族のデータから数えるので、種族を足すと分母も増える）。
 * @param {Dex} dex
 * @param {string} [lineage] 系統で絞る
 * @returns {{ seen: number, total: number }}
 */
export function dexProgress(dex, lineage) {
  const list = SPECIES.filter((s) => lineage === undefined || s.lineage === lineage);
  return { seen: list.filter((s) => hasSeen(dex, s.id)).length, total: list.length };
}

/** @typedef {import("../data/monsters.js").Species} Species */
/** 図鑑の一覧のまとまり: 系統の id か、中ボス・ぬし専用・大ボス @typedef {{ id: string, species: readonly Species[] }} DexSection */

/**
 * 図鑑の一覧の並び（GD 185 章）: ふつうの種族を系統ごとに、そのあとに中ボス・ぬし専用・大ボス。中は、出はじめる階 → 出なくなる階 → 経験値の小さい順（大ボスは形態の順のまま）。
 * 種族のデータの並びは出現の抽選に使うので変えない。空のまとまりは出さない。
 * @param {string} [lineage] 系統で絞る
 * @returns {DexSection[]}
 */
export function dexSections(lineage) {
  const groupOf = (/** @type {Species} */ s) => (s.boss ? "boss" : s.lord ? "lord" : s.unique ? "midboss" : s.lineage);
  const list = SPECIES.filter((s) => lineage === undefined || s.lineage === lineage);
  return [...LINEAGES.map((l) => l.id), "midboss", "lord", "boss"].map((id) => ({
    id, species: list.filter((s) => groupOf(s) === id).sort((a, b) => a.floors.min - b.floors.min || a.floors.max - b.floors.max || a.exp - b.exp),
  })).filter((g) => g.species.length > 0);
}

/**
 * 種族が出てくる景色の id（図鑑の「出てくる景色」）。出やすい景色（Species.themes）があればそれ、大ボスはボス専用の景色、
 * それ以外は出てくる階の範囲と重なる景色（最後の階まで出るならボス階の景色も）。
 * @param {string} id
 * @returns {string[]}
 */
export function themesOf(id) {
  const s = speciesById(id);
  if (s.themes) return [...s.themes];
  if (s.boss) return THEMES.filter((t) => t.boss).map((t) => t.id);
  return THEMES.filter((t) => (t.boss ? s.floors.max >= FLOORS.last : s.floors.min <= t.floors[1] && s.floors.max >= t.floors[0])).map((t) => t.id);
}
