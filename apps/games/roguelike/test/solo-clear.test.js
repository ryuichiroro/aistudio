// 神実績「孤高のパレード」（GD 233 章）: 一度も仲間がいない冒険のクリアだけで達成し、「神」の印はこの 1 件だけに出る。
import { afterEach, beforeEach, test } from "node:test";
import assert from "node:assert/strict";
import { createRng } from "@kit/rng";
import { COLOR } from "@kit/styles";
import { damageEnemy, hurtParty } from "../src/core/actions.js";
import { newAchievements, recordsOf } from "../src/core/achievements.js";
import { retry } from "../src/core/checkpoint.js";
import { emptyDex } from "../src/core/dex.js";
import { emptyExpeditions, startWithStock } from "../src/core/expeditions.js";
import { createGame, reduce } from "../src/core/reduce.js";
import { ACHIEVEMENTS, ACHIEVEMENT_STORE, ACHIEVEMENT_TEXT } from "../src/data/achievements.js";
import { TIER_BADGE } from "../src/data/achievement-look.js";
import { DUNGEONS } from "../src/data/dungeons.js";
import { createAchievements, createAchievementStore } from "../src/input/achievements.js";
import { createRunSave } from "../src/input/run-save.js";
import { achievementRows, cheerRow, runAchievementCards, runAchievementSummary } from "../src/ui/achievements.js";
import { createAchievementView } from "../src/ui/achievement-view.js";
import { contrast } from "./contrast.js";
import { El, installDom, removeDom } from "./fake-dom.js";
import { fromAscii, settle } from "./helpers.js";

/** @typedef {import("../src/core/reduce.js").GameState} GameState */

beforeEach(installDom);
afterEach(removeDom);

const ID = "soloClear";
const none = { cleared: false, topAlly: false, topTeam: false, nushi: 0, fuse: 0, heroMax: false, allyMax: false };
function memory() {
  const data = new Map();
  return { getItem: (/** @type {string} */ key) => data.get(key) ?? null, setItem: (/** @type {string} */ key, /** @type {string} */ value) => data.set(key, value) };
}
const open = (storage = memory()) => createAchievements({ store: createAchievementStore(storage), records: none, enabled: true });
const room = () => fromAscii(["#######", "#@....#", "#.....#", "#######"]);
const entry = { id: 7, species: "mokori", name: "モコリ", shiny: false, ivs: { hp: 5, atk: 5, def: 5, spd: 5, luk: 5 } };

/** 大ボスを置いて実際に倒した state @param {GameState} state @returns {GameState} */
function clear(state) {
  const draft = structuredClone(state);
  draft.events = [];
  const boss = structuredClone(fromAscii(["###", "#B#", "###"]).monsters[0]);
  Object.assign(boss, { id: 900, species: "ooguro2", gate: 99, x: draft.player.x + 1, y: draft.player.y });
  draft.monsters = [boss];
  damageEnemy(draft, createRng(1), boss, 9999, draft.player);
  assert.equal(draft.status, "cleared");
  return draft;
}
/** この冒険をクリアしたら達成するか @param {GameState} state */
const earns = (state) => { const flow = open(); flow.check(clear(state)); return flow.done().includes(ID); };
/** @param {GameState} state */
function die(state) {
  const draft = structuredClone(state);
  hurtParty(draft, draft.player, 99999);
  assert.equal(draft.status, "dead");
  return draft;
}
/** 仲間を倒れさせる @param {GameState} state */
function fell(state) {
  const draft = structuredClone(state);
  hurtParty(draft, draft.allies[0], 99999);
  assert.equal(draft.allies.length, 0);
  return draft;
}
/** 申し出が出ている state @param {GameState} state @returns {GameState} */
function offered(state) {
  const { id: _, hp: __, ...rest } = fromAscii(["####", "#@M#", "####"]).allies[0];
  return { ...state, offer: /** @type {any} */ ({ ...rest, x: 3, y: 1 }) };
}
const answer = (/** @type {GameState} */ s, /** @type {boolean} */ accept) => reduce(offered(s), { type: "recruit", accept });
/** 途中セーブに書いて読み直す @param {GameState} state @returns {GameState} */
function reload(state) {
  const storage = memory();
  createRunSave(true, storage).save(state, []);
  const { saved } = createRunSave(true, storage).load();
  assert.ok(saved);
  return saved;
}
/** 印を付ける前の版の途中セーブにする @param {GameState} state @returns {GameState} */
function old(state) {
  const { hadAlly: _, checkpoint, ...rest } = structuredClone(state);
  if (!checkpoint) return checkpoint === undefined ? rest : { ...rest, checkpoint };
  const { hadAlly: __, ...before } = checkpoint;
  return { ...rest, checkpoint: before };
}
const stocked = () => {
  const s = startWithStock(room(), entry, "tank");
  assert.equal(s.allies.length, 1);
  return s;
};

