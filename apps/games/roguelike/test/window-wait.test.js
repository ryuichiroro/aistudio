// 戦いの演出が終わってから、自動の窓を出す（GD 256 章）: 決め技・通常攻撃での順番、演出なし・打ち切り、待つ間の入力、途中セーブ。
import assert from "node:assert/strict";
import { test } from "node:test";
import { currentChoice } from "../src/core/choices.js";
import { expForNext } from "../src/core/progress.js";
import { reduce } from "../src/core/reduce.js";
import { FX } from "../src/data/fx.js";
import { OPEN_GUARD_MS } from "../src/data/view.js";
import { artState } from "../src/debug-art.js";
import { createCommands } from "../src/input/commands.js";
import { createOpenGuard } from "../src/input/open-guard.js";
import { createRunSave } from "../src/input/run-save.js";
import { blockWhile } from "../src/input/wait-block.js";
import { artShow } from "../src/ui/art-timing.js";
import { createFx } from "../src/ui/fx.js";
import { createWindowWait, windowDue } from "../src/ui/window-wait.js";
import { fromAscii } from "./helpers.js";

/** @typedef {import("../src/core/reduce.js").GameState} GameState */

/** 大技で 3 体を倒すと、レベルアップと仲間の申し出が同時に起きる @returns {GameState} */
function readyArt() {
  const s = artState(1, "A", "fullmoon");
  for (const m of s.monsters) m.hp = 1;
  s.player.skills = s.player.skills.slice(0, 1); // 枠を空けて、忘れる技の選択を挟まない
  s.player.exp = expForNext(s.player.level) - 1;
  return s;
}

/** render.js・main.js と同じ順で、演出・待ち・入力をつなぐ @param {GameState} first @param {{ off?: boolean, reduced?: boolean, blind?: boolean, speed?: number }} [how] */
function play(first, { off = false, reduced = false, blind = false, speed = 1 } = {}) {
  let state = first, time = 0, ends = 0;
  /** @type {GameState | null} */
  let last = null;
  const view = /** @type {any} */ ({ started: true, foot: null, help: null, pause: null, levelAllot: null, sheet: null, compare: null, equipPick: null, givePick: null, fuse: null, soundOpen: false, dexOpen: false, mapOpen: false });
  const fx = createFx({ reduced: () => reduced, off: () => off, ...(blind ? { visibility: () => () => false } : {}) });
  const guard = () => createOpenGuard(() => time);
  const win = new EventTarget();
  const wait = createWindowWait({ running: () => fx.acting(time), onEnd() { ends++; block.release(); redraw(); } });
  const block = blockWhile(win, () => { const held = wait.holding(); wait.check(); return held; }, guard());
  const dispatch = (/** @type {any} */ action) => {
    if (wait.holding()) return;
    const next = reduce(state, action);
    if (next !== state) { state = next; redraw(); }
  };
  const commands = createCommands({ state: () => state, view, dispatch, redraw: () => redraw(), closeMenus() {}, guard: guard(), holding: wait.holding });
  function redraw() {
    if (last && last !== state) fx.play(state, time, speed, last);
    wait.turn(state, view, last);
    last = state;
    commands.levelPick.update();
    commands.offerPick.update();
  }
  redraw();
  /** main.js のキー入力の代わり: 1 は先頭の選択肢、→ は移動 */
  win.addEventListener("keydown", (e) => {
    const { code } = /** @type {any} */ (e);
    if (code === "ArrowRight") dispatch({ type: "move", dir: "e" });
    else if (state.levelChoice) commands.learnInput({ type: "slot", index: 0 });
    else commands.offerPick.input({ type: "slot", index: 0 });
  });
  let clicks = 0;
  win.addEventListener("click", () => { clicks++; });
  const send = (/** @type {string} */ type, /** @type {object} */ more = {}) => win.dispatchEvent(Object.assign(new Event(type, { cancelable: true }), more));
  return {
    fx, view, wait, dispatch, send, state: () => state, ends: () => ends, clicks: () => clicks, held: wait.holding,
    key: (/** @type {string} */ code, repeat = false) => send("keydown", { code, repeat }),
    /** 今見えている窓 */
    front: () => (wait.holding() ? null : state.status === "playing" ? currentChoice(state) : state.status),
    /** 時刻を進め、フレームを 1 回まわす */
    tick(/** @type {number} */ ms) { time += ms; wait.check(); },
    /** 演出が終わる時刻まで 1 フレームずつ進める @returns {number} かかった時間 */
    finish() { const from = time; while (fx.acting(time)) { assert.ok(!windowDue(state, view) || wait.holding(), "演出が残る間は出さない"); this.tick(16); assert.ok(time - from < 20000, "必ず終わる"); } return time - from; },
    pass(/** @type {number} */ ms) { time += ms; },
  };
}

