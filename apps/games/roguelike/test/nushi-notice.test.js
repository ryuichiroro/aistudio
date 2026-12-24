// ぬしの知らせ（GD 225 章）: いつ・何回出るか、閉じ方、途中セーブ、ほかの画面や達成のバナーとの順番。
import assert from "node:assert/strict";
import { test } from "node:test";
import { createRng } from "@kit/rng";
import { nextNotice } from "../src/core/nushi-notice.js";
import { addMonster, enterFloor } from "../src/core/floor.js";
import { copyState } from "../src/core/copy.js";
import { lockClasses } from "../src/core/class-lock.js";
import { makeNushi } from "../src/core/nushi.js";
import { monsterName } from "../src/core/monster.js";
import { retry } from "../src/core/checkpoint.js";
import { createGame, reduce } from "../src/core/reduce.js";
import { isSavedGame } from "../src/core/save.js";
import { NUSHI } from "../src/data/nushi.js";
import { NUSHI_NOTICE_TEXT as T } from "../src/data/nushi-notice.js";
import { OPEN_GUARD_MS } from "../src/data/view.js";
import { createNushiNotice } from "../src/input/nushi-notice.js";
import { createOpenGuard } from "../src/input/open-guard.js";
import { closesOutside } from "../src/input/outside.js";
import { createInputRouter } from "../src/input/router.js";
import { cheerFirst, createCheerControl } from "../src/ui/achievement-queue.js";
import { noticeView } from "../src/ui/nushi-notice.js";
import { fromAscii } from "./helpers.js";

/** @typedef {import("../src/core/reduce.js").GameState} GameState */

const TOLD = /** @type {const} */ ({ type: "nushiTold" });
/** 左の部屋に主人公、壁の向こうの部屋にぬし。通路でつながる */
const ROOMS = { rooms: [{ x: 1, y: 1, w: 4, h: 3 }, { x: 8, y: 1, w: 4, h: 3 }] };
const APART = ["#############", "#@...###m..k#", "#...........#", "#....###....#", "#############"];
/** @param {string[]} rows @param {number[]} [nushi] ぬしにする敵の番目 */
function scene(rows = APART, nushi = [0]) {
  const s = fromAscii(rows, ROOMS);
  for (const i of nushi) makeNushi(s.monsters[i], i);
  for (const m of s.monsters) m.sleep = 999;
  return s;
}
const near = () => scene(["#############", "#@..m###....#", "#...........#", "#....###....#", "#############"]);
/** 選択を済ませた state @param {GameState} s */
const ready = (s) => ({ ...s, levelChoice: null });
/** 印を除いて比べる @param {GameState} s */
const plain = (s) => ({ ...s, events: [], monsters: s.monsters.map(({ told: _, ...m }) => m) });

test("1 階から・階を移ったとき・途中で現れたときのどれでも、視界の外のぬしの気配が 1 回だけ出る。いなければ出ない", () => {
  let [first, moved, none] = [0, 0, 0];
  const check = (/** @type {GameState} */ s) => {
    let n = nextNotice(s);
    if (!s.monsters.some((m) => m.nushi)) { assert.equal(n, null); none++; return false; }
    const kinds = [];
    for (; n; n = nextNotice(s)) { kinds.push(n.kind); s = reduce(s, TOLD); }
    assert.ok(kinds.length > 0 && kinds.filter((k) => k === "sign").length <= 1);
    return kinds.includes("sign");
  };
  for (let seed = 1; seed <= 40; seed++) {
    const s = createGame(seed, { nushiScale: NUSHI.debugScale / 4 });
    assert.equal(nextNotice(s), null, "最初の技を選ぶまで待つ");
    if (check(ready(s))) first++;
    const next = copyState(ready(s));
    next.floor = 2;
    enterFloor(next, createRng(seed));
    if (check(next)) moved++;
  }
  assert.ok(first > 0 && moved > 0 && none > 0, `${first} ${moved} ${none}`);
  const calm = ready(createGame(3));
  calm.monsters = [];
  const later = copyState(calm);
  later.nushiScale = 1e6;
  for (let seed = 1; !later.monsters.some((m) => m.nushi); seed++) addMonster(later, createRng(seed));
  assert.equal(nextNotice(later)?.kind, "sign", "途中で現れた");
  assert.equal(nextNotice(reduce(later, TOLD)), null);
});

