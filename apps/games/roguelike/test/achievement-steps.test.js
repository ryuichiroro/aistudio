// 続きものの実績の足した段（GD 260 章）: 届く数の境目、数え方と保存、ストックの枠、援護の極意。
import { test } from "node:test";
import assert from "node:assert/strict";
import { createRng } from "@kit/rng";
import { recordsOf, stockLimit } from "../src/core/achievements.js";
import { allyAttack } from "../src/core/actions.js";
import { retry } from "../src/core/checkpoint.js";
import { emptyDex, isDex } from "../src/core/dex.js";
import { clearEntry, emptyExpeditions, isExpeditions, recordClear } from "../src/core/expeditions.js";
import { createGame, reduce } from "../src/core/reduce.js";
import { ACHIEVEMENTS, BIG_HIT, NUSHI_GOAL } from "../src/data/achievements.js";
import { CLEAR_GOALS, HERO_GOALS, HIT_GOALS, MORE_STEPS, NUSHI_GOALS, SHINY_GOALS, STOCK_SLOTS, SUPPORT_GOALS, SUPPORT_MASTERY_RATE } from "../src/data/achievement-steps.js";
import { EXPEDITIONS } from "../src/data/expeditions.js";
import { HERO_CHOICES } from "../src/data/hero-look.js";
import { ALLY_MOVE } from "../src/data/rules.js";
import { createAchievements, createAchievementStore } from "../src/input/achievements.js";
import { createExpeditionFlow, createExpeditionStore } from "../src/input/expeditions.js";
import { createRunSave } from "../src/input/run-save.js";
import { fromAscii } from "./helpers.js";

/** @typedef {import("../src/core/reduce.js").GameState} GameState */
/** @typedef {import("../src/core/log.js").GameEvent} GameEvent */

const ivs = { hp: 5, atk: 5, def: 5, spd: 5, luk: 5 };
const logOf = (/** @type {string} */ id) => ACHIEVEMENTS.find((a) => a.id === id)?.log ?? "?";

/** @param {Record<string, string>} [data] */
function memory(data = {}) {
  return { data, getItem: (/** @type {string} */ k) => data[k] ?? null, setItem: (/** @type {string} */ k, /** @type {string} */ v) => { data[k] = v; } };
}
/** 保存先から開いた実績と冒険の記録（開き直すと、記録から達成を作り直す） @param {ReturnType<typeof memory>} [storage] @param {number} [runSupports] */
function open(storage = memory(), runSupports) {
  const expeditions = createExpeditionStore(storage);
  /** @type {string[]} */
  const told = [];
  const flow = createAchievements({ store: createAchievementStore(storage), records: recordsOf(expeditions.load(), [], emptyDex()), enabled: true, runSupports, clears: () => expeditions.load().clears, onEarned: (ids) => { told.push(...ids); } });
  return { storage, expeditions, flow, told };
}
/** 出来事だけを持つターン @param {GameEvent[]} events @returns {GameState} */
const turn = (...events) => ({ ...fromAscii(["#####", "#@M.#", "#####"]), events });
const attack = (/** @type {object} */ extra) => /** @type {GameEvent} */ ({ kind: "attack", from: { x: 2, y: 1 }, to: { x: 3, y: 1 }, attacker: 100, target: 1, hit: true, damage: 1, ...extra });
const support = (hit = true) => attack({ allySupport: true, hit, damage: hit ? 1 : 0 });
/** 大ボスを倒したターン @param {string} run @param {string} [hero] @returns {GameState} */
const victory = (run, hero) => /** @type {GameState} */ ({ ...turn({ kind: "defeat", at: { x: 3, y: 1 }, id: 9, boss: true, species: "ooguro2" }), status: "cleared", adventureId: run, ...(hero ? { hero } : {}) });
/** クリアしてから記録に書くまで（main と同じ順） @param {ReturnType<typeof open>} o @param {GameState} state */
function clear(o, state) {
  const after = o.flow.check(state);
  const entry = clearEntry(state, null, 1);
  assert.ok(entry);
  o.expeditions.save(recordClear(o.expeditions.load(), entry));
  return after;
}
/** 1 つ手前では未達成、届いたターンに 1 回だけ達成する @param {ReturnType<typeof open>} o @param {string} id @param {() => unknown} before @param {() => GameState} reach */
function reaches(o, id, before, reach) {
  before();
  assert.ok(!o.flow.done().includes(id), `${id}: 1 つ手前`);
  const state = reach();
  assert.ok(o.flow.done().includes(id) && state.log.includes(logOf(id)), id);
  assert.ok(!reach().log.includes(logOf(id)), `${id}: 二度は知らせない`);
  assert.equal(o.told.filter((x) => x === id).length, 1, id);
}

