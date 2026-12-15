// 探索で手に入るパッシブと、新しいパッシブの重ね方（GD 158 章）。
import { test } from "node:test";
import assert from "node:assert/strict";
import { createRng } from "@kit/rng";
import { reduce } from "../src/core/reduce.js";
import { ailGuardRate, ailHuntRate, leechHeal, nushiCallRate } from "../src/core/passive-effects.js";
import { nushiChance } from "../src/core/nushi.js";
import { rollOptions } from "../src/core/level-choice.js";
import { shrineCount, touchShrine } from "../src/core/shrines.js";
import { playerPower } from "../src/core/effective.js";
import { PASSIVES, PASSIVE_FINDS, passiveById, passivesPerFloor } from "../src/data/passives.js";
import { fromAscii } from "./helpers.js";

/** @typedef {import("../src/core/reduce.js").GameState} GameState */

const times = (/** @type {string} */ id, /** @type {number} */ n) => Array.from({ length: n }, () => id);
const ailing = { ail: { sleep: 0, poison: 3, bind: 0 } };
const calm = { ail: { sleep: 0, poison: 0, bind: 0 } };

test("新しいパッシブの上限: 回復攻撃 3、弱みを突く 5、乱れを見切る 5、ぬし寄せ 2", () => {
  assert.deepEqual(["leech", "ailHunt", "ailGuard", "nushiCall"].map((id) => passiveById(id).max), [3, 5, 5, 2]);
  const s = fromAscii(["#####", "#@..#", "#####"]);
  s.player.passives = [...times("ailHunt", 5), ...times("leech", 3)];
  const offered = new Set();
  for (let seed = 1; seed <= 200; seed++) for (const o of rollOptions(s, createRng(seed), PASSIVE_FINDS.level)) offered.add(o.id);
  assert.ok(!offered.has("ailHunt") && !offered.has("leech"), "上限まで重ねたものは出ない");
  assert.ok(offered.has("ailGuard") && offered.has("nushiCall"));
});

test("状態異常の敵へのダメージは足し算で +10% ずつ（5 つで 1.5 倍）、受けるダメージは −10% ずつ（5 つで 0.5 倍）", () => {
  const s = fromAscii(["#####", "#@..#", "#####"]);
  for (let n = 0; n <= 5; n++) {
    s.player.passives = [...times("ailHunt", n), ...times("ailGuard", n)];
    assert.ok(Math.abs(ailHuntRate(s, s.player, ailing) - (1 + 0.1 * n)) < 1e-9, `${n}`);
    assert.ok(Math.abs(ailGuardRate(s, ailing, s.player) - (1 - 0.1 * n)) < 1e-9, `${n}`);
  }
  assert.ok(Math.abs(ailHuntRate(s, s.player, ailing) - 1.5) < 1e-9);
  assert.ok(Math.abs(ailGuardRate(s, ailing, s.player) - 0.5) < 1e-9);
  assert.equal(ailHuntRate(s, s.player, calm), 1, "状態異常でなければ変わらない");
  assert.equal(ailGuardRate(s, calm, s.player), 1);
  assert.equal(ailHuntRate(s, {}, ailing), 1, "主人公だけ");
});

test("回復攻撃: 与えたダメージの 15% ずつ（3 つで 45%）を回復し、合計の上限はない（最大 HP まで）", () => {
  const s = fromAscii(["#####", "#@..#", "#####"]);
  const max = playerPower(s).hp;
  s.player.passives = times("leech", 3);
  s.player.hp = 1;
  leechHeal(s, s.player, 100, max);
  assert.equal(s.player.hp, Math.min(max, 1 + 45));
  s.player.hp = 1;
  leechHeal(s, {}, 100, max);
  assert.equal(s.player.hp, 1, "主人公が与えたときだけ");
  s.player.hp = max - 2;
  leechHeal(s, s.player, 100, max);
  assert.equal(s.player.hp, max);
});

test("ぬし寄せ: 1 つで 2 倍、2 つで 3 倍（それ以上にはならない）。主寄せの香炉とは掛け算", () => {
  const base = { floor: 1 };
  const at = (/** @type {number} */ n, lure = 1) => nushiChance({ ...base, nushiLure: lure, player: { passives: times("nushiCall", n) } });
  assert.equal(nushiCallRate({ player: { passives: times("nushiCall", 2) } }), 3);
  assert.equal(nushiCallRate({ player: { passives: times("nushiCall", 4) } }), 3, "最大 3 倍");
  assert.ok(Math.abs(at(1) / at(0) - 2) < 1e-9);
  assert.ok(Math.abs(at(2) / at(0) - 3) < 1e-9);
  assert.ok(Math.abs(at(2, 2) / at(0) - 6) < 1e-9, "香炉と掛け算");
});

test("1 階あたりの平均の数: 洞窟 2・深い 1.5・試練 2.5・回廊は 10 階まで 1、そのあと 0.5。置く数の平均もそのとおり", () => {
  assert.equal(PASSIVE_FINDS.current, "cave");
  assert.deepEqual([passivesPerFloor("cave", 3), passivesPerFloor("deep", 7), passivesPerFloor("trial", 2)], [2, 1.5, 2.5]);
  assert.deepEqual([passivesPerFloor("endless", 1), passivesPerFloor("endless", 10), passivesPerFloor("endless", 11), passivesPerFloor("endless", 40)], [1, 1, 0.5, 0.5]);
  const rng = createRng(7);
  for (const avg of [0.5, 1.5, 2, 2.5]) {
    const n = 4000;
    let sum = 0;
    for (let i = 0; i < n; i++) sum += shrineCount(rng, avg);
    assert.ok(Math.abs(sum / n - avg) < 0.05, `${avg}: ${sum / n}`);
  }
});

test("授けの石に乗ると、パッシブだけの 3 つの候補から選ぶ（ターンは選ぶ間進まない）。石は消える", () => {
  const s = fromAscii(["#####", "#@..#", "#####"]);
  s.shrines = [{ x: 2, y: 1 }];
  const on = reduce(s, { type: "move", dir: "e" });
  assert.deepEqual(on.shrines, []);
  const choice = on.levelChoice;
  assert.ok(choice);
  assert.equal(choice.options.length, PASSIVE_FINDS.choices);
  assert.ok(choice.options.every((o) => o.kind === "passive" && PASSIVES.some((p) => p.id === o.id)));
  assert.equal(reduce(on, { type: "wait" }), on);
  const got = reduce(on, { type: "choose", index: 2 });
  assert.deepEqual(got.player.passives, [choice.options[2].id]);
  const full = structuredClone(s);
  full.player.passives = PASSIVES.flatMap((p) => times(p.id, p.max));
  full.player.x = 2;
  touchShrine(full, createRng(1));
  assert.equal(full.levelChoice ?? null, null, "重ねられるものが無ければ出ない");
  assert.deepEqual(full.shrines, []);
});