test("初めて見えたとき対面が 1 回だけ出て、離れてまた見ても出ない。同時なら対面だけ", () => {
  let s = scene();
  assert.deepEqual(nextNotice(s), { kind: "sign", ids: [1] });
  s = reduce(s, TOLD);
  const see = { ...s, player: { ...s.player, x: 9, y: 3 } };
  assert.deepEqual(nextNotice(see), { kind: "meet", ids: [1] });
  const met = reduce(see, TOLD);
  assert.equal(nextNotice(met), null);
  assert.equal(nextNotice({ ...met, player: s.player }), null);
  assert.equal(nextNotice({ ...met, player: { ...s.player, x: 10, y: 3 } }), null);
  const both = near();
  assert.equal(nextNotice(both)?.kind, "meet");
  assert.equal(nextNotice(reduce(both, TOLD)), null, "気配は出ない");
});

test("2 体以上なら、気配は 1 つにまとめて数を出し、対面は 1 体ずつ", () => {
  const s = scene(APART, [0, 1]);
  const sign = nextNotice(s);
  assert.deepEqual(sign, { kind: "sign", ids: [1, 2] });
  assert.ok(sign && noticeView(s, sign).lines[0].includes("2 体"));
  let see = reduce(s, TOLD);
  see = { ...see, player: { ...see.player, x: 9, y: 3 } };
  const ids = [];
  for (let n = nextNotice(see); n; n = nextNotice(see)) { ids.push(...n.ids); assert.equal(n.kind, "meet"); see = reduce(see, TOLD); }
  assert.deepEqual(ids, [1, 2]);
});

test("文言: ふつうのぬしの気配に名前は出ず、対面で二つ名と Lv が出る。ぬし専用モンスターは気配で名前を伏せ、対面で名前と危険度が出て、Lv は出ない", () => {
  const s = scene();
  const m = s.monsters[0];
  assert.ok(!JSON.stringify(noticeView(s, { kind: "sign", ids: [1] })).includes("モコリ"));
  assert.deepEqual(noticeView(s, { kind: "meet", ids: [1] }).lines, [monsterName(m), T.level(m.level), T.mate]);
  const g = createGame(5, { startFloor: 3, startLevel: 12, lord: "bargrea" });
  const lord = g.monsters.find((x) => x.lair);
  assert.ok(lord);
  const sign = noticeView(g, { kind: "sign", ids: [lord.id] });
  assert.deepEqual(sign.lines, [T.lair]);
  assert.ok(!JSON.stringify([sign, g.log]).includes("バルグレア"));
  const { lines } = noticeView(g, { kind: "meet", ids: [lord.id] });
  assert.equal(lines[0], "獄焔竜バルグレア");
  assert.match(lines[1], /^危険度 ★/u);
  assert.ok(lines.length === 3 && !lines.join().includes("Lv"));
});

test("姿を隠している個体と、仲間になったぬしでは出さない", () => {
  for (const hide of [{ disguised: true }, { under: 1 }, { shade: true }]) for (const s of [scene(), near()]) {
    Object.assign(s.monsters[0], hide);
    assert.equal(nextNotice(s), null, JSON.stringify(hide));
  }
  const ally = fromAscii(["#####", "#@M.#", "#####"]);
  ally.allies[0].nushi = true;
  assert.equal(nextNotice(ally), null);
});

test("閉じてもターンと乱数は進まず、同じ操作の結果も変わらない。残っていても行動は止まらない", () => {
  for (const s of [scene(), near()]) {
    const closed = reduce(s, TOLD);
    assert.deepEqual([closed.turn, closed.rngState], [s.turn, s.rngState]);
    assert.deepEqual(plain(closed), plain(s));
    let [a, b] = [s, closed];
    for (const action of /** @type {const} */ ([{ type: "move", dir: "e" }, { type: "wait" }, { type: "move", dir: "s" }, { type: "attack", dir: "e" }])) {
      a = reduce(a, action);
      b = reduce(b, action);
      assert.deepEqual(plain(a), plain(b));
    }
    assert.ok(a.turn > s.turn);
  }
  const calm = scene(APART, []);
  assert.equal(reduce(calm, TOLD), calm, "知らせがなければ何も起きない");
});

test("途中セーブ: 閉じた知らせは出ず、閉じていない知らせは残る。印のない古い保存も読める。やり直しても同じ知らせは出ない", () => {
  const load = (/** @type {GameState} */ s) => { const v = JSON.parse(JSON.stringify(s)); assert.ok(isSavedGame(v)); return v; };
  const s = { ...ready(createGame(1)), monsters: scene().monsters, map: scene().map, seen: scene().seen, player: { ...createGame(1).player, x: 1, y: 1 } };
  assert.equal(nextNotice(load(s))?.kind, "sign");
  const closed = reduce(s, TOLD);
  assert.equal(nextNotice(load(closed)), null);
  assert.equal(isSavedGame({ ...closed, monsters: closed.monsters.map((m) => ({ ...m, told: 1 })) }), false);
  const { checkpoint: _, ...point } = s;
  const after = reduce({ ...s, checkpoint: point }, TOLD);
  assert.equal(nextNotice(retry({ ...after, status: "dead" })), null);
});

