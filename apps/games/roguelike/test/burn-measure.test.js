// 自動プレイの計測での炎上（GD 262 章）: 治す判断と、記録の集計。どちらも state を変えない。
import { test } from "node:test";
import assert from "node:assert/strict";
import { battleItem } from "../scripts/bot-items.js";
import { burnCount, recordBurn } from "../scripts/balance-burn.js";
import { ITEMS } from "../src/data/items.js";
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
