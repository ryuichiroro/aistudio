// 倒れたときのやり直し（GD 96 章）。
import { test } from "node:test";
import assert from "node:assert/strict";
import { reduce } from "../src/core/reduce.js";
import { hurtParty } from "../src/core/actions.js";
import { canRetry, retry } from "../src/core/checkpoint.js";
import { allyPower, playerPower } from "../src/core/effective.js";
import { isSavedGame } from "../src/core/save.js";
import { createEnding } from "../src/input/ending.js";
import { fromAscii } from "./helpers.js";

/** @typedef {import("../src/core/reduce.js").GameState} GameState */

/** 道しるべ 2 つの部屋。主人公は 1 つ目の隣 */
function setup() {
  const s = fromAscii(["###########", "#@.......M#", "#.........#", "###########"]);
  s.waypoints = [{ x: 2, y: 1, lit: false }, { x: 5, y: 1, lit: false }];
  return s;
}
const move = (/** @type {GameState} */ s, /** @type {import("@kit/grid").Dir} */ dir, n = 1) => { for (let i = 0; i < n; i++) s = reduce(s, { type: "move", dir }); return s; };
/** 倒れた state @param {GameState} s */
function die(s) {
  const draft = structuredClone(s);
  hurtParty(draft, draft.player, 99999);
  assert.equal(draft.status, "dead");
  return draft;
}

test("道しるべに触れる前に倒れたら、やり直せない", () => {
  const dead = die(setup());
  assert.equal(canRetry(dead), false);
  assert.equal(retry(dead), dead);
});

test("最後に触れた道しるべの時点へ、全回復して戻る。1 度きり", () => {
  let s = setup();
  s.player.hp = 5;
  s.allies[0].hp = 1;
  s = move(s, "e"); // 1 つ目
  s = move(s, "e", 3); // 2 つ目
  const at = s.turn;
  s.inventory = [...s.inventory, "herb"]; // 触れたあとに拾ったもの
  s = move(s, "e", 2);
  const dead = { ...die(s), floor: 2, allies: [], rngState: 777 };
  assert.equal(canRetry(dead), true);
  const back = retry(dead);
  assert.deepEqual([back.player.x, back.player.y, back.turn, back.floor, back.status], [5, 1, at, 1, "playing"], "2 つ目から");
  assert.equal(back.player.hp, playerPower(back).hp);
  assert.deepEqual(back.allies.map((a) => a.hp), back.allies.map((a) => allyPower(a).hp));
  assert.equal(back.allies.length, 1, "仲間も戻る");
  assert.ok(!back.inventory.includes("herb"), "持ち物も戻る");
  assert.equal(back.rngState, 777);
  const again = move(move(back, "w", 3), "e", 3); // もう一度触れても覚えない
  assert.equal(canRetry(die(again)), false);
});

test("道しるべから再開時、倒れた 2 体だけ Lv29 で順にクラスを選び直す", () => {
  const s = fromAscii(["###########", "#@..MMU...#", "#.........#", "###########"]);
  s.player.level = 30;
  for (const a of s.allies) a.role = "tank";
  const dead = structuredClone(s);
  dead.checkpoint = s;
  hurtParty(dead, dead.allies[0], 99999);
  hurtParty(dead, dead.allies[0], 99999);
  let back = retry(die(dead));
  assert.deepEqual(back.allies.map(a => a.level), [29, 29, 1]);
  assert.deepEqual(back.allies.map(a => a.role), [undefined, undefined, "tank"]);
  for (const [i, index] of [1, 2].entries()) {
    assert.equal(back.allyPick?.who, s.allies[i].id);
    back = reduce(back, { type: "allyPick", index });
    const a = back.allies[i];
    const expected = allyPower({ ...s.allies[i], level: 29, role: i === 0 ? "attacker" : "support" });
    assert.deepEqual(allyPower(a), expected);
    assert.equal(a.hp, expected.hp);
    assert.equal(back.turn, s.turn);
  }
  assert.ok(!back.allyPick);
  assert.equal(s.allies[0].role, "tank");
});

test("乗り直しても覚え直す。乗ったまま待つだけでは変えない", () => {
  const first = move(setup(), "e");
  const waited = reduce(first, { type: "wait" });
  assert.equal(waited.checkpoint, first.checkpoint);
  const twice = move(move(waited, "e"), "w");
  assert.equal(twice.checkpoint?.turn, twice.turn);
  assert.equal(twice.checkpoint?.checkpoint, undefined, "入れ子にしない");
});

test("途中セーブ: 覚えた冒険ごと保存でき、壊れていれば読まない", () => {
  const s = move(setup(), "e");
  assert.ok(s.checkpoint);
  const saved = JSON.parse(JSON.stringify({ ...s, theme: "cave", nextId: 200, kills: 0, recruits: 0 }));
  saved.checkpoint = { ...saved, checkpoint: undefined };
  const ok = JSON.parse(JSON.stringify(saved));
  assert.equal(isSavedGame(ok), isSavedGame({ ...ok, checkpoint: undefined }));
  assert.ok(isSavedGame(ok));
  assert.ok(isSavedGame({ ...ok, checkpoint: null }));
  assert.ok(!isSavedGame({ ...ok, checkpoint: { seed: 1 } }));
});

/** 終わりの係と、保存・記録の控え @param {GameState} first */
function ending(first) {
  let state = first;
  const view = { retry: false, runTime: /** @type {number | null} */ (null), highScores: /** @type {readonly any[]} */ ([]), lastRank: -1 };
  /** @type {{ saved: GameState | null | undefined, list: any[] }} */
  const kept = { saved: undefined, list: [] };
  const end = createEnding({ view, state: () => state, setState: (s) => { state = s; }, save: (s) => { kept.saved = s; }, redraw: () => {}, clock: { seconds: () => 10, finish: () => 12 }, scores: { load: () => kept.list, save: (l) => { kept.list = l; } } });
  return { view, kept, end, state: () => state };
}

test("倒れた画面: 選ぶまで記録せず、やり直した冒険を保存しておく。やり直さなければ 1 回だけ記録する", () => {
  const dead = die(move(setup(), "e"));
  const a = ending(dead);
  a.end.ended();
  assert.deepEqual([a.view.retry, a.kept.list.length, a.kept.saved?.status], [true, 0, "playing"]);
  a.end.retry();
  assert.deepEqual([a.view.retry, a.state().status, a.kept.list.length], [false, "playing", 0]);
  const b = ending(dead);
  b.end.ended();
  b.end.giveUp();
  b.end.giveUp();
  assert.deepEqual([b.view.retry, b.kept.saved, b.kept.list.length, b.view.runTime], [false, null, 1, 12]);
  const c = ending(die(setup()));
  c.end.ended();
  assert.deepEqual([c.view.retry, c.kept.list.length], [false, 1], "触れていなければすぐ記録");
});
