// 実績「合成の達人」「合成の頂」「極めし者」「育ての親」（GD 194 章）: 届く手前と届いたとき、途中での保存、解放の効果。
import assert from "node:assert/strict";
import { test } from "node:test";
import { createRng } from "@kit/rng";
import { recordsOf } from "../src/core/achievements.js";
import { emptyDex } from "../src/core/dex.js";
import { emptyExpeditions, startWithStock, stockAlly } from "../src/core/expeditions.js";
import { allyGainExp, expForNext, gainExp } from "../src/core/progress.js";
import { createGame, reduce } from "../src/core/reduce.js";
import { isSavedGame } from "../src/core/save.js";
import { ACHIEVEMENTS, FUSE_GOALS } from "../src/data/achievements.js";
import { CLASS_RULES } from "../src/data/classes.js";
import { SPECIES } from "../src/data/monsters.js";
import { LEVEL } from "../src/data/rules.js";
import { createAchievements, createAchievementStore } from "../src/input/achievements.js";
import { createExpeditionFlow, createExpeditionStore } from "../src/input/expeditions.js";
import { achievementRows } from "../src/ui/achievements.js";
import { cardModel } from "../src/ui/card-model.js";
import { playerSheet } from "../src/ui/sheet-text.js";
import { fromAscii } from "./helpers.js";

const NONE = { iv: null, skill: null, forget: null };
const none = { cleared: false, topAlly: false, topTeam: false, nushi: 0, fuse: 0, heroMax: false, allyMax: false };
const IVS = { hp: 8, atk: 8, def: 8, spd: 8, luk: 8 };

function memory() {
  const data = new Map();
  return { getItem: (/** @type {string} */ key) => data.get(key) ?? null, setItem: (/** @type {string} */ key, /** @type {string} */ value) => data.set(key, value) };
}

const open = (storage = memory(), records = none) => createAchievements({ store: createAchievementStore(storage), records, enabled: true });

/** モコリ（合成値 value）とカラトゲを連れた state @param {number} [value] */
function party(value = 0) {
  const s = fromAscii(["#######", "#@MK..#", "#######"], { rooms: [{ x: 1, y: 1, w: 5, h: 1 }], level: 10, ivs: 3 });
  s.allies[0].fuse = value;
  return s;
}

/** 1 体目に 2 体目を合成する（極意なしなら +1） @param {import("../src/core/reduce.js").GameState} s */
const fuse = (s) => reduce(s, { type: "fuse", base: s.allies[0].id, material: s.allies[1].id, plan: NONE });

/** 主人公か仲間が最大 Lv の 1 つ手前から、あと 1 の経験値を得る前と得た後の state @param {"hero" | "ally"} who */
function nearMax(who) {
  const make = (/** @type {number} */ short) => {
    const s = party();
    const unit = who === "hero" ? s.player : s.allies[0];
    Object.assign(unit, { level: LEVEL.maxLevel - 1, exp: expForNext(LEVEL.maxLevel - 1) - 2 });
    if (who === "hero") gainExp(s, createRng(1), 2 - short);
    else allyGainExp(s, createRng(1), s.allies[0], 2 - short);
    assert.equal(unit.level, LEVEL.maxLevel - short);
    return s;
  };
  return { before: make(1), after: make(0) };
}

/** @param {string} id */
const logOf = (id) => ACHIEVEMENTS.find((a) => a.id === id)?.log;

test("合成の実績は、どれも 1 つ手前の値では未達成、届いた値で達成する", () => {
  assert.deepEqual(FUSE_GOALS, { first: 1, master: 30, expert: 50, peak: 99 });
  const ids = ["firstFuse", "fuseMaster", "fuseExpert", "fusePeak"];
  for (const [i, goal] of [FUSE_GOALS.master, FUSE_GOALS.expert, FUSE_GOALS.peak].entries()) {
    const flow = open();
    flow.check(fuse(party(goal - 2)));
    assert.deepEqual(flow.done(), ids.slice(0, i + 1));
    const top = flow.check(fuse(party(goal - 1)));
    assert.equal(top.allies[0].fuse, goal);
    assert.deepEqual([flow.done(), top.log.at(-1)], [ids.slice(0, i + 2), logOf(ids[i + 1])]);
  }
});

test("極めし者と育ての親は、最大 Lv の 1 つ手前では未達成、最大 Lv で達成してその場で保存する", () => {
  for (const [who, id] of /** @type {const} */ ([["hero", "heroMax"], ["ally", "allyMax"]])) {
    const { before, after } = nearMax(who);
    const storage = memory();
    const flow = open(storage);
    assert.equal(flow.check(before), before);
    assert.deepEqual(flow.done(), []);
    assert.equal(flow.check(after).log.at(-1), logOf(id));
    assert.deepEqual(open(storage).done(), [id], "冒険の途中でも保存されている");
    flow.check({ ...after, status: "dead", allies: [] });
    assert.deepEqual(open(storage).done(), [id], "ゲームオーバーでも残る");
  }
});

