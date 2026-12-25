// 実績「ひとりが好き」と設定「仲間にしない」（GD 258 章）: 断った数の数え方、設定の出方と保存、自動の断りが窓で断ったのと同じ結果になること。
import { afterEach, beforeEach, test } from "node:test";
import assert from "node:assert/strict";
import { recordsOf } from "../src/core/achievements.js";
import { currentChoice } from "../src/core/choices.js";
import { retry } from "../src/core/checkpoint.js";
import { emptyDex } from "../src/core/dex.js";
import { emptyExpeditions, startWithStock } from "../src/core/expeditions.js";
import { noteNoJoin } from "../src/core/no-join.js";
import { expForNext } from "../src/core/progress.js";
import { createGame, reduce } from "../src/core/reduce.js";
import { ACHIEVEMENTS, ACHIEVEMENT_TEXT, DECLINE_GOAL, LONER_ID } from "../src/data/achievements.js";
import { bossAllyId } from "../src/data/boss-allies.js";
import { NO_JOIN_TEXT } from "../src/data/no-join.js";
import { LORDS } from "../src/data/lords.js";
import { LEVEL } from "../src/data/rules.js";
import { createAchievements, createAchievementStore } from "../src/input/achievements.js";
import { createRunSave } from "../src/input/run-save.js";
import { achievementGroups, cheerRow, runAchievementSummary } from "../src/ui/achievements.js";
import { canNoJoin, createControlSettingsStore, loadControlSettings, noJoinOn } from "../src/ui/control-settings.js";
import { createSettingRows } from "../src/ui/settings-rows.js";
import { installDom, removeDom } from "./fake-dom.js";
import { fromAscii } from "./helpers.js";

/** @typedef {import("../src/core/reduce.js").GameState} GameState */

beforeEach(installDom);
afterEach(removeDom);

const none = { cleared: false, topAlly: false, topTeam: false, nushi: 0, fuse: 0, heroMax: false, allyMax: false };
const ivs = { hp: 5, atk: 5, def: 5, spd: 5, luk: 5 };
const LOG = ACHIEVEMENTS.find((a) => a.id === LONER_ID)?.log ?? "";
const NO = /** @type {const} */ ({ type: "recruit", accept: false });

/** @param {Record<string, string>} [data] */
function memory(data = {}) {
  return { data, getItem: (/** @type {string} */ k) => data[k] ?? null, setItem: (/** @type {string} */ k, /** @type {string} */ v) => { data[k] = v; } };
}
const open = (storage = memory()) => createAchievements({ store: createAchievementStore(storage), records: none, enabled: true });
const offerOf = (/** @type {string} */ species) => ({ species, level: 1, ivs, shiny: false, x: 3, y: 1, skills: [] });
/** 申し出が出ている冒険 @returns {GameState} */
const offered = () => ({ ...fromAscii(["#######", "#@.M..#", "#######"]), offer: offerOf("karatoge") });
const declined = () => reduce(offered(), NO);

/** 主人公の右隣に HP 1 の敵がいる冒険 @param {object} extra 敵に足す印 @param {number} seed @param {string} [party] @param {number} [level] 最大ならレベルアップの選択を挟まない @returns {GameState} */
function facing(extra, seed, party = "M", level = LEVEL.maxLevel) {
  const s = fromAscii(["#########", `#${party}@m....#`, "#.......#", "#########"]);
  s.player.level = level;
  Object.assign(s.monsters[0], { hp: 1, skills: [], ...extra });
  s.rngState = seed;
  return s;
}
const lord = LORDS[0].species;
const KINDS = /** @type {Record<string, object>} */ ({ ふつう: {}, 色違い: { shiny: true }, ぬし: { nushi: true, title: 0 }, ぬし専用: { species: lord, nushi: true, title: 0, lair: 0 }, 大ボス: { species: "ooguro2", gate: 99 } });
const HIT = /** @type {const} */ ({ type: "attack", dir: "e" });

