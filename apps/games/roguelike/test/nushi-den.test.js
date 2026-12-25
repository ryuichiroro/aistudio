// 実績「ぬし使い」とぬしの巣窟（GD 192・277 章）: 累計の数え方と保存、解放、1〜4 階のぬし。
import assert from "node:assert/strict";
import { test } from "node:test";
import { recordsOf } from "../src/core/achievements.js";
import { emptyDex } from "../src/core/dex.js";
import { emptyExpeditions } from "../src/core/expeditions.js";
import { createGame, reduce } from "../src/core/reduce.js";
import { floorScale } from "../src/core/monster.js";
import { NUSHI } from "../src/data/nushi.js";
import { nushiChance, nushiRule, nushiStat } from "../src/core/nushi.js";
import { dungeonById } from "../src/data/dungeons.js";
import { FLOORS } from "../src/data/rules.js";
import { speciesById } from "../src/data/monsters.js";
import { createAchievements, createAchievementStore } from "../src/input/achievements.js";
import { createExpeditionFlow, createExpeditionStore } from "../src/input/expeditions.js";
import { fromAscii } from "./helpers.js";

/** @typedef {import("../src/core/reduce.js").GameState} GameState */

/** 通常ダンジョンの強さの値 */
const NORMAL_STRENGTH = { initial: 11, interval: 40, max: 16, floorsAhead: 0, levelBonus: [0], foePowerUp: [1, 1, 1.03, 1.03, 1.1], expRate: 1, bossLevelBonus: 0, bossPower: 1, bossHpRate: 1, weights: { weak: 1, normal: 1, strong: 1 } };

const LOG = "実績『ぬし使い』を達成！ ぬしの巣窟が解放された";
const none = { cleared: false, topAlly: false, topTeam: false, nushi: 0, fuse: 0, heroMax: false, allyMax: false };
const ivs = { hp: 5, atk: 5, def: 5, spd: 5, luk: 5 };

function memory() {
  const data = new Map();
  return { getItem: (/** @type {string} */ key) => data.get(key) ?? null, setItem: (/** @type {string} */ key, /** @type {string} */ value) => data.set(key, value) };
}
const open = (storage = memory(), records = none, enabled = true) => createAchievements({ store: createAchievementStore(storage), records, enabled });
const ids = (/** @type {ReturnType<typeof open>} */ flow) => flow.dungeons().map((d) => d.id);

/** 申し出に答えた次の state @param {boolean} nushi @param {boolean} [accept] @returns {GameState} */
function answered(nushi, accept = true) {
  const state = fromAscii(["#######", "#@....#", "#######"]);
  state.offer = { species: "karatoge", level: 1, ivs, shiny: false, x: 3, y: 1, skills: [], ...(nushi ? { nushi: true, title: 0 } : {}) };
  return reduce(state, { type: "recruit", accept });
}

test("ぬしを 2 体では未達成、冒険をまたいだ 3 体目で達成する。断ったぬしとふつうの仲間は数えない", () => {
  const storage = memory();
  const first = open(storage);
  first.check(answered(false));
  first.check(answered(true, false));
  const one = answered(true);
  first.check(one);
  first.check({ ...one, status: "dead", events: [] }); // ゲームオーバーでも減らない
  const second = open(storage);
  assert.equal(second.check(answered(true)).log.includes(LOG), false);
  assert.ok(!ids(second).includes("nushiDen"));
  const third = open(storage);
  const after = third.check(answered(true));
  assert.equal(after.log.at(-1), LOG);
  third.check({ ...after, status: "dead", allies: [], events: [] });
  assert.ok(ids(open(storage)).includes("nushiDen"), "倒れても残る");
  assert.equal(open(storage).check(answered(true)).log.includes(LOG), false, "二度は知らせない");
});