test("仲間 0 体で大ボスを倒すと達成し、2 回目は知らせない。負けたら達成しない", () => {
  const storage = memory(), flow = open(storage), won = clear(room());
  assert.equal(flow.check(won).heroTitle, "孤高");
  assert.ok(flow.earned().includes(ID));
  assert.equal(flow.check(won).log.filter((l) => l.includes("孤高")).length, 0);
  assert.equal(open(storage).check(won).log.filter((l) => l.includes("孤高")).length, 0);
  const lost = open();
  lost.check(die(room()));
  assert.ok(!lost.done().includes(ID));
  for (const { id } of DUNGEONS) assert.ok(earns({ ...room(), dungeon: id }), id);
});

test("断り続けても達成する。1 体でも受けたら、別れても倒れても達成しない", () => {
  let alone = room();
  for (let i = 0; i < 3; i++) alone = answer(alone, false);
  assert.ok(earns(alone));
  const joined = answer(room(), true);
  assert.deepEqual([joined.allies.length, joined.recruits], [1, 1]);
  assert.ok(!earns(joined));
  assert.ok(!earns(fell(joined)));
  const parted = reduce({ ...joined, allyPick: null }, { type: "farewell", id: joined.allies[0].id });
  assert.equal(parted.allies.length, 0);
  assert.ok(!earns(parted));
});

test("ストックから連れて出発したら、すぐ倒れて記録から消えても達成しない。連れて行かなければ印も残らない", () => {
  assert.equal(stocked().recruits, 0);
  assert.ok(!earns(stocked()));
  assert.ok(!earns({ ...fell(stocked()), lost: [], fallen: null }));
  assert.ok(!("hadAlly" in room()) && !("hadAlly" in createGame(1)));
  const full = { ...room(), turn: 1 };
  assert.equal(startWithStock(full, entry, "tank"), full, "加えられなければ印も付かない");
});

test("道しるべからのやり直しでも、倒れる前に仲間がいたら達成しない。いなければ達成する", () => {
  const point = room();
  const joined = fell({ ...answer(point, true), checkpoint: point });
  const back = retry(die(joined));
  assert.deepEqual([back.recruits, back.allies.length, back.checkpoint], [0, 0, null]);
  assert.ok(!earns(back));
  assert.ok(!earns(reload(settle({ ...back, allyPick: null }))));
  const alone = retry(die({ ...room(), checkpoint: point }));
  assert.ok(!("hadAlly" in alone));
  assert.ok(earns(alone));
});