test("クリア回数: 5・15・30 回目の大ボスを倒したターンに達成し、同じ冒険は二重に数えない", () => {
  const o = open();
  let n = 0;
  for (const [id, goal] of /** @type {const} */ ([["clearVeteran", CLEAR_GOALS.veteran], ["clearLegend", CLEAR_GOALS.legend], ["clearParade", CLEAR_GOALS.parade]])) {
    reaches(o, id, () => {
      while (n < goal - 1) { n++; clear(o, victory(`run-${n}`)); }
      for (let i = 0; i < 3; i++) clear(o, victory(`run-${n}`)); // 同じ冒険をくり返しても増えない
    }, () => { const s = o.flow.check(victory(`run-${goal}`)); clear(o, victory(`run-${goal}`)); return s; });
    n = goal;
  }
  assert.equal(o.expeditions.load().clears.length, CLEAR_GOALS.parade);
  assert.deepEqual([CLEAR_GOALS.veteran, CLEAR_GOALS.legend, CLEAR_GOALS.parade], [5, 15, 30]);
});

test("主人公: 違う主人公の人数で見る。同じ主人公は何回でも 1 人、id のない記録は数えない", () => {
  const o = open(), [a, b, c] = HERO_CHOICES.map((h) => h.id);
  assert.equal(HERO_CHOICES.length, HERO_GOALS.trio);
  let n = 0;
  const win = (/** @type {string | undefined} */ hero) => clear(o, victory(`h-${++n}`, hero));
  reaches(o, "heroDuo", () => { win(undefined); win(undefined); win(a); win(a); win(a); }, () => win(b));
  reaches(o, "heroTrio", () => { win(a); win(b); }, () => win(c));
  assert.equal(o.expeditions.load().clears[0].hero, c);
  assert.ok(!("hero" in (clearEntry(victory("old"), null, 1) ?? {})));
});

test("援護: 100・500 回目に達成。外れた援護も 1 回、ふつうの攻撃は数えない。1 ターンに何回でも数える", () => {
  for (const [id, goal] of /** @type {const} */ ([["supportTrust", SUPPORT_GOALS.trust], ["supportBreath", SUPPORT_GOALS.breath]])) {
    const o = open(memory(), goal - 4);
    reaches(o, id, () => { o.flow.check(turn(support(), support(false), attack({}))); o.flow.check(turn(support())); }, () => o.flow.check(turn(support(false))));
  }
  assert.deepEqual([SUPPORT_GOALS.trust, SUPPORT_GOALS.breath], [100, 500]);
});

test("一撃: 段ごとのダメージに届いた 1 発で達成する。足しても届かない 2 発では達成しない", () => {
  assert.ok(BIG_HIT < HIT_GOALS.rock && HIT_GOALS.rock < HIT_GOALS.sky);
  for (const [id, goal] of /** @type {const} */ ([["hitRock", HIT_GOALS.rock], ["hitSky", HIT_GOALS.sky]])) {
    const o = open();
    reaches(o, id, () => o.flow.check(turn(attack({ damage: goal - 1 }), attack({ damage: goal - 1 }))), () => o.flow.check(turn(attack({ damage: goal }))));
  }
});

test("ぬし: 「ぬし使い」と同じ累計で、10・30 体目に達成する", () => {
  const joined = () => turn(/** @type {GameEvent} */ ({ kind: "recruit", at: { x: 2, y: 1 }, nushi: true }));
  for (const [id, goal] of /** @type {const} */ ([["nushiLine", NUSHI_GOALS.line], ["nushiLoved", NUSHI_GOALS.loved]])) {
    const storage = memory();
    createAchievementStore(storage).save({ done: [], nushi: goal - 2 });
    const o = open(storage);
    reaches(o, id, () => o.flow.check(joined()), () => o.flow.check(joined()));
  }
  assert.ok(NUSHI_GOAL < NUSHI_GOALS.line);
});