test("決め技で倒してレベルアップ: 演出が終わるまで窓は出ず、終わるとレベルアップ → 仲間の順に 1 つずつ出る", () => {
  const g = play(readyArt());
  g.dispatch({ type: "art", dir: "e" });
  assert.ok(g.state().levelChoice && g.state().offer, "同時に起きている");
  assert.equal(g.front(), null);
  const total = artShow(g.state().events)?.total ?? Infinity;
  assert.ok(g.finish() >= total, "大技の長さだけ待つ");
  assert.deepEqual([g.front(), g.ends()], ["choose", 1]);
  g.pass(OPEN_GUARD_MS);
  g.key("Digit1");
  assert.equal(g.state().levelChoice, null);
  assert.equal(g.front(), "recruit", "もう演出はないので、続けて出る");
  const party = g.state().allies.length;
  g.send("keyup", { code: "Digit1" });
  g.pass(OPEN_GUARD_MS);
  g.key("Digit1");
  assert.deepEqual([g.state().offer, g.state().allies.length], [null, party + 1]);
});

test("通常攻撃でも、倒れる演出まで終わってから出る。倒しただけで窓がなければ、すぐ次の行動ができる", () => {
  const s = fromAscii(["#######", "#@m...#", "#######"], { rooms: [{ x: 1, y: 1, w: 5, h: 1 }] });
  s.monsters[0].hp = 1;
  const calm = play(s);
  calm.dispatch({ type: "attack", dir: "e" });
  assert.equal(calm.state().monsters.length, 0);
  if (!windowDue(calm.state(), calm.view)) {
    const { turn } = calm.state();
    assert.deepEqual([calm.wait.acting(), calm.held()], [true, false]);
    calm.key("ArrowRight");
    assert.equal(calm.state().turn, turn + 1);
  }
  const up = play({ ...s, player: { ...s.player, exp: expForNext(s.player.level) - 1 } });
  up.dispatch({ type: "attack", dir: "e" });
  assert.ok(up.state().levelChoice);
  up.tick(FX.defeat.duration);
  assert.equal(up.front(), null, "倒れる演出の途中");
  up.finish();
  assert.equal(up.front(), "choose");
});

test("仲間が倒しても、倒れて終わっても、足元やぬしの知らせも、演出の間は待つ", () => {
  const base = readyArt();
  const by = (/** @type {Partial<GameState>} */ more) => /** @type {GameState} */ ({ ...base, ...more });
  const at = { x: base.player.x + 1, y: base.player.y };
  const events = /** @type {GameState["events"]} */ ([{ kind: "attack", from: base.player, to: at, attacker: base.allies[0].id, target: base.monsters[0].id, hit: true, damage: 9 }, { kind: "defeat", at, id: base.monsters[0].id }]);
  for (const [next, view] of /** @type {[GameState, object][]} */ ([
    [by({ events, stairsPrompt: true }), {}], [by({ events, status: "dead" }), {}], [by({ events, status: "cleared" }), {}], [by({ events }), { foot: {} }], [by({ events }), { noticeDue: true }],
  ])) {
    let now = 0, ends = 0;
    const fx = createFx({ reduced: () => false });
    const wait = createWindowWait({ running: () => fx.acting(now), onEnd: () => { ends++; } });
    fx.play(next, 0, 1, base);
    wait.turn(next, /** @type {any} */ ({ started: true, foot: null, ...view }), base);
    assert.ok(wait.holding());
    now = 60000;
    wait.check();
    assert.deepEqual([wait.holding(), ends], [false, 1]);
  }
});