test("途中セーブから再開しても変わらない。印のない古い途中セーブも、分かる分は仲間がいた冒険にする", () => {
  assert.ok(earns(reload(room())));
  assert.ok(!("hadAlly" in reload(room())));
  const gone = { ...fell(stocked()), lost: [], fallen: null };
  assert.ok(!earns(reload(gone)));
  for (const s of [old(stocked()), old(fell(stocked())), { ...old(room()), recruits: 1 }]) {
    assert.ok(!("hadAlly" in s));
    assert.ok(!earns(reload(s)));
  }
  const mate = reload(old(stocked()));
  assert.ok(!earns(reduce({ ...mate, allyPick: null }, { type: "farewell", id: mate.allies[0].id })), "読み込んだあとに別れても");
  assert.ok(!earns(reload({ ...old(room()), checkpoint: old(stocked()) })), "道しるべの時点にだけ仲間がいる");
});

test("クリア後に大ボスを仲間にしても達成のまま。これまでのクリア記録からは達成にしない", () => {
  const flow = open(), won = flow.check(clear(room()));
  const [bossMate] = fromAscii(["###", "#M#", "###"]).allies;
  flow.check({ ...won, bossMate, recruits: 1, events: [] });
  assert.ok(flow.done().includes(ID));
  const past = { run: "a", at: 1, boss: null, level: 5, turns: 10, time: null, seed: 1, party: [], equipment: [] };
  const score = { score: 1, floor: 5, level: 5, kills: 1, recruits: 0, cleared: true, seed: 1 };
  assert.ok(!newAchievements([], recordsOf({ ...emptyExpeditions(), clears: [past] }, [score], emptyDex()), []).includes(ID));
});

test("「神」の印はこの 1 件だけに、未達成・達成済み・バナー・今回獲得した実績で出る", () => {
  const ids = ACHIEVEMENTS.map((a) => a.id);
  assert.deepEqual(ACHIEVEMENTS.filter((a) => a.tier).map((a) => a.id), [ID]);
  for (const done of [[], ids]) assert.deepEqual(achievementRows(done).filter((r) => r.tier).map((r) => r.id), [ID]);
  assert.deepEqual(ids.filter((id) => cheerRow(id)?.tier), [ID]);
  const rows = runAchievementSummary(ids) ?? [];
  assert.deepEqual(rows.filter((r) => r.tier).map((r) => r.name), ["孤高のパレード"]);
  const titles = { owned: [], worn: null, missing: 0 };
  const list = (/** @type {string[]} */ done) => {
    const view = createAchievementView({ onToggle() {}, onTitles() {}, select() {} });
    view.update({ done, off: [], titles });
    return [view.element];
  };
  for (const cards of [list([]), list(ids), runAchievementCards(rows, null, () => {})]) {
    const badges = cards.flatMap((c) => /** @type {El} */ (/** @type {unknown} */ (c)).all()).filter((e) => e.dataset.tier !== undefined);
    assert.deepEqual(badges.map((e) => e.textContent), [ACHIEVEMENT_TEXT.tiers.god]);
  }
  const locked = achievementRows([]).find((r) => r.id === ID);
  assert.ok(locked && !locked.done && locked.condition.includes("連れて帰った仲間"));
  assert.equal(ACHIEVEMENT_STORE.version, 2);
});

test("「神」の印は、薄い金を重ねたどの地の上でも 4.5:1 以上で読める", () => {
  const [, gold, percent] = TIER_BADGE.background.match(/^color-mix\(in srgb, (#[0-9a-f]{6}) (\d+)%, transparent\)$/) ?? [];
  assert.ok(gold && percent, TIER_BADGE.background);
  const rgb = (/** @type {string} */ hex) => [1, 3, 5].map((i) => Number.parseInt(hex.slice(i, i + 2), 16));
  for (const under of [COLOR.background, COLOR.surface]) {
    const base = rgb(under), rate = Number(percent) / 100;
    const ground = `#${rgb(gold).map((c, i) => Math.round(c * rate + base[i] * (1 - rate)).toString(16).padStart(2, "0")).join("")}`;
    assert.ok(contrast(TIER_BADGE.color, ground) >= 4.5, `${under}: ${contrast(TIER_BADGE.color, ground).toFixed(2)}`);
  }
});
