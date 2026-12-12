import { test } from "node:test";
import assert from "node:assert/strict";
import { reduce } from "../src/core/reduce.js";
import { attackDir, examine, visibleMonsterAt } from "../src/core/command.js";
import { SHINY_MARK } from "../src/data/messages.js";
import { fromAscii } from "./helpers.js";

const ROOM = { rooms: [{ x: 1, y: 1, w: 5, h: 3 }] };

test("クリックの攻撃は移動キーでぶつかる攻撃と同じ結果になる", () => {
  const s = fromAscii(["#######", "#.....#", "#.@m..#", "#.....#", "#######"], ROOM);
  const id = s.monsters[0].id;
  for (let rngState = 1; rngState < 30; rngState++) {
    const t = { ...s, rngState };
    assert.deepEqual(reduce(t, { type: "attack", id }), reduce(t, { type: "move", dir: "e" }));
  }
});

test("斜めの隣も同じ。隣でなければ・角越しなら・見えなければ state は変わらない", () => {
  const diag = fromAscii(["#######", "#...m.#", "#..@..#", "#.....#", "#######"], ROOM);
  assert.deepEqual(reduce(diag, { type: "attack", id: 1 }), reduce(diag, { type: "move", dir: "ne" }));

  const far = fromAscii(["#######", "#.....#", "#.@.m.#", "#.....#", "#######"], ROOM);
  assert.equal(attackDir(far, 1), null);
  assert.equal(reduce(far, { type: "attack", id: 1 }), far);

  const corner = fromAscii(["######", "#.@#.#", "#..m.#", "######"], { rooms: [{ x: 1, y: 1, w: 4, h: 2 }] });
  assert.equal(reduce(corner, { type: "attack", id: 1 }), corner);

  const hidden = fromAscii(["#########", "#.@#m...#", "#########"], { rooms: [{ x: 1, y: 1, w: 2, h: 1 }, { x: 4, y: 1, w: 4, h: 1 }] });
  assert.equal(visibleMonsterAt(hidden, { x: 4, y: 1 }), null, "見えていないマスでは何も出ない");
  assert.equal(reduce(hidden, { type: "attack", id: 1 }), hidden);
  assert.equal(reduce(far, { type: "attack", id: 99 }), far, "いない id");
});

test("見えているモンスターだけ選べる。空いたマスは null", () => {
  const s = fromAscii(["#######", "#.....#", "#.@.m.#", "#.....#", "#######"], ROOM);
  assert.equal(visibleMonsterAt(s, { x: 4, y: 2 })?.id, 1);
  assert.equal(visibleMonsterAt(s, { x: 3, y: 2 }), null);
  assert.equal(visibleMonsterAt(s, { x: -1, y: 0 }), null);
});

test("調べる: 種族・Lv・個体値の合計からのランク・色違いの印・スキル", () => {
  const s = fromAscii(["#####", "#@m.#", "#####"], { level: 4, ivs: 13 });
  const m = s.monsters[0];
  assert.deepEqual(examine(m), { name: "モコリ", level: 4, rank: "S", shiny: false, skills: [] }); // 65
  const skilled = examine({ ...m, skills: [{ id: "whirl", cd: 2 }] });
  assert.deepEqual(skilled.skills.map((k) => [k.name, k.cd]), [["つむじ払い", 2]], "スキルと残りのクールタイム");
  assert.equal(examine({ ...m, ivs: { hp: 15, atk: 15, def: 15, spd: 5, luk: 0 } }).rank, "B"); // 50
  assert.equal(examine({ ...m, ivs: { hp: 15, atk: 15, def: 15, spd: 6, luk: 0 } }).rank, "A"); // 51
  assert.equal(examine({ ...m, ivs: { hp: 0, atk: 0, def: 0, spd: 8, luk: 15 } }).rank, "D"); // 23
  const shiny = examine({ ...m, shiny: true });
  assert.equal(shiny.name, `モコリ${SHINY_MARK}`);
  assert.equal(shiny.shiny, true);
});

test("調べるはターンを使わない（core の関数は state を変えない）", () => {
  const s = fromAscii(["#####", "#@m.#", "#####"]);
  const before = JSON.stringify(s);
  examine(s.monsters[0]);
  visibleMonsterAt(s, { x: 2, y: 1 });
  assert.equal(JSON.stringify(s), before);
});
