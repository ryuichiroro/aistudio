// 自動プレイの計測での炎上（GD 262 章）: 治す判断と、記録の集計。どちらも state を変えない。
import { test } from "node:test";
import assert from "node:assert/strict";
import { battleItem } from "../scripts/bot-items.js";
import { burnCount, recordBurn } from "../scripts/balance-burn.js";
import { ITEMS } from "../src/data/items.js";
import { compareRuns } from "../scripts/balance-compare.js";
import { measureRun } from "../scripts/measure.js";
import { reduce } from "../src/core/reduce.js";
import { fromAscii } from "./helpers.js";

const scene = () => {
  const s = fromAscii(["#######", "#@mm..#", "#######"], { rooms: [{ x: 1, y: 1, w: 5, h: 1 }] });
  s.seen = s.seen.map(() => 1);
  return s;
};

test("自動プレイは、炎上が段階 2 以上で残り 3 ターン以上のときに治す", () => {
  const cure = ITEMS.find((i) => i.effect === "cure");
  assert.ok(cure);
  for (const [stage, turns, want] of [[1, 10, false], [2, 2, false], [2, 3, true], [3, 10, true]]) {
    const s = scene();
    s.inventory = [cure.id];
    s.player.ail = { sleep: 0, poison: 0, bind: 0, burn: Number(turns), burnStage: Number(stage) };
    assert.equal(battleItem(s, 1.1) !== null, want, `+${stage} 残り ${turns}`);
  }
});

test("計測は、炎上の敵の段階・与えたダメージ・受けたダメージ・倒れた原因を数え、state を変えない", () => {
  const before = scene();
  before.monsters[0].ail = { sleep: 0, poison: 0, bind: 0, burn: 5, burnStage: 2 };
  before.player.skills = [{ id: "firering", cd: 0 }];
  const at = { x: 1, y: 1 };
  const after = { ...structuredClone(before), turn: before.turn + 1, status: /** @type {const} */ ("dead"), events: /** @type {import("../src/core/log.js").GameEvent[]} */ ([
    { kind: "skill", at, unit: "player", skill: "firering" },
    { kind: "venom", at, unit: 1, amount: 4 }, { kind: "venom", at, unit: 1, amount: 6, burn: 2 }, { kind: "venom", at, unit: "player", amount: 3, burn: 1 },
  ]) };
  const kept = structuredClone([before, after]);
  const c = burnCount();
  recordBurn(c, before, after);
  assert.deepEqual(c, { ...burnCount(), foeTurns: 2, stages: [0, 1, 0], burn: 6, poison: 4, heroBurn: 3, held: ["firering"], used: { firering: 1 }, by: "burn" });
  assert.deepEqual([before, after], kept);
});

test("計測は、主人公が技ごとに与えたダメージと、爆炎を使ったときの相手の段階を数え、state を変えない", () => {
  const c = burnCount();
  let dealt = 0;
  for (const stage of [0, 1, 2, 3, 3]) {
    const before = scene();
    before.player.skills = [{ id: "detonate", cd: 0 }];
    before.monsters[0].hp = 999;
    if (stage > 0) before.monsters[0].ail = { sleep: 0, poison: 0, bind: 0, burn: 5, burnStage: stage };
    const after = reduce(before, { type: "skill", slot: 0, dir: "e" });
    for (const e of after.events) if (e.kind === "attack" && e.attacker === "player") dealt += e.damage;
    const kept = structuredClone([before, after]);
    recordBurn(c, before, after);
    assert.deepEqual([before, after], kept);
  }
  assert.ok(dealt > 0);
  assert.deepEqual([c.used, c.dealt, c.blast], [{ detonate: 5 }, { detonate: dealt }, [1, 1, 1, 2]]);
});

test("技のダメージは、主人公が当てた技だけを技ごとに足す。反撃の構えに返された爆炎も段階を数える", () => {
  const before = scene();
  before.monsters[1].ail = { sleep: 0, poison: 0, bind: 0, burn: 5, burnStage: 2 };
  const at = { x: 1, y: 1 };
  const hit = { kind: /** @type {const} */ ("attack"), from: at, to: at, attacker: /** @type {const} */ ("player"), target: 1, hit: true, damage: 5 };
  const after = { ...before, turn: before.turn + 1, events: /** @type {import("../src/core/log.js").GameEvent[]} */ ([
    { ...hit, skill: "whirl" }, { ...hit, target: 2, damage: 7, skill: "whirl" }, { ...hit, skill: "venomstab" }, { ...hit, hit: false, damage: 0, skill: "shove" }, hit, { ...hit, attacker: 100, skill: "whirl" },
    { kind: "skill", at, unit: "player", skill: "detonate" }, { ...hit, attacker: 2, target: "player" },
  ]) };
  const c = burnCount();
  recordBurn(c, before, after);
  assert.deepEqual([c.dealt, c.blast], [{ whirl: 12, venomstab: 5 }, [0, 0, 1, 0]]);
});

test("技ごとのダメージがない前の記録とも比べられる", () => {
  const now = [338, 346].map((seed) => measureRun(seed, "careful", true, "normal", { hero: "A" }));
  const old = structuredClone(now);
  for (const r of old) for (const key of ["dealt", "blast"]) delete (/** @type {any} */ (r.burn))[key];
  assert.equal(compareRuns(old, now).pairs, 2);
});