/** オフなら申し出が出る倒し方を探す @param {object} extra @param {string} [party] */
function kill(extra, party) {
  for (let seed = 1; seed < 400; seed++) {
    const before = facing(extra, seed, party);
    const off = reduce(before, HIT);
    if (off.offer || off.bossOffer) return { before, off, on: reduce(before, { ...HIT, noJoin: true }) };
  }
  throw new Error("申し出が出ない");
}
/** 演出の材料を除いた、冒険の結果 @param {GameState} s */
const result = (s) => ({ ...s, events: [] });

test("累計 9 回では未達成、10 回目に 1 回だけ達成する。冒険をまたいでも、倒れても、やり直しても減らない", () => {
  const storage = memory();
  let flow = open(storage);
  for (let i = 1; i < DECLINE_GOAL; i++) {
    if (i % 3 === 0) flow = open(storage); // 開き直して次の冒険
    const after = flow.check(declined());
    assert.ok(!after.log.includes(LOG), `${i} 回目`);
    flow.check({ ...after, status: "dead", events: [] });
    flow.equip(retry({ ...after, status: "dead", checkpoint: offered() }));
  }
  assert.ok(!flow.done().includes(LONER_ID));
  const tenth = flow.check(declined());
  assert.equal(tenth.log.at(-1), LOG);
  assert.equal(tenth.heroTitle, undefined, "称号は付かない");
  assert.ok(!flow.check(declined()).log.includes(LOG));
  assert.deepEqual(open(storage).done().filter((id) => id === LONER_ID), [LONER_ID]);
});

test("大ボスの申し出を断った分も数える。仲間にしたときと、自動で断ったときは増えない", () => {
  const count = (/** @type {GameState} */ s) => { const storage = memory(); open(storage).check(s); return createAchievementStore(storage).load().declined ?? 0; };
  const boss = /** @type {GameState} */ ({ ...offered(), offer: null, status: "cleared", bossOffer: offerOf(bossAllyId("ooguro")) });
  assert.equal(count(declined()), 1);
  assert.equal(count(reduce(boss, NO)), 1);
  assert.equal(count(reduce(boss, { type: "recruit", accept: true })), 0);
  assert.equal(count(reduce(offered(), { type: "recruit", accept: true })), 0);
  for (const [name, extra] of Object.entries(KINDS)) assert.equal(count(kill(extra).on), 0, name);
});

test("窓を出したまま中断して再開しても、1 つの申し出は 1 回だけ数える", () => {
  const storage = memory();
  const flow = open(storage);
  const waiting = flow.check(createGameWithOffer());
  createRunSave(true, storage).save(waiting, []);
  const { saved } = createRunSave(true, storage).load();
  assert.ok(saved?.offer);
  const again = open(storage);
  const after = again.check(reduce(again.equip(saved), NO));
  createRunSave(true, storage).save(after, []);
  const last = createRunSave(true, storage).load().saved;
  assert.ok(last && !last.offer);
  assert.equal(reduce(last, NO), last);
  assert.equal(createAchievementStore(storage).load().declined, 1);
});
/** @returns {GameState} */
const createGameWithOffer = () => ({ ...createGame(1), levelChoice: null, offer: offerOf("karatoge") });

test("前の保存に断った回数がなければ 0 から数え、壊れた値も 0。ほかの実績・効果・称号・設定は変わらない", () => {
  for (const bad of [undefined, "x", null, 1.5, -3]) {
    const storage = memory();
    const before = { done: ["firstRecruit", "topAlly"], nushi: 2, off: ["topAlly"], title: "firstRecruit" };
    createAchievementStore(storage).save(/** @type {any} */ ({ ...before, ...(bad === undefined ? {} : { declined: bad }) }));
    const flow = open(storage);
    assert.equal(flow.titles().worn?.id, "firstRecruit");
    assert.ok(!flow.done().includes(LONER_ID));
    flow.check(declined());
    assert.deepEqual(createAchievementStore(storage).load(), { ...before, declined: 1 });
  }
  const storage = memory();
  const store = createControlSettingsStore(storage);
  const old = { tips: false, showPad: true, foeHp: false, itemStep: /** @type {const} */ ("leave"), bumpAttack: true, keyHints: /** @type {const} */ ("always") };
  store.save(old);
  assert.deepEqual(loadControlSettings(store), { ...old, noJoin: false });
  store.save({ ...old, noJoin: true });
  assert.deepEqual(loadControlSettings(createControlSettingsStore(storage)), { ...old, noJoin: true });
  assert.equal(recordsOf(emptyExpeditions(), [], emptyDex()).declined, undefined);
});