/** main.js と同じつなぎ方で、入力・知らせ・バナーだけを動かす @param {GameState} first */
function setup(first) {
  let state = first, time = 0;
  const seen = /** @type {string[]} */ ([]), cheers = /** @type {string[]} */ ([]);
  const view = /** @type {any} */ ({
    started: true, naming: null, help: null, pause: null, levelUp: null, foot: null, aiming: null, skillAim: null, equipPick: null, sheet: null,
    soundOpen: false, dexOpen: false, mapOpen: false, inventoryOpen: false, alliesOpen: false, turning: false, facing: "e", nushi: null, nushiSign: null,
  });
  const dispatch = (/** @type {any} */ a) => { state = reduce(state, a); redraw(); };
  const redraw = () => { nushi.update(); view.cheerFirst = cheerFirst(state, cheer.pending()); };
  const nushi = createNushiNotice({ state: () => state, view, overlayOpen: () => false, dispatch, onOpen: () => { seen.push((view.nushi ?? view.nushiSign).kind); }, guard: createOpenGuard(() => time) });
  const cheer = createCheerControl({
    blocked: () => !cheerFirst(state, cheer.pending()) && (view.nushi !== null || state.allyPick != null), ended: () => false, wornMs: 1, wear: () => true, rest() {},
    show: (id) => { if (id) cheers.push(id); }, onDone: () => redraw(),
  });
  const closed = { isOpen: () => false, close() {} };
  const input = createInputRouter(/** @type {any} */ ({
    state: () => state, view, select() {}, redraw, closeMenus() {}, clicks: { stop: () => false }, order: { active: () => false }, expeditions: closed, closeNushi: nushi.close, closeSign: nushi.closeSign, closeCheer: cheer.close,
    screen: { menu: closed, popup: closed, holding: () => false }, pause: { open() { view.pause = 0; }, input() { view.pause = null; redraw(); } }, dispatch,
    commands: { overlayOpen: () => false, learnInput: (/** @type {any} */ i) => dispatch(state.allyPick ? { type: "allyPick", index: i.index } : { type: "choose", index: i.index }) },
  }));
  redraw();
  return { view, seen, cheers, cheer, redraw, state: () => state, input: (/** @type {any} */ i) => input(i), pass: (/** @type {number} */ ms) => { time += ms; cheer.step(ms); } };
}
const ENTER = { type: "confirm" }, ESC = { type: "close" };

test("時間がたっても消えず、移動や攻撃では閉じず state も変わらない。出た直後は閉じず、Enter・Esc・外を押すと閉じる", () => {
  for (const key of [ENTER, ESC]) {
    const g = setup(near());
    const before = g.state();
    g.input(key);
    g.pass(OPEN_GUARD_MS - 1);
    g.input(key);
    assert.equal(g.view.nushi?.kind, "meet", "出た直後の連打では閉じない");
    g.pass(600000);
    for (const i of [{ type: "move", dir: "e" }, { type: "attack" }, { type: "wait" }, { type: "map" }, { type: "help" }, { type: "sound" }, { type: "dex" }, { type: "inventory" }, { type: "slot", index: 0 }]) g.input(i);
    assert.equal(g.state(), before);
    assert.deepEqual([g.view.nushi?.kind, g.view.mapOpen, g.view.help], ["meet", false, null]);
    assert.equal(closesOutside(g.state(), g.view, { expeditions: false, registering: false, overlay: false }), true);
    g.input(key);
    assert.equal(g.view.nushi, null);
    g.input({ type: "wait" });
    assert.equal(g.state().turn, before.turn + 1);
    assert.deepEqual(g.seen, ["meet"]);
  }
});