test("ストックのぬしが累計より多ければ、その数から始めて保存する。少なければ累計のまま", () => {
  const stock = (/** @type {number} */ n) => recordsOf({ ...emptyExpeditions(), stock: Array.from({ length: n + 1 }, (_, i) => ({ id: i + 1, species: "karatoge", ivs, shiny: false, name: "カラトゲ", ...(i < n ? { nushi: true, title: 0 } : {}) })) }, [], emptyDex());
  const storage = memory();
  open(storage, stock(2));
  open(storage, stock(0)).check(answered(true));
  assert.ok(ids(open(storage)).includes("nushiDen"));
  assert.ok(ids(open(memory(), stock(3))).includes("nushiDen"));
  assert.ok(!ids(open(memory(), stock(2))).includes("nushiDen"));
});

test("累計のない前の保存や壊れた累計でも、達成済みの実績は消えない。開発用の冒険では数えない", () => {
  for (const nushi of [undefined, "x", null, 1.5]) {
    const storage = memory();
    createAchievementStore(storage).save(/** @type {any} */ ({ done: ["firstClear"], nushi }));
    assert.deepEqual(ids(open(storage)), ["normal", "hard"]);
  }
  const storage = memory();
  for (let i = 0; i < 3; i++) open(storage, none, false).check(answered(true));
  assert.deepEqual(createAchievementStore(storage).load(), { done: [] });
});

test("未解放ではぬしの巣窟を選べず、解放後は選べる", () => {
  const storage = memory();
  const achievements = open(storage, { ...none, cleared: true });
  /** @type {GameState[]} */
  const started = [];
  const flow = createExpeditionFlow({ store: createExpeditionStore(storage), state: () => createGame(1), redraw() {}, enabled: true, dungeons: achievements.dungeons });
  const start = () => flow.beforeNew((prepare) => { const next = prepare?.(createGame(4)) ?? null; if (next) started.push(next); return next !== null; });
  start();
  flow.pickDungeon("nushiDen");
  assert.equal(started.length, 0);
  for (let i = 0; i < 3; i++) achievements.check(answered(true));
  start();
  flow.pickDungeon("nushiDen");
  assert.equal(started[0]?.dungeon, "nushiDen");
});

/** 雑魚（中ボス・ぬし専用モンスター・大ボスのほか） @param {GameState} s */
const mobs = (s) => s.monsters.filter((m) => !m.home && !m.lair && !speciesById(m.species).boss);

test("巣窟の 2〜4 階には必ずぬしがいて、強敵より多い（1 階は通常と同じ出やすさ。GD 279 章）。雑魚の数と Lv の幅・大ボスの種類と強さは強敵と同じ（GD 277 章）", () => {
  const total = { hard: 0, nushiDen: 0 };
  for (let seed = 1; seed <= 40; seed++) for (let startFloor = 1; startFloor < FLOORS.last; startFloor++) {
    const [hard, den] = /** @type {const} */ (["hard", "nushiDen"]).map((dungeon) => {
      const list = mobs(createGame(seed, { dungeon, startFloor }));
      const lords = list.filter((m) => m.nushi).length;
      total[dungeon] += lords;
      return { list, lords };
    });
    assert.ok(startFloor === 1 || den.lords >= 1, `シード ${seed} ${startFloor} 階`);
    assert.equal(den.list.length, hard.list.length);
    const [low, high] = dungeonById("nushiDen").levelBonus;
    for (const m of den.list) assert.ok(m.level >= startFloor - 1 + low && m.level <= startFloor + 1 + high, `Lv ${m.level}（${startFloor} 階）`);
  }
  assert.ok(total.nushiDen > total.hard + 30, "必ず出る分のほかにも増える");
  const boss = (/** @type {"hard" | "nushiDen"} */ dungeon) => createGame(3, { dungeon, startFloor: FLOORS.last }).monsters.find((m) => speciesById(m.species).boss);
  assert.deepEqual(boss("nushiDen"), boss("hard"));
});