test("設定の項目は達成の前は出ず、達成後に出る。最初はオフで、達成していないのにオンの保存はオフとして扱う", () => {
  const settings = loadControlSettings(createControlSettingsStore(memory()));
  assert.equal(settings.noJoin, false);
  /** @type {object[]} */
  const changes = [];
  const rows = createSettingRows((c) => { changes.push(c); }, false, () => {}, () => {});
  const line = /** @type {any} */ (rows.elements.at(-1));
  assert.ok(line.textContent.includes(NO_JOIN_TEXT.setting) && line.textContent.includes(NO_JOIN_TEXT.note));
  rows.update(settings, null, true, canNoJoin([]));
  assert.equal(line.style.display, "none");
  rows.update(settings, null, true, canNoJoin([LONER_ID]));
  assert.equal(line.style.display, "flex");
  const [button] = line.querySelectorAll();
  assert.equal(button.textContent, "OFF");
  button.click();
  assert.deepEqual(changes, [{ noJoin: true }]);
  assert.deepEqual([noJoinOn({ noJoin: true }, []), noJoinOn({ noJoin: true }, [LONER_ID]), noJoinOn({ noJoin: false }, [LONER_ID])], [false, true, false]);
});

test("ごほうびは達成の知らせと実績画面に「設定に「仲間にしない」が増える」と出る。達成前は隠す", () => {
  const text = "設定に「仲間にしない」が増える";
  assert.ok(cheerRow(LONER_ID)?.reward?.includes(text));
  assert.ok(runAchievementSummary([LONER_ID])?.[0].reward?.includes(text));
  const row = (/** @type {string[]} */ done) => achievementGroups(done).flatMap((g) => g.rows).find((r) => r.id === LONER_ID);
  assert.deepEqual(row([LONER_ID])?.gifts, [{ kind: "feature", text }]);
  assert.equal(row([])?.gifts, null);
  assert.ok(!JSON.stringify(row([])).includes(text));
  assert.equal(ACHIEVEMENT_TEXT.hidden, "達成すると分かる");
});

test("オンの間は、どの敵を倒しても窓が出ず仲間が増えない。結果は、同じ種でオフの窓を断ったときと同じ", () => {
  for (const [name, extra] of Object.entries(KINDS)) {
    for (const party of ["M", "."]) {
      const { before, off, on } = kill(extra, party);
      assert.ok(off.offer || off.bossOffer, name);
      assert.deepEqual([on.offer, on.bossOffer ?? null, on.offerQueue, on.bossMate], [null, null, undefined, undefined], name);
      assert.deepEqual(on.allies.map((a) => a.id), before.allies.map((a) => a.id), name);
      let hand = off;
      for (let i = 0; i < 5 && (hand.offer || hand.bossOffer); i++) hand = reduce(hand, NO);
      assert.deepEqual(result(on), result(hand), name);
      assert.deepEqual(on.events, off.events, `${name}: 演出の材料は同じ`);
      assert.equal(on.rngState, off.rngState, name);
    }
  }
});

test("申し出が出ない倒し方と、倒さない行動は、オンでもオフでも同じ", () => {
  for (let seed = 1; seed < 60; seed++) {
    const s = facing({}, seed);
    const off = reduce(s, HIT);
    if (!off.offer) assert.deepEqual(reduce(s, { ...HIT, noJoin: true }), off);
    assert.deepEqual(reduce(s, { type: "wait", noJoin: true }), reduce(s, { type: "wait" }));
  }
});