test("色違い: 図鑑で仲間にした色違いの合計が、3・10 体になったターンに達成する", () => {
  /** @param {number} n 2 つの種族に分けて数える */
  const dexOf = (n) => {
    const entry = (/** @type {number} */ shiny) => ({ seen: { normal: 1, shiny: 1, nushi: 0 }, defeated: { normal: 0, shiny: 0, nushi: 0 }, recruited: { normal: 4, shiny, nushi: 0 }, skills: [], bestRank: null });
    const dex = { ...emptyDex(), species: { mokori: entry(1), karatoge: entry(n - 1) } };
    assert.ok(isDex(dex));
    return dex;
  };
  for (const [id, goal] of /** @type {const} */ ([["shinyTrio", SHINY_GOALS.trio], ["shinyParade", SHINY_GOALS.parade]])) {
    const o = open();
    reaches(o, id, () => o.flow.check(turn(), dexOf(goal - 1)), () => o.flow.check(turn(), dexOf(goal)));
  }
});

test("足した 13 件はすべて上のどれかで確かめている", () => {
  assert.deepEqual(Object.values(MORE_STEPS).flat().map((a) => a.id).sort(), ["clearLegend", "clearParade", "clearVeteran", "heroDuo", "heroTrio", "hitRock", "hitSky", "nushiLine", "nushiLoved", "shinyParade", "shinyTrio", "supportBreath", "supportTrust"]);
});

test("起動時: 残っている記録で届いている分は、知らせずに達成済みになる", () => {
  const storage = memory(), before = open(storage);
  let data = emptyExpeditions();
  for (let i = 1; i <= CLEAR_GOALS.legend; i++) data = recordClear(data, { run: `r${i}`, at: i, boss: null, level: 1, turns: 1, time: null, seed: 1, party: [], equipment: [], hero: HERO_CHOICES[i % 2].id });
  before.expeditions.save(data);
  const o = open(storage);
  assert.deepEqual(["clearVeteran", "clearLegend", "heroDuo", "clearParade", "heroTrio"].map((id) => o.flow.done().includes(id)), [true, true, true, false, false]);
  assert.deepEqual([o.told, o.flow.earned(), o.flow.stockLimit()], [[], [], STOCK_SLOTS.legend]);
});

test("援護の累計: 冒険をまたいでも、倒れてやり直しても、急に閉じて再開しても正しい。達成のないターンには実績を保存しない", () => {
  const storage = memory(), runs = createRunSave(true, storage);
  let writes = 0;
  const counted = { ...storage, setItem: (/** @type {string} */ k, /** @type {string} */ v) => { writes++; storage.setItem(k, v); } };
  const stored = () => createAchievementStore(storage).load().supports ?? 0;
  createAchievementStore(storage).save({ done: ACHIEVEMENTS.map((a) => a.id).filter((id) => !id.startsWith("support")) });
  let { flow } = open(/** @type {any} */ (counted));
  assert.equal(flow.supports(), 0, "記録のない前の保存は 0 から");
  writes = 0;
  for (let i = 0; i < 5; i++) flow.check(turn(support()));
  assert.deepEqual([flow.supports(), stored(), writes], [5, 0, 0]);
  // 途中セーブだけが残って閉じた
  runs.save(createGame(1), flow.earned(), flow.supports());
  let loaded = runs.load();
  assert.ok(loaded.saved && !("supportCount" in loaded.saved));
  ({ flow } = open(storage, loaded.supports));
  assert.equal(flow.supports(), 5);
  // 道しるべへ戻っても減らない
  const { checkpoint: _, ...checkpoint } = createGame(1);
  const dead = flow.check(/** @type {GameState} */ ({ ...checkpoint, checkpoint, status: "dead", events: [support()] }));
  runs.save(retry(dead), flow.earned(), flow.supports());
  loaded = runs.load();
  ({ flow } = open(storage, loaded.supports));
  assert.equal(flow.supports(), 6);
  // 冒険が終わったら実績の側に残り、次の冒険で続きから数える
  flow.flush();
  runs.save(null, [], flow.supports());
  assert.deepEqual([stored(), runs.load().supports], [6, 0]);
  ({ flow } = open(storage, runs.load().supports));
  flow.check(turn(support()));
  assert.equal(flow.supports(), 7);
  // 古い途中セーブが残っていても、多いほうを使う。壊れた数は 0 と同じ
  for (const bad of [3, -1, 1.5, NaN]) assert.equal(open(storage, bad).flow.supports(), 6);
});