test("巣窟の 1 階のぬしの出やすさは通常と同じ。2 階からは 10 倍で、2〜4 階は必ず 1 体出る（GD 279 章）", () => {
  assert.equal(nushiChance({ floor: 1, dungeon: "nushiDen" }), nushiChance({ floor: 1 }));
  assert.deepEqual(nushiRule({ floor: 1, dungeon: "nushiDen" }), nushiRule({ floor: 1 }));
  for (const floor of [2, 3, 4, 5]) {
    assert.deepEqual(nushiRule({ floor, dungeon: "nushiDen" }), { scale: 10, sure: 1 });
    assert.deepEqual([nushiRule({ floor }), nushiRule({ floor, dungeon: "hard" })], [{ scale: 1, sure: 0 }, { scale: 3, sure: 0 }]);
  }
  let first = 0;
  for (let seed = 1; seed <= 60; seed++) first += mobs(createGame(seed, { dungeon: "nushiDen" })).filter((m) => m.nushi).length;
  assert.ok(first <= 10, `1 階のぬし ${first} 体（60 回）`);
});

test("ふつうのぬしの能力の倍率は、巣窟だけがちがう（GD 279 章）", () => {
  const den = dungeonById("nushiDen").nushiStat ?? 0;
  assert.ok(den > 1 && den < NUSHI.statScale && NUSHI.statScale === 1.7);
  for (const id of /** @type {const} */ (["normal", "hard", "nushiDen"])) {
    const rate = id === "nushiDen" ? den : NUSHI.statScale;
    assert.equal(nushiStat(id), rate);
    let met = 0;
    for (let seed = 1; seed <= 20; seed++) for (const m of mobs(createGame(seed, { dungeon: id, startFloor: 3, nushiScale: 20 }))) {
      if (!m.nushi) continue;
      met++;
      assert.ok(Math.abs(m.scale - floorScale(3) * rate) < 1e-9, `${id} ${m.species}`);
    }
    assert.ok(met > 0, id);
  }
});

test("巣窟の強さの値は、強敵と同じ（GD 277 章）。通常と強敵の値は変わっていない", () => {
  const strength = (/** @type {import("../src/data/dungeons.js").DungeonId} */ id) => {
    const { initial, interval, max, floorsAhead, levelBonus, foePowerUp, expRate, bossLevelBonus, bossPower, bossHpRate, weights } = dungeonById(id);
    return { initial, interval, max, floorsAhead, levelBonus, foePowerUp, expRate, bossLevelBonus, bossPower, bossHpRate, weights };
  };
  const hard = { initial: 14, interval: 32, max: 20, floorsAhead: 1, levelBonus: [0, 1], foePowerUp: [1, 1, 1.03, 1.03, 1.1], expRate: 0.75, bossLevelBonus: 4, bossPower: 1.3, bossHpRate: 1.5, weights: { weak: 0.2, normal: 1, strong: 1.3 } };
  assert.deepEqual(strength("hard"), hard);
  assert.deepEqual(strength("nushiDen"), hard);
  assert.deepEqual(strength("normal"), NORMAL_STRENGTH);
  const lords = (/** @type {import("../src/data/dungeons.js").DungeonId} */ id) => { const { nushiScale, nushiSure, lordScale, shinyScale, eliteMidboss } = dungeonById(id); return [nushiScale, nushiSure, lordScale, shinyScale, eliteMidboss ?? false]; };
  assert.deepEqual([lords("normal"), lords("hard"), lords("nushiDen")], [[1, 0, 1, 1, false], [3, 0, 1, 3, false], [10, 1, 3, 1, true]]);
});

test("巣窟の 2〜4 階は、ぬし専用モンスターも強敵より住みつきやすい", () => {
  const total = { hard: 0, nushiDen: 0 };
  for (let seed = 1; seed <= 40; seed++) for (let startFloor = 2; startFloor < FLOORS.last; startFloor++) for (const dungeon of /** @type {const} */ (["hard", "nushiDen"])) {
    const count = createGame(seed, { dungeon, startFloor }).monsters.filter((m) => m.lair).length;
    assert.ok(count <= 1, `シード ${seed} ${startFloor} 階`);
    total[dungeon] += count;
  }
  assert.ok(total.nushiDen > total.hard * 2, `強敵 ${total.hard}・巣窟 ${total.nushiDen}`);
});
