// 能力ポイントの割り振り（GD 172 章）。
import { test } from "node:test";
import assert from "node:assert/strict";
import { createGame, reduce } from "../src/core/reduce.js";
import { autoAllot, autoPlan, pointsLeft } from "../src/core/allot.js";
import { playerPower } from "../src/core/effective.js";
import { isSavedGame, resumeChoices } from "../src/core/save.js";
import { levelUpView } from "../src/ui/play-text.js";
import { ALLOT } from "../src/data/allot.js";
import { STAT_KEYS } from "../src/data/rules.js";

/** @param {number} level */
const at = (level) => { const s = createGame(3); s.player.level = level; return s; };

test("1 レベルごとに 1 ポイント。振ると能力が上がり、ターンも乱数も進まない", () => {
  assert.equal(pointsLeft(at(1).player), 0);
  for (const stat of STAT_KEYS) {
    const s = at(5);
    assert.equal(pointsLeft(s.player), 4);
    const next = reduce(s, { type: "allot", points: { [stat]: 1 } });
    assert.equal(pointsLeft(next.player), 3);
    assert.equal(playerPower(next)[stat], playerPower(s)[stat] + ALLOT.gain[stat]);
    assert.equal(next.player.hp - s.player.hp, stat === "hp" ? ALLOT.gain.hp : 0);
    assert.deepEqual([next.turn, next.rngState, s.player.allot], [s.turn, s.rngState, undefined]);
  }
});

test("残りがない・上限まで振った・知らない能力なら何もしない", () => {
  const none = at(1);
  assert.equal(reduce(none, { type: "allot", points: { atk: 1 } }), none);
  assert.equal(reduce(none, { type: "allot", points: {} }), none);
  let s = at(20);
  assert.equal(reduce(s, { type: "allot", points: { atk: ALLOT.cap + 1 } }), s);
  assert.equal(reduce(s, { type: "allot", points: { atk: 10, def: 10 } }), s, "残りより多い");
  s = reduce(s, { type: "allot", points: { atk: ALLOT.cap } });
  assert.equal(reduce(s, { type: "allot", points: { atk: 1 } }), s);
  assert.equal(reduce(s, { type: "allot", points: { atk: -1, def: 2 } }), s, "振ったものは戻せない");
  assert.equal(s.player.allot?.atk, ALLOT.cap);
  assert.equal(pointsLeft(s.player), 19 - ALLOT.cap);
  // @ts-expect-error 知らない能力
  assert.equal(reduce(s, { type: "allot", points: { toString: 1 } }), s);
});

test("おまかせは残りを攻撃・防御・HP に振り、上限を超えない。決まった伸びを減らした分とほぼ同じになる", () => {
  for (let level = 1; level <= 30; level++) {
    const allot = autoAllot({ level });
    assert.equal(pointsLeft({ level, allot }), 0, String(level));
    assert.ok(Object.values(allot).every((n) => n <= ALLOT.cap));
  }
  const s = reduce(at(20), { type: "allot", points: autoPlan(at(20).player) });
  const { hp, atk, def } = playerPower(s);
  const old = { hp: 30 + 95 + 7, atk: 7 + 26 + 7, def: 5 + 22 + 7 }; // 減らす前の Lv 20
  assert.ok(Math.abs(hp - old.hp) <= 5 && Math.abs(atk - old.atk) <= 3 && Math.abs(def - old.def) <= 3, JSON.stringify({ hp, atk, def, old }));
});

test("途中セーブ: 振った数が残る。前のセーブは Lv の分をまとめて受け取り、おかしな値は読まない", () => {
  const s = reduce(at(8), { type: "allot", points: { luk: 1 } });
  const loaded = JSON.parse(JSON.stringify(s));
  assert.ok(isSavedGame(loaded));
  assert.deepEqual(loaded.player.allot, { luk: 1 });
  const old = at(8);
  old.player.hp = 9999;
  assert.ok(isSavedGame(old));
  resumeChoices(old);
  assert.equal(pointsLeft(old.player), 7);
  assert.equal(old.player.hp, playerPower(old).hp);
  for (const allot of [{ atk: 8 }, { atk: -1 }, { atk: 1.5 }, { foo: 1 }, null, [1], { atk: 11 }]) assert.equal(isSavedGame({ ...s, player: { ...s.player, allot } }), false, JSON.stringify(allot));
});

test("レベルアップの画面に、もらったポイントが出る", () => {
  const stats = playerPower(at(1));
  const up = (/** @type {number} */ level) => ({ kind: /** @type {const} */ ("levelUp"), unit: /** @type {const} */ ("player"), level, before: stats, after: stats, learned: null });
  assert.match(levelUpView([up(2), up(3)])?.rows.join() ?? "", /能力ポイント \+2/);
});

test("レベルアップの選択を待っている間も振れて、選択はそのまま残る", () => {
  const s = at(5);
  s.levelChoice = { level: 5, options: [{ kind: "passive", id: "might" }], pending: [] };
  const next = reduce(s, { type: "allot", points: { atk: 2, def: 1 } });
  assert.deepEqual(next.player.allot, { atk: 2, def: 1 });
  assert.deepEqual(next.levelChoice, s.levelChoice);
});