test("同じターンに道しるべで覚えた冒険にも、申し出は残らない", () => {
  let found = 0;
  for (let seed = 1; seed < 400 && !found; seed++) {
    const s = fromAscii(["########", "#@.mM..#", "########"], { level: 10 });
    Object.assign(s.monsters[0], { hp: 1, skills: [] });
    s.waypoints = [{ x: 2, y: 1, lit: true, used: true }];
    s.rngState = seed;
    const off = reduce(s, { type: "move", dir: "e" });
    if (!off.offer || !off.checkpoint?.offer) continue;
    found++;
    const on = reduce(s, { type: "move", dir: "e", noJoin: true });
    assert.deepEqual([on.offer, on.checkpoint?.offer], [null, null]);
    assert.equal(retry({ ...on, status: "dead" }).offer, null);
  }
  assert.equal(found, 1);
});

test("途中で切り替えると次に倒した敵から効き、出ている申し出は消えない", () => {
  const { off } = kill({});
  assert.ok(off.offer);
  assert.equal(reduce(off, { ...HIT, noJoin: true }), off);
  const joined = reduce(off, { type: "recruit", accept: true, noJoin: true });
  assert.equal(joined.allies.length, off.allies.length + 1, "出ている申し出は受けられる");
  const queued = { ...off, offerQueue: [offerOf("mokori")] };
  assert.equal(reduce(queued, { ...NO, noJoin: true }).offer?.species, "mokori", "続きの申し出も残る");
});

test("オンでも、ストックからの同行と今いる仲間は変わらない", () => {
  const entry = { id: 7, species: "mokori", name: "モコリ", shiny: false, ivs };
  const started = startWithStock(createGame(3), entry, "tank");
  assert.equal(started.allies.length, 1);
  const s = { ...started, allyPick: null, levelChoice: null };
  assert.deepEqual(reduce(s, { type: "wait", noJoin: true }).allies, reduce(s, { type: "wait" }).allies);
});

test("オンのままレベルアップが起きても、選択だけが順に出て、選び終わると動ける", () => {
  let seen = 0;
  for (let seed = 1; seed < 400 && !seen; seed++) {
    const s = facing({}, seed, "M", 10);
    s.player.exp = expForNext(s.player.level) - 1;
    const off = reduce(s, HIT);
    if (!off.offer || !off.levelChoice) continue;
    seen++;
    let on = reduce(s, { ...HIT, noJoin: true });
    assert.equal(currentChoice(on), currentChoice(off));
    for (let i = 0; i < 9 && currentChoice(on); i++) {
      const choice = currentChoice(on);
      assert.notEqual(choice, "recruit");
      const next = reduce(on, /** @type {any} */ (choice === "learn" ? { type: "learn", forget: null, noJoin: true } : { type: choice === "choose" ? "choose" : choice === "art" ? "artPick" : "allyPick", index: 0, noJoin: true }));
      assert.notEqual(next, on, String(choice));
      on = next;
    }
    assert.equal(currentChoice(on), null);
    assert.equal(reduce(on, { type: "wait", noJoin: true }).turn, on.turn + 1);
  }
  assert.equal(seen, 1);
});

test("オンのまま一度も仲間を連れずにクリアすると、「孤高のパレード」が達成になる", () => {
  const flow = open();
  const { on } = kill(KINDS["大ボス"], ".");
  assert.equal(on.status, "cleared");
  flow.check(on);
  assert.ok(flow.done().includes("soloClear"));
  assert.ok(!flow.done().includes("firstRecruit"));
});

test("始めたとき・再開したときのログは 1 行だけ足し、元の state は変えない", () => {
  const s = createGame(1);
  const next = noteNoJoin(s);
  assert.deepEqual(next.log, [...s.log, "「仲間にしない」がオンです"]);
  assert.deepEqual({ ...next, log: s.log, logged: s.logged }, s);
});
