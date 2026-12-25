// ぬしがいる階の、画面の縁の演出（GD 272 章）: 段階・1 回だけの「気づいたとき」・色・動きを減らす。
import { test } from "node:test";
import assert from "node:assert/strict";
import { nushiInRoom } from "../src/core/nushi-notice.js";
import { OMEN_ENTER, OMEN_STAGE as S, OMEN_VEIL as V } from "../src/data/nushi-omen.js";
import { NO_OMEN, omenLook, omenOf, stepOmen } from "../src/ui/nushi-omen.js";
import { fromAscii } from "./helpers.js";

/** @typedef {import("../src/core/reduce.js").GameState} GameState */
const MAP = ["###########", "#@..#..m.m#", "#...#.....#", "###########"];
const ROOMS = [{ x: 1, y: 1, w: 3, h: 2 }, { x: 5, y: 1, w: 5, h: 2 }];
/** 右の部屋の 1 体目をぬしにした階 @param {Record<string, any>} [more] @param {Record<string, any>} [other] 2 体目に足すもの @returns {GameState} */
function withNushi(more = {}, other = {}) {
  const s = fromAscii(MAP, { rooms: ROOMS });
  s.monsters = s.monsters.map((m, i) => ({ ...m, ...(i === 0 ? { nushi: true, title: 0, ...more } : other) }));
  return s;
}
/** @param {GameState} s @returns {GameState} */
const inRoom = (s) => ({ ...s, turn: s.turn + 1, player: { ...s.player, x: 6, y: 2 } });
/** 続けて見たときの、段階と「気づいたとき」 @param {GameState[]} states @param {boolean} [resumed] */
function watch(states, resumed = false) {
  let memory = NO_OMEN;
  return states.map((s) => {
    const step = stepOmen(memory, s, { started: true, resumed });
    memory = step.memory;
    return [step.omen.stage, step.enter];
  });
}
const NORMAL = { quality: "normal", reduced: false, danger: false };

test("ぬしなし・同じ階・同じ部屋・部屋を出る・いなくなったあとで、段階が切り替わる", () => {
  const s = withNushi(), none = { ...s, monsters: s.monsters.slice(1) };
  assert.deepEqual(watch([none]), [[S.none, false]]);
  assert.deepEqual(watch([s, inRoom(s), s, inRoom(s), inRoom(none)]), [[S.floor, true], [S.room, false], [S.floor, false], [S.room, false], [S.none, false]]);
  assert.equal(nushiInRoom(inRoom(s)).length, 1, "同じ部屋の決め方は、対決の曲と同じ");
  const two = withNushi({}, { nushi: true, title: 1 });
  assert.equal(omenOf({ ...two, monsters: two.monsters.slice(1) }).stage, S.floor, "別のぬしが残っていれば続く");
  assert.equal(omenOf({ ...s, status: "dead" }).stage, S.none);
});

test("姿を隠している間は、同じ部屋でも何も出ない。現したときに 1 回だけ気づく", () => {
  for (const hidden of [{ disguised: true }, { under: 2 }, { shade: true }]) {
    const s = withNushi(hidden), open = withNushi();
    assert.deepEqual(watch([s, inRoom(s), inRoom(open), inRoom(open), open]), [[S.none, false], [S.none, false], [S.room, true], [S.room, false], [S.floor, false]], JSON.stringify(hidden));
    assert.deepEqual(watch([s, open, open], true), [[S.none, false], [S.floor, true], [S.floor, false]], "続きからでも、現すのを見たときは気づく");
  }
});

test("「気づいたとき」は同じ階で 2 回出ず、次の階ではまた出る。続きから始めたときと、タイトルでは出ない", () => {
  const s = withNushi(), none = { ...s, monsters: [] };
  assert.deepEqual(watch([s, none, s, { ...s, turn: 0 }]).map(([, enter]) => enter), [true, false, false, false], "いなくなってまた出ても、やり直しで戻っても");
  assert.deepEqual(watch([s, { ...s, floor: 2 }]).map(([, enter]) => enter), [true, true]);
  assert.deepEqual(watch([s, inRoom(s), { ...s, floor: 2 }], true), [[S.floor, false], [S.room, false], [S.floor, true]]);
  const title = stepOmen(NO_OMEN, s, { started: false, resumed: false });
  assert.deepEqual([title.omen.stage, title.enter], [S.none, false]);
  const first = stepOmen(title.memory, s, { started: true, resumed: false });
  assert.equal(first.enter, true);
  const left = stepOmen(first.memory, s, { started: false, resumed: false });
  assert.equal(stepOmen(left.memory, s, { started: true, resumed: true }).enter, false, "タイトルへ戻って続きから");
});

test("ぬし専用モンスターは紫。ふつうのぬしと両方いても、紫を優先する", () => {
  const lair = { lair: ROOMS[1] };
  assert.equal(omenOf(withNushi()).lord, false);
  assert.equal(omenOf(withNushi(lair)).lord, true);
  assert.equal(omenOf(withNushi({}, { nushi: true, ...lair })).lord, true);
  assert.equal(omenOf(withNushi({}, { nushi: true, ...lair, disguised: true })).lord, false, "隠れているぬし専用モンスターは、色でも分からない");
});

test("「動きを減らす」と軽量は、動きがなく色だけ。同じ部屋の濃さの差は残る。OFF は出さない", () => {
  for (const how of [{ ...NORMAL, reduced: true }, { ...NORMAL, quality: "light" }]) {
    const [floor, room] = [S.floor, S.room].map((stage) => omenLook(stage, how));
    for (const look of [floor, room]) assert.deepEqual([look.moving, look.enters], [false, false]);
    assert.ok(floor.opacity > 0 && room.opacity > floor.opacity);
    assert.deepEqual([floor.opacity, room.opacity], [V.opacity[S.floor], V.opacity[S.room]]);
  }
  assert.deepEqual(omenLook(S.room, { ...NORMAL, quality: "off" }), { opacity: 0, moving: false, rate: V.roomRate, enters: false });
});

test("同じ部屋では脈が速く濃い。危険の知らせが出ている間は薄くして止める。明滅は 1 秒に 3 回より少ない", () => {
  const [none, floor, room] = [S.none, S.floor, S.room].map((stage) => omenLook(stage, NORMAL));
  assert.deepEqual([none.opacity, none.moving], [0, false]);
  assert.ok(floor.moving && room.moving && room.opacity > floor.opacity && room.rate > floor.rate);
  const danger = omenLook(S.room, { ...NORMAL, danger: true });
  assert.ok(danger.opacity < room.opacity && !danger.moving);
  assert.ok(V.pulseMs / V.roomRate > 1000 / 3 && OMEN_ENTER.ms > 1000 / 3);
});