test("起動時: 途中セーブとハイスコアの Lv からも達成済みになる", () => {
  const read = (/** @type {import("../src/core/reduce.js").GameState | null} */ run, level = 1) => open(memory(), recordsOf(emptyExpeditions(), [{ score: 1, floor: 5, level, kills: 1, recruits: 0, cleared: false, seed: 1 }], emptyDex(), run)).done();
  assert.deepEqual(read(nearMax("hero").after), ["secondFloor", "lastFloor", "heroMax"]);
  assert.deepEqual(read(nearMax("ally").after), ["secondFloor", "lastFloor", "allyMax"]);
  assert.deepEqual([read(null, LEVEL.maxLevel - 1), read(null, LEVEL.maxLevel)], [["secondFloor", "lastFloor"], ["secondFloor", "lastFloor", "heroMax"]]);
});

test("極意と極意・二の上がり幅は重なる（合成 1 回 +1 → +2 → +3）", () => {
  const storage = memory();
  assert.equal(fuse(open(storage).equip(party(3))).allies[0].fuse, 4);
  open(storage).check(fuse(party(FUSE_GOALS.master - 1)));
  assert.equal(fuse(open(storage).equip(party(3))).allies[0].fuse, 5);
  const reached = open(storage).check(fuse(party(FUSE_GOALS.expert - 1)));
  assert.equal(reached.fuseUp, 2, "達成したその冒険から効く");
  assert.equal(fuse(open(storage).equip(party(3))).allies[0].fuse, 6);
});

test("合成の頂: ＋99 の仲間だけに称号の印が付き、能力は変わらない", () => {
  const card = (/** @type {number} */ value) => cardModel(party(value).allies[0]);
  assert.ok(!card(FUSE_GOALS.peak - 1).badges.includes("peak"));
  assert.ok(card(FUSE_GOALS.peak).badges.includes("peak"));
  const flow = open();
  const s = flow.check(party(FUSE_GOALS.peak));
  assert.deepEqual(s.allies, party(FUSE_GOALS.peak).allies);
});

test("極めし者: 主人公の名前に称号が付き、次の冒険でも付く。能力は変わらない", () => {
  const storage = memory();
  const plain = open(storage).equip(createGame(1));
  assert.equal(playerSheet(plain).heroTitle, null);
  open(storage).check(nearMax("hero").after);
  const next = open(storage).equip(createGame(1));
  assert.equal(playerSheet(next).heroTitle, "極めし者");
  assert.deepEqual(next.player, plain.player);
  assert.ok(isSavedGame(JSON.parse(JSON.stringify(next))));
});

test("育ての親: 達成後は持ち帰った仲間が Lv3 で始まり、未達成では Lv1", () => {
  const entry = { id: 1, species: "karatoge", ivs: IVS, shiny: false, name: "トゲ" };
  const storage = memory();
  const achieve = open(storage);
  /** 今の実績で、ストックの 1 体と出発した state */
  const depart = () => {
    const store = createExpeditionStore(memory());
    store.save({ ...emptyExpeditions(), stock: [entry], nextId: 2 });
    let state = createGame(3);
    const flow = createExpeditionFlow({ store, state: () => state, redraw: () => {}, enabled: true, stockLevel: achieve.stockLevel });
    flow.beforeNew((prepare) => { const next = prepare?.(state); if (next) state = next; return Boolean(next); });
    flow.pickDeparture(entry.id);
    flow.depart("tank");
    flow.depart();
    return { state, shown: flow.view().stockLevel };
  };
  const before = depart();
  assert.deepEqual([before.state.allies[0].level, before.state.allies[0].exp, before.shown], [1, 0, 1]);
  achieve.check(nearMax("ally").after);
  const after = depart();
  assert.deepEqual([after.state.allies[0].level, after.state.allies[0].exp, after.shown], [3, expForNext(2), 3]);
  assert.ok(isSavedGame(JSON.parse(JSON.stringify(after.state))));
});

test("Lv3 で始まるどの種族も、スキルは 1 つ以上で、自動で覚える枠を超える種族の技は選択に回る", () => {
  for (const { id: species, boss } of SPECIES) {
    if (boss) continue;
    for (let id = 1; id <= 20; id++) {
      const entry = { id, species, ivs: IVS, shiny: false, name: "" };
      const ally = stockAlly(entry, id, undefined, 3);
      assert.ok(ally.skills.length >= 1, species);
      if (!ally.picks) continue;
      assert.ok(ally.skills.length >= CLASS_RULES.freeSkills, species);
      const started = startWithStock(createGame(3), entry, "tank", 1, 3);
      assert.ok(started.allyPick || !started.allies[0].picks, species);
    }
  }
});

test("実績画面: 達成後だけ解放内容を出す", () => {
  for (const [id, text] of [["fuseExpert", "極意・二"], ["fusePeak", "金色"], ["heroMax", "称号"], ["allyMax", "から始まる"]]) {
    const row = (/** @type {string[]} */ done) => JSON.stringify(achievementRows(done).find((r) => r.id === id));
    assert.ok(row([id]).includes(text));
    assert.ok(!row([]).includes(text));
  }
});
