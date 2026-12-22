// 実績「ぬし使い」とぬしの巣窟（GD 192 章）: 累計の数え方と保存、解放、1〜4 階のぬし。
import assert from "node:assert/strict";
import { test } from "node:test";
import { recordsOf } from "../src/core/achievements.js";
import { emptyDex } from "../src/core/dex.js";
import { emptyExpeditions } from "../src/core/expeditions.js";
import { createGame, reduce } from "../src/core/reduce.js";
import { dungeonById } from "../src/data/dungeons.js";
import { FLOORS } from "../src/data/rules.js";
import { speciesById } from "../src/data/monsters.js";
import { createAchievements, createAchievementStore } from "../src/input/achievements.js";
import { createExpeditionFlow, createExpeditionStore } from "../src/input/expeditions.js";
import { fromAscii } from "./helpers.js";

/** @typedef {import("../src/core/reduce.js").GameState} GameState */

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

test("同じシードで、巣窟の 1〜4 階には必ずぬしがいて通常より多い。敵の数・Lv の幅・大ボスの種類と Lv は通常と同じ", () => {
  const mobs = (/** @type {GameState} */ s) => s.monsters.filter((m) => !m.home && !m.lair && !speciesById(m.species).boss);
  const total = { normal: 0, nushiDen: 0 };
  for (let seed = 1; seed <= 40; seed++) for (let startFloor = 1; startFloor < FLOORS.last; startFloor++) {
    const [usual, den] = /** @type {const} */ (["normal", "nushiDen"]).map((dungeon) => {
      const list = mobs(createGame(seed, { dungeon, startFloor }));
      const lords = list.filter((m) => m.nushi);
      total[dungeon] += lords.length;
      for (const m of lords) assert.ok(m.level <= startFloor + 1, "ぬしの Lv も雑魚と同じ幅");
      return { count: list.length, lords: lords.length };
    });
    assert.ok(den.lords >= 1, `シード ${seed} ${startFloor} 階`);
    assert.equal(den.count, usual.count);
  }
  assert.ok(total.nushiDen > total.normal + 40 * (FLOORS.last - 1), "必ず出る分のほかにも増える");
  const boss = (/** @type {"normal" | "nushiDen"} */ dungeon) => createGame(3, { dungeon, startFloor: FLOORS.last }).monsters.find((m) => speciesById(m.species).boss);
  const plain = (/** @type {"normal" | "nushiDen"} */ dungeon) => ({ ...boss(dungeon), hp: 0, power: 0 }); // 強さだけは、通常の 5 階の底上げの分ちがう（GD 222 章）
  assert.deepEqual(plain("nushiDen"), plain("normal"));
});

test("巣窟の設定は、名前とぬしの出方と、5 階の敵の底上げ（GD 222 章）のほかは通常と同じ", () => {
  const { id, name, note, nushiScale, nushiSure, lordScale, foePowerUp, ...rest } = dungeonById("nushiDen");
  const normal = dungeonById("normal");
  assert.deepEqual({ ...normal, id, name, note, nushiScale, nushiSure, lordScale, foePowerUp }, { ...rest, id, name, note, nushiScale, nushiSure, lordScale, foePowerUp });
  assert.ok(nushiScale > dungeonById("hard").nushiScale && nushiSure === 1);
});

test("巣窟の 2〜4 階は、ぬし専用モンスターも通常より住みつきやすい。通常で出る階には巣窟でも出る", () => {
  assert.equal(dungeonById("nushiDen").lordScale, 3);
  const total = { normal: 0, nushiDen: 0 };
  for (let seed = 1; seed <= 40; seed++) for (let startFloor = 2; startFloor < FLOORS.last; startFloor++) {
    const [usual, den] = /** @type {const} */ (["normal", "nushiDen"]).map((dungeon) => {
      const count = createGame(seed, { dungeon, startFloor }).monsters.filter((m) => m.lair).length;
      total[dungeon] += count;
      return count;
    });
    assert.ok(den >= usual && den <= 1, `シード ${seed} ${startFloor} 階`);
  }
  assert.ok(total.nushiDen > total.normal * 2, `通常 ${total.normal}・巣窟 ${total.nushiDen}`);
});
