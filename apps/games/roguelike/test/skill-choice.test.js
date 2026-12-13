import { test } from "node:test";
import assert from "node:assert/strict";
import { skillChoices, skillArea, skillOpening, hasArea } from "../src/core/skill-choice.js";
import { directionToward } from "../src/core/command.js";
import { reduce } from "../src/core/reduce.js";
import { fromAscii } from "./helpers.js";

/** @param {string[]} ids @param {number[]} [cds] */
const slots = (ids, cds = []) => ids.map((id, i) => ({ id, cd: cds[i] ?? 0 }));
const room = (w, h) => [{ x: 1, y: 1, w, h }];

test("まっすぐの向き: 縦・横・斜めの線の上だけ", () => {
  assert.equal(directionToward({ x: 2, y: 2 }, { x: 5, y: 2 }), "e");
  assert.equal(directionToward({ x: 2, y: 2 }, { x: 0, y: 4 }), "sw");
  assert.equal(directionToward({ x: 2, y: 2 }, { x: 3, y: 4 }), null);
  assert.equal(directionToward({ x: 2, y: 2 }, { x: 2, y: 2 }), null);
});

test("隣の敵: 隣を打つ・周り・直線は使え、クールタイム中は理由と残りターン", () => {
  const s = fromAscii(["#######", "#@m...#", "#######"], { rooms: room(5, 1) });
  s.player.skills = slots(["rockbreak", "whirl", "needle", "glare", "sparks"], [0, 0, 0, 0, 3]);
  const c = skillChoices(s, s.monsters[0].id);
  assert.deepEqual(c.map((x) => x.ready), [true, true, true, true, false]);
  assert.equal(c[0].dir, "e");
  assert.equal(c[2].dir, "e");
  assert.equal(c[1].dir, undefined, "周りは向きが要らない");
  assert.equal(c[4].reason, "cooldown");
  assert.equal(c[4].cd, 3);
});

test("離れた敵: 届かないものは range。直線の届く距離の中なら使える", () => {
  const s = fromAscii(["########", "#@..m..#", "########"], { rooms: room(6, 1) });
  s.player.skills = slots(["rockbreak", "whirl", "needle", "sparks", "shadebolt"]);
  const c = skillChoices(s, s.monsters[0].id);
  assert.deepEqual(c.map((x) => x.reason), ["range", "range", null, "range", null], "敵は 3 マス先: 飛び針 3・影の矢 4 は届き、火の粉 2 は届かない");
  assert.equal(c[2].dir, "e");
});

test("線の上にいない敵には向きの要るスキルは届かない", () => {
  const s = fromAscii(["######", "#@...#", "#....#", "#.m..#", "######"], { rooms: room(4, 3) });
  s.player.skills = slots(["needle"]);
  assert.equal(skillChoices(s, s.monsters[0].id)[0].reason, "range");
});

test("敵を相手にしないもの: 回復・自分の能力アップは使え、呼ぶ仲間がいない呼び寄せは noTarget", () => {
  const s = fromAscii(["######", "#@m..#", "######"], { rooms: room(4, 1) });
  s.player.skills = slots(["soothe", "shell", "beckon", "kinship"]);
  assert.deepEqual(skillChoices(s, s.monsters[0].id).map((x) => x.reason), [null, null, "noTarget", null]);
});

test("選んだスキルの向きで reduce に渡すと、その敵に当たる", () => {
  const s = fromAscii(["#######", "#@.m..#", "#######"], { rooms: room(5, 1) });
  s.monsters[0].hp = 999;
  s.player.skills = slots(["needle"]);
  const c = skillChoices(s, s.monsters[0].id)[0];
  const next = reduce(s, { type: "skill", slot: c.slot, dir: c.dir });
  assert.ok(next.monsters[0].hp < 999);
  assert.ok(next.player.skills[0].cd > 0);
});

test("範囲のマス: 直線は壁と最初の敵で止まり、周りは 8 マス（壁は除く）、能力アップは自分も含む", () => {
  const s = fromAscii(["#######", "#.....#", "#.@.m.#", "#.....#", "#######"], { rooms: room(5, 3) });
  s.player.skills = slots(["shadebolt", "whirl", "rally", "needle", "soothe"]);
  assert.deepEqual(skillArea(s, 0, "e"), [{ x: 3, y: 2 }, { x: 4, y: 2 }], "敵のマスで止まる");
  assert.deepEqual(skillArea(s, 0, "w"), [{ x: 1, y: 2 }], "壁で止まる");
  assert.deepEqual(skillArea(s, 0), [], "向きがなければ空");
  assert.equal(skillArea(s, 1).length, 8);
  const rally = skillArea(s, 2);
  assert.ok(rally.some((c) => c.x === 2 && c.y === 2), "自分を含む");
  assert.equal(rally.length, 12, "2 マス以内の床（x 1〜4 × y 1〜3）");
  assert.deepEqual(skillArea(s, 4), [{ x: 2, y: 2 }]);
  assert.deepEqual([0, 1, 2, 3, 4].map((i) => hasArea(s.player.skills[i].id)), [true, true, true, true, false]);
  assert.equal(hasArea("shell"), false, "自分だけの能力アップは出さない");
});

test("ねらい目のスキル: 届く所に相性のよい敵がいて、今すぐ使えるときだけ（GD 154 章）", () => {
  const make = (/** @type {string} */ row, /** @type {object} */ ail, /** @type {object} */ more = {}) => {
    const s = fromAscii(["#######", row, "#######"], { rooms: room(5, 1) });
    s.player.skills = slots(["allout", "crimsoncut", "frostlance", "rockbreak"]);
    Object.assign(s.monsters[0], more);
    Object.assign(s.monsters[0].ail, ail);
    return s;
  };
  const all = (/** @type {ReturnType<typeof make>} */ s) => s.player.skills.map((_, i) => skillOpening(s, i));
  assert.deepEqual(all(make("#@m...#", {})), [null, null, null, null]);
  assert.deepEqual(all(make("#@m...#", { sleep: 2 })), ["pinned", null, null, null], "眠りだけでは、ほかの攻撃は光らない");
  assert.deepEqual(all(make("#@m...#", {}, { dormant: true })), ["pinned", null, null, null]);
  assert.deepEqual(all(make("#@m...#", { poison: 3 })), [null, "prey", null, null]);
  assert.deepEqual(all(make("#@m...#", { bind: 2 })), ["pinned", null, "prey", null]);
  assert.deepEqual(all(make("#@..m.#", { bind: 2 })), [null, null, "prey", null], "離れていれば、届く氷の大槍だけ");
  assert.deepEqual(all(make("#@...m#", { bind: 2 })), [null, null, null, null], "どれも届かない");
  assert.equal(all(make("#@m...#", { bind: 2 }, { shade: true }))[0], "pinned", "影でも光る（本体を見分けられないように）");
  assert.equal(all(make("#@m...#", { bind: 2 }, { disguised: true }))[0], null, "化けた姿はばらさない");
  const waiting = make("#@m...#", { bind: 2 });
  for (const k of waiting.player.skills) k.cd = 1;
  assert.deepEqual(all(waiting), [null, null, null, null], "クールタイム中");
});
