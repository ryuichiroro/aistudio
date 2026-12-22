// P27 ぬし（GD 32 章）: 出現率（深さ・香炉）、ボスはならない、能力の倍率、再現性、仲間入り、図鑑への記録。
import { test } from "node:test";
import assert from "node:assert/strict";
import { createRng } from "@kit/rng";
import { createGame, reduce } from "../src/core/reduce.js";
import { createMonster, monsterName, monsterStats } from "../src/core/monster.js";
import { makeNushi, nushiChance, rollNushi } from "../src/core/nushi.js";
import { allyFromOffer, rollRecruit } from "../src/core/allies.js";
import { emptyDex, updateDex } from "../src/core/dex.js";
import { copyState } from "../src/core/copy.js";
import { NUSHI, NUSHI_SKILLS, NUSHI_TITLES } from "../src/data/nushi.js";
import { SPECIES } from "../src/data/monsters.js";
import { skillById } from "../src/data/skills.js";
import { STAT_KEYS } from "../src/data/rules.js";
import { fromAscii, onOpenStairs, settle } from "./helpers.js";

/**
 * floor の階・倍率で n 体出したときにぬしになった数。
 * @param {number} floor
 * @param {number} lure
 * @param {number} n
 */
function countNushi(floor, lure, n) {
  const rng = createRng(floor * 1000 + lure);
  const proto = createMonster(createRng(1), { id: 1, species: "mokori", level: 1, x: 0, y: 0 });
  let count = 0;
  for (let i = 0; i < n; i++) if (rollNushi(rng, { floor, nushiLure: lure }, structuredClone(proto))) count += 1;
  return count;
}

test("出現率: 1 階はおおむね 1/370、深い階ほど少し上がり、香炉で上がる（1 を超えない）", () => {
  const n = 200000;
  const f1 = countNushi(1, 1, n);
  assert.ok(Math.abs(f1 / n - NUSHI.rate) < NUSHI.rate * 0.2, `1F ${f1}/${n}`);
  const f5 = countNushi(5, 1, n);
  assert.ok(Math.abs(f5 / n - nushiChance({ floor: 5 })) < nushiChance({ floor: 5 }) * 0.2, `5F ${f5}/${n}`);
  assert.ok(nushiChance({ floor: 5 }) > nushiChance({ floor: 1 }));
  const lured = countNushi(1, 8, n);
  assert.ok(Math.abs(lured / n - NUSHI.rate * 8) < NUSHI.rate * 8 * 0.15, `香炉 ${lured}/${n}`);
  assert.equal(nushiChance({ floor: 1, nushiScale: 1e9 }), 1);
});

test("中ボス・大ボスはぬしにならない（確率が 1 でも）", () => {
  const always = { floor: 1, nushiScale: 1e9 };
  for (const s of SPECIES.filter((x) => x.boss || x.unique)) {
    const m = createMonster(createRng(1), { id: 1, species: s.id, level: 5, x: 0, y: 0 });
    assert.equal(rollNushi(createRng(2), always, m), false, s.id);
  }
  const guard = createMonster(createRng(1), { id: 1, species: "mokori", level: 1, x: 0, y: 0 });
  guard.home = { x: 0, y: 0 };
  assert.equal(rollNushi(createRng(2), always, guard), false, "雑魚の強化版の中ボスもならない");
  for (let seed = 1; seed <= 20; seed++) {
    const g = createGame(seed, { nushiScale: 1e9 });
    assert.ok(g.monsters.filter((m) => m.home).every((m) => !m.nushi), `seed ${seed}`);
    assert.ok(g.monsters.some((m) => m.nushi), "確率 1 なら雑魚はぬしになる");
  }
});

test("能力の倍率・二つ名・専用の特技: 能力値は statScale 倍、名前の前に二つ名、特技を持ち、HP は最大", () => {
  for (const s of SPECIES.filter((x) => !x.boss && !x.unique)) {
    const m = createMonster(createRng(3), { id: 1, species: s.id, level: 4, x: 0, y: 0, scale: 1.2 });
    const before = monsterStats(m);
    makeNushi(m, 0);
    const after = monsterStats(m);
    for (const k of STAT_KEYS) assert.ok(Math.abs(after[k] - before[k] * NUSHI.statScale) <= NUSHI.statScale + 1, `${s.id} ${k}`);
    assert.equal(m.hp, after.hp);
    assert.ok(m.skills.some((k) => k.id === NUSHI_SKILLS[s.id]), s.id);
    assert.ok(skillById(NUSHI_SKILLS[s.id]), s.id);
    assert.ok(monsterName(m).startsWith(NUSHI_TITLES[0]), monsterName(m));
  }
  assert.ok(NUSHI_TITLES.length >= 20);
});

test("同じシードで同じぬし。現れたらログと出来事で知らせる", () => {
  let found = 0;
  for (let seed = 1; seed <= 30; seed++) {
    const a = createGame(seed, { nushiScale: NUSHI.debugScale });
    assert.deepEqual(a.monsters, createGame(seed, { nushiScale: NUSHI.debugScale }).monsters);
    const n = a.monsters.filter((m) => m.nushi).length;
    found += n;
    if (n > 0) {
      assert.ok(a.log.includes("ただならぬ気配がする……"));
      assert.ok(a.events.some((e) => e.kind === "nushi"));
    }
  }
  assert.ok(found > 0, "?debug=nushi の倍率なら 30 回のうちに現れる");
});

test("倒すと高い確率で仲間になりたがり、仲間になっても二つ名と特技が残る", () => {
  const s = fromAscii(["#####", "#@m.#", "#####"]);
  makeNushi(s.monsters[0], 3);
  let offers = 0;
  for (let seed = 1; seed <= 200; seed++) {
    const d = copyState({ ...s, rngState: seed });
    rollRecruit(d, createRng(seed), d.monsters[0]);
    if (d.offer) offers += 1;
  }
  assert.ok(offers / 200 > NUSHI.recruitRate - 0.1, `${offers}/200`);
  const d = copyState(s);
  for (let seed = 1; !d.offer; seed++) rollRecruit(d, createRng(seed), d.monsters[0]);
  const ally = allyFromOffer(d, /** @type {import("../src/core/allies.js").Offer} */ (d.offer));
  assert.deepEqual([ally.nushi, ally.title], [true, 3]);
  assert.ok(ally.skills.some((k) => k.id === NUSHI_SKILLS.mokori));
});

test("主寄せの香炉: 使うとこの階の倍率が上がり、次の階で元に戻る。図鑑はぬしを別に記録する", () => {
  let s = settle(createGame(4));
  s = { ...s, inventory: ["nushilure"] };
  s = reduce(s, { type: "use", index: 0 });
  assert.equal(s.nushiLure, 8);
  assert.ok(nushiChance(s) > nushiChance({ floor: s.floor }));
  const down = reduce(onOpenStairs(s), { type: "descend" });
  assert.equal(down.floor, s.floor + 1);
  assert.equal(down.nushiLure, 1);
  const room = fromAscii(["#######", "#@.m..#", "#######"], { rooms: [{ x: 1, y: 1, w: 5, h: 1 }] });
  makeNushi(room.monsters[0], 1);
  const dex = updateDex(emptyDex(), room, room);
  assert.deepEqual(dex.species.mokori.seen, { normal: 0, shiny: 0, nushi: 1 });
});