/** クリアして、連れている 1 体を連れて帰る @param {ReturnType<typeof open>} o @param {string} run */
function bringHome(o, run) {
  const state = victory(run);
  state.allies[0].joinedIvs = ivs;
  const checked = o.flow.check(state);
  const flow = createExpeditionFlow({ store: o.expeditions, state: () => checked, redraw() {}, enabled: true, stockLimit: o.flow.stockLimit });
  flow.cleared(1);
  flow.open("register");
  flow.pickRegistration(state.allies[0].id);
  return { panel: flow.view().panel?.kind, stock: o.expeditions.load().stock.length };
}

test("連れて帰った仲間は、達成の前は 10 体、5 回で 12 体、15 回で 14 体まで。超えると入れ替えを尋ねる", () => {
  const full = (/** @type {number} */ n) => Array.from({ length: n }, (_, i) => ({ id: i + 1, species: "mokori", ivs, shiny: false, name: "モコリ" }));
  const cleared = (/** @type {number} */ n) => Array.from({ length: n }, (_, i) => ({ run: `r${i}`, at: i, boss: null, level: 1, turns: 1, time: null, seed: 1, party: [], equipment: [], registered: true }));
  for (const [clears, limit] of [[0, 10], [3, 10], [4, 12], [13, 12], [14, 14], [20, 14]]) {
    const o = open();
    o.expeditions.save({ stock: full(limit - 1), clears: cleared(clears), nextId: limit + 5 });
    const again = open(o.storage);
    assert.deepEqual(bringHome(again, "last"), { panel: undefined, stock: limit }, `${clears + 1} 回目のクリアで ${limit} 体目`);
    if (clears === 0 || clears === 20) assert.deepEqual(bringHome(again, "over"), { panel: "replace", stock: limit });
  }
  assert.deepEqual([stockLimit([]), EXPEDITIONS.stockMax], [EXPEDITIONS.stockLimit, Math.max(...Object.values(STOCK_SLOTS))]);
});

test("14 体の保存は、実績の状態に関係なく読めて消えない。15 体は読まない", () => {
  const stock = (/** @type {number} */ n) => ({ ...emptyExpeditions(), nextId: 99, stock: Array.from({ length: n }, (_, i) => ({ id: i + 1, species: "mokori", ivs, shiny: false, name: "モコリ" })) });
  const o = open();
  o.expeditions.save(stock(14));
  for (const raw of [undefined, "{", '{"v":2,"data":{"done":[]}}', '{"v":2,"data":{"done":["clearVeteran"]}}']) {
    if (raw !== undefined) o.storage.data[/** @type {string} */ (Object.keys(o.storage.data).find((k) => k.includes("achievements")) ?? "dungeon-parade.achievements")] = raw;
    const again = open(o.storage);
    assert.equal(again.expeditions.load().stock.length, 14);
    assert.deepEqual(bringHome(again, `run-${raw}`), { panel: "replace", stock: 14 });
  }
  assert.ok(isExpeditions(stock(14)) && !isExpeditions(stock(15)));
});

/** 主人公越しに援護する場面。仲間を強くして、倍率の差が切り捨てで消えないようにする @param {string[]} done @param {string[]} [off] @param {string} [row] */
function battle(done, off, row = "#M@m...#") {
  const storage = memory();
  createAchievementStore(storage).save({ done, ...(off ? { off } : {}) });
  const state = fromAscii(["########", row, "########"], { rngState: 87 });
  Object.assign(state.allies[0], { level: 30, hp: 100, ivs: { hp: 15, atk: 15, def: 15, spd: 15, luk: 0 } });
  Object.assign(state.monsters[0], { hp: 99999 });
  const flow = open(storage).flow;
  return { flow, state: flow.equip(state) };
}
const hits = (/** @type {GameState} */ s) => s.events.flatMap((e) => (e.kind === "attack" && e.attacker === 100 ? [e] : []));