test("演出なし・見えない所・軽量・早送り・途中の打ち切り・長く止まったあとでも、窓は必ず出る", () => {
  const art = { type: "art", dir: "e" };
  const blind = play(readyArt(), { blind: true });
  blind.dispatch({ type: "attack", dir: "e" });
  assert.equal(blind.front(), currentChoice(blind.state()), "見えない所の演出は待たない");
  const s = { ...readyArt(), encore: undefined };
  const off = play(s, { off: true });
  off.dispatch({ type: "attack", dir: "e" });
  assert.deepEqual([off.held(), off.front()], [false, "choose"], "戦闘演出 OFF はすぐ出す");
  const full = play(readyArt());
  full.dispatch(art);
  const fullMs = full.finish();
  for (const how of [{ off: true }, { reduced: true }, { speed: FX.fastForward.speed }]) {
    const g = play(readyArt(), how);
    g.dispatch(art);
    assert.ok(g.finish() <= fullMs, JSON.stringify(how));
    assert.equal(g.front(), "choose");
  }
  const cut = play(readyArt());
  cut.dispatch(art);
  cut.fx.clear();
  cut.tick(0);
  assert.equal(cut.front(), "choose", "打ち切ったら次のフレームで出る");
  const away = play(readyArt()); // 別のタブにいて、フレームが来なかった
  away.dispatch(art);
  away.pass(60000);
  away.key("Digit1");
  assert.deepEqual([away.front(), Boolean(away.state().levelChoice)], ["choose", true], "フレームが来なくても、入力で窓が出る。その入力では選ばない");
});

test("待つ間のキーとタップではターンが進まず、選択肢も選ばれない。押しっぱなしも離すまで効かない", () => {
  const g = play(readyArt());
  g.dispatch({ type: "art", dir: "e" });
  const before = g.state();
  for (const code of ["ArrowRight", "Digit1", "Enter"]) g.key(code);
  g.dispatch({ type: "move", dir: "e" });
  g.send("pointerdown");
  g.finish();
  g.pass(OPEN_GUARD_MS);
  g.key("Digit1", true);
  g.send("click", { detail: 1 });
  assert.equal(g.state(), before);
  assert.equal(g.clicks(), 0, "待つ間に触れた指を、窓が出てから離しても押したことにしない");
  g.send("pointerdown");
  g.send("click", { detail: 1 });
  assert.equal(g.clicks(), 1, "新しいタップは届く");
  g.key("Digit1");
  assert.equal(g.state().levelChoice, null, "押し直せば選べる");
});

test("出た直後の連打では選ばない。待つ前から押しているキーも、離すまで選ばない", () => {
  const g = play(readyArt());
  g.key("KeyR");
  g.dispatch({ type: "art", dir: "e" });
  const before = g.state();
  g.finish();
  g.key("Digit1");
  assert.equal(g.state(), before, "出た直後");
  g.pass(OPEN_GUARD_MS);
  g.key("KeyR", true);
  assert.equal(g.state(), before, "押しっぱなし");
});

test("待つ間に閉じて再開しても、選択と申し出が 1 つずつ残り、二重にならない", () => {
  /** @type {Record<string, string>} */
  const kept = {};
  const store = createRunSave(true, { getItem: (k) => kept[k] ?? null, setItem: (k, v) => { kept[k] = v; } });
  const g = play(readyArt());
  g.dispatch({ type: "art", dir: "e" });
  assert.ok(g.held());
  store.save(g.state(), []);
  const { saved } = store.load();
  assert.ok(saved);
  assert.deepEqual([saved.levelChoice, saved.offer, saved.offerQueue], [g.state().levelChoice, g.state().offer, g.state().offerQueue]);
  const again = play(saved);
  assert.deepEqual([again.held(), again.front()], [false, "choose"], "再開したら、すぐ出る");
  const { level } = saved.player, party = saved.allies.length;
  again.pass(OPEN_GUARD_MS);
  again.key("Digit1");
  again.send("keyup", { code: "Digit1" });
  again.pass(OPEN_GUARD_MS);
  again.key("Digit1");
  assert.deepEqual([again.state().player.level, again.state().allies.length, currentChoice(again.state())], [level, party + 1, "allyPick"], "加わった仲間のクラス選びへ進む");
  assert.deepEqual([again.state().levelChoice, again.state().offer], [null, null]);
});