test("気配は操作を止めない札で出る。移動しても残り、Esc で閉じるまで消えない。出た直後は閉じず、メニューも開かない", () => {
  const g = setup(scene());
  assert.deepEqual([g.view.nushi, g.view.nushiSign?.kind, g.seen], [null, "sign", ["sign"]]);
  g.input(ESC);
  assert.deepEqual([g.view.nushiSign?.kind, g.view.pause], ["sign", null]);
  g.pass(600000);
  const turn = g.state().turn;
  g.input({ type: "move", dir: "e" });
  g.input({ type: "map" });
  assert.deepEqual([g.state().turn, g.view.mapOpen, g.view.nushiSign, g.seen], [turn + 1, true, null, ["sign"]], "地図の下では隠れる");
  g.input({ type: "map" });
  assert.deepEqual([g.view.nushiSign?.kind, g.seen], ["sign", ["sign"]], "戻っても音は鳴らし直さない");
  g.input(ESC);
  assert.deepEqual([g.view.nushiSign, g.view.pause], [null, null]);
  g.input(ESC);
  assert.equal(g.view.pause, 0);
});

test("続けて 2 つ出るときは、次の知らせも出た直後は閉じない", () => {
  const s = near();
  s.monsters.push(...scene().monsters.slice(0, 1).map((m) => ({ ...m, id: 9 })));
  const g = setup(s);
  g.pass(1000);
  g.input(ENTER);
  g.input(ESC);
  assert.deepEqual([g.seen, g.view.nushi, g.view.nushiSign?.kind], [["meet", "sign"], null, "sign"]);
});

test("遊び方・設定・図鑑・メニュー・地図・足元・階段の確認が閉じてから出る", () => {
  for (const [key, open, shut] of /** @type {[string, any, any][]} */ ([["help", 0, null], ["soundOpen", true, false], ["dexOpen", true, false], ["titleMenu", "hub", null], ["pause", 0, null], ["mapOpen", true, false], ["foot", {}, null]])) {
    const s = scene();
    const g = setup({ ...s, monsters: [] });
    g.view[key] = open;
    Object.assign(g.state(), { monsters: s.monsters });
    g.redraw();
    assert.equal(g.view.nushiSign, null, key);
    g.view[key] = shut;
    g.redraw();
    assert.deepEqual([g.view.nushiSign?.kind, g.seen], ["sign", ["sign"]], key);
  }
  const g = setup({ ...scene(), stairsPrompt: true });
  assert.equal(g.view.nushiSign, null);
  g.input(ESC);
  assert.equal(g.view.nushiSign?.kind, "sign");
});

test("達成のバナーと重なると、対面の窓が閉じるまでバナーが待ち、両方 1 回ずつ読める", () => {
  const g = setup(near());
  g.cheer.add(["a"]);
  g.redraw();
  g.pass(5000);
  assert.deepEqual([g.seen, g.cheers], [["meet"], []]);
  g.input(ESC);
  g.pass(100);
  assert.deepEqual([g.view.nushi, g.cheers], [null, ["a"]]);
  g.input(ESC);
  g.pass(5000);
  assert.deepEqual([g.cheer.pending(), g.view.pause, g.seen, g.cheers], [false, null, ["meet"], ["a"]]);
});

test("気配の札は達成のバナーと一緒に出て、Esc はバナー → 札 → メニューの順", () => {
  const g = setup(scene());
  g.cheer.add(["a"]);
  g.pass(5000);
  assert.deepEqual([g.cheers, g.view.nushiSign?.kind], [["a"], "sign"]);
  g.input(ESC);
  assert.deepEqual([g.cheer.pending(), g.view.nushiSign?.kind], [false, "sign"]);
  g.input(ESC);
  assert.deepEqual([g.view.nushiSign, g.view.pause], [null, null]);
});

test("クラスの解放と重なると、バナー → クラスの選択 → ぬしの知らせの順で、最後まで進める", () => {
  let s = lockClasses(scene());
  for (const species of ["mokori", "tsunousa", "karatoge"]) {
    s = reduce({ ...s, offer: { species, level: 6, ivs: { hp: 8, atk: 8, def: 8, spd: 8, luk: 8 }, shiny: false, x: 3, y: 1, skills: [] } }, { type: "recruit", accept: true });
  }
  const g = setup(s);
  g.cheer.add(["fullParty"]);
  g.redraw();
  g.pass(1000);
  assert.deepEqual([g.view.cheerFirst, g.view.nushiSign, g.cheers], [true, null, ["fullParty"]]);
  g.input(ENTER);
  assert.deepEqual([g.cheer.pending(), g.view.nushiSign, g.state().allyPick?.kind], [false, null, "class"]);
  for (let i = 0; i < 3; i++) g.input({ type: "slot", index: i });
  assert.deepEqual([g.state().allyPick ?? null, g.view.nushiSign?.kind], [null, "sign"]);
  g.input({ type: "move", dir: "e" });
  assert.equal(g.state().turn, s.turn + 1, "札は操作を止めない");
});