test("援護の極意: 援護だけが 1.05 倍になり、OFF なら掛からない。乱数の進み方は変わらず、ON でも援護の回数が増え続ける", () => {
  const wait = /** @type {const} */ ({ type: "wait" });
  const plain = battle([]), on = battle(["supportBreath"]), off = battle(["supportBreath"], ["supportBreath"]);
  assert.deepEqual([plain, on, off].map((b) => b.state.supportRate), [undefined, SUPPORT_MASTERY_RATE, undefined]);
  const [a, b, c] = [plain, on, off].map((x) => reduce(x.state, wait));
  const [base, up, same] = [a, b, c].map((s) => hits(s)[0]);
  assert.ok(base.hit && base.allySupport && up.allySupport, "極意が付いても援護の印は消えない");
  assert.ok(up.damage > base.damage && Math.abs(up.damage / base.damage - SUPPORT_MASTERY_RATE) < 0.03, `${base.damage} → ${up.damage}`);
  assert.equal(same.damage, base.damage);
  assert.equal(b.rngState, a.rngState);
  // 隣の敵へのふつうの攻撃と、仲間の技
  const near = [battle([], undefined, "#@Mm...#"), battle(["supportBreath"], undefined, "#@Mm...#")];
  const [n1, n2] = near.map((x) => hits(reduce(x.state, wait))[0]);
  assert.ok(n1.hit && !n1.allySupport);
  assert.equal(n2.damage, n1.damage);
  const skills = near.map((x) => { x.state.allies[0].skills = [{ id: "pounce", cd: 0 }]; return reduce(x.state, wait); });
  assert.ok(skills[0].events.some((e) => e.kind === "skill"), "技を使う");
  assert.equal(skills[1].monsters[0].hp, skills[0].monsters[0].hp);
  // 回数
  let s = on.state, made = 0;
  for (let i = 0; i < 3; i++) {
    const next = reduce({ ...s, player: { ...s.player, hp: 999 } }, wait); // 速い仲間は 1 ターンに 2 回援護する
    const now = hits(next).filter((e) => e.allySupport).length;
    assert.ok(now > 0);
    s = on.flow.check(next);
    assert.equal(on.flow.supports(), made += now);
  }
});

test("援護の印は元の倍率だけで決まり、倍率が 1 を超える極意でも消えない", () => {
  const { state } = battle([]);
  allyAttack(state, createRng(1), state.allies[0], 0, ALLY_MOVE.supportRate, 9);
  assert.equal(hits(state)[0].allySupport, true);
});

test("前の保存がすべて読め、選んだ称号とほかの設定が変わらない", () => {
  const storage = memory();
  const old = { done: ["firstRecruit", "shinyAlly", "topAlly", "heroMax"], nushi: 2, declined: 4, off: ["topAlly"], title: "firstRecruit" };
  createAchievementStore(storage).save(old);
  const archived = { run: "old", at: 1, boss: null, level: 3, turns: 120, time: null, seed: 12, party: [], equipment: [] };
  const stock = [{ id: 1, species: "mokori", ivs, shiny: false, name: "モコリ" }];
  storage.data[EXPEDITIONS.key] = JSON.stringify({ v: EXPEDITIONS.version, data: { stock, clears: [archived], nextId: 2 } });
  createRunSave(true, storage).save(createGame(5), ["firstRecruit"]);
  const { saved, runIds, supports } = createRunSave(true, storage).load();
  assert.deepEqual([saved?.seed, runIds, supports], [5, ["firstRecruit"], 0]);
  const o = open(storage, supports);
  assert.deepEqual(o.expeditions.load(), { stock, clears: [archived], nextId: 2 });
  assert.deepEqual([o.flow.titles().worn?.id, o.flow.off(), o.flow.supports()], ["firstRecruit", ["topAlly"], 0]);
  const now = createAchievementStore(storage).load();
  assert.deepEqual({ ...now, done: old.done }, old);
  assert.ok(old.done.every((id) => now.done.includes(id)));
});
