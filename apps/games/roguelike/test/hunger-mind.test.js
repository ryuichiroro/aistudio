// 空腹の案内の窓と、仲間がおいしそうに見えてくる演出（GD 236 章）。
import { after, before, test } from "node:test";
import assert from "node:assert/strict";
import { hungerGuideDue, hungerStage, heldFood } from "../src/core/hunger.js";
import { stepMind } from "../src/core/hunger-mind.js";
import { createGame, reduce } from "../src/core/reduce.js";
import { logCount } from "../src/core/log.js";
import { unitName } from "../src/core/unit-name.js";
import { ALLY_SLOT, HUNGER_GUIDE_TEXT as T, HUNGER_REACTIONS, HUNGER_RHYTHM, HUNGER_VEIL, HUNGER_VOICES, PHANTOM_FX as P, voiceLine } from "../src/data/hunger-mind.js";
import { ITEMS } from "../src/data/items.js";
import { LINEAGES } from "../src/data/lineages.js";
import { SATIETY } from "../src/data/rules.js";
import { SAVE_KEYS } from "../src/data/save-keys.js";
import { TIPS, TIP_RULES } from "../src/data/tips.js";
import { createHungerGuide, createHungerMind } from "../src/input/hunger.js";
import { createClicks } from "../src/input/clicks.js";
import { createOpenGuard } from "../src/input/open-guard.js";
import { closesOutside } from "../src/input/outside.js";
import { createInputRouter } from "../src/input/router.js";
import { createTips } from "../src/input/tips.js";
import { readStart } from "../src/start.js";
import { createHungerGuideDialog, hungerGuideLines } from "../src/ui/hunger-guide.js";
import { mindFrame, veilLook } from "../src/ui/hunger-mind.js";
import { latestRows, logRows } from "../src/ui/log-view.js";
import { installDom, removeDom } from "./fake-dom.js";
import { fromAscii, settle } from "./helpers.js";

/** @typedef {import("../src/core/reduce.js").GameState} GameState */
before(installDom);
after(removeDom);

const CALM = ["#######", "#.@M..#", "#.....#", "#######"];
/** 敵は壁の向こう */
const HIDDEN = ["#########", "#.@M.#.m#", "#....#..#", "#########"];
const FOE = ["#######", "#.@M.m#", "#.....#", "#######"];
/** @param {number} satiety @param {string[]} [rows] @returns {GameState} */
function hungry(satiety, rows = CALM) {
  const s = fromAscii(rows, { rooms: [{ x: 1, y: 1, w: rows[0].includes("#.m") ? 4 : 5, h: 2 }] });
  s.player.satiety = satiety;
  return s;
}
/** @param {GameState} s @param {number} satiety @param {number} [turns] */
const later = (s, satiety, turns = 1) => ({ ...s, turn: s.turn + turns, events: [], player: { ...s.player, satiety } });
/** 保存の代わり @param {Record<string, string>} [data] */
const memoryStorage = (data = {}) => ({ data, getItem: (/** @type {string} */ k) => data[k] ?? null, setItem: (/** @type {string} */ k, /** @type {string} */ v) => { data[k] = v; } });
const openView = () => /** @type {any} */ ({ started: true, help: null, soundOpen: false, dexOpen: false, pause: null, mapOpen: false, foot: null, aiming: null, skillAim: null, turning: false, quality: "normal", inventoryOpen: false });

/** 案内の係と、進む時計 @param {ReturnType<typeof memoryStorage>} storage @param {GameState} first */
function guideKit(storage, first) {
  const view = openView();
  const kit = { state: first, view, busy: false, opened: 0, time: 0, see(/** @type {GameState} */ s) { kit.state = s; guide.update(); return Boolean(view.hungerGuide); }, close() { kit.time += 5000; return guide.close(); }, raw: () => guide.close() };
  const guide = createHungerGuide({ state: () => kit.state, view, busy: () => kit.busy, memory: createTips(storage).window("hunger"), onOpen: () => { kit.opened++; }, guard: createOpenGuard(() => kit.time) });
  return kit;
}

test("50% の窓は、ちょうどでは出ず、切ったときに 1 回だけ。回復して切っても、次の冒険でも、再開しても出ない", () => {
  const half = SATIETY.max / 2;
  const storage = memoryStorage();
  const s = hungry(half);
  const kit = guideKit(storage, s);
  assert.equal(kit.see(s), false);
  assert.equal(kit.see(later(s, half - 1)), true);
  assert.equal(kit.raw(), false, "出た直後の連打では閉じない");
  assert.equal(kit.close(), true);
  assert.equal(kit.see(later(s, half - 2, 2)), false);
  assert.equal(kit.see(later(s, SATIETY.max, 3)), false);
  assert.equal(kit.see(later(s, half - 1, 4)), false);
  assert.equal(kit.see({ ...hungry(half - 1), seed: 9 }), false, "次の冒険");
  assert.equal(guideKit(storage, s).see(later(s, half - 1)), false, "読み込み直し");
  assert.equal(kit.opened, 1);
});

test("敵が見えている間と、ほかの窓が開いている間は待ち、安全になると出る。戻っていれば出ない", () => {
  const s = hungry(30, FOE);
  const safe = { ...s, turn: 1, monsters: [] };
  const kit = guideKit(memoryStorage(), s);
  assert.equal(kit.see(s), false);
  assert.equal(kit.see({ ...safe, player: { ...s.player, satiety: 60 } }), false, "待っている間に回復した");
  kit.busy = true;
  assert.equal(kit.see(safe), false);
  kit.busy = false;
  kit.view.mapOpen = true;
  assert.equal(kit.see(safe), false);
  kit.view.mapOpen = false;
  assert.equal(kit.see({ ...safe, stairsPrompt: true }), false);
  assert.equal(kit.see(safe), true);
  assert.equal(hungerGuideDue(hungry(30, HIDDEN)), true, "見えていない敵では待たない");
  assert.equal(hungerGuideDue(hungry(24), 50), true);
  assert.equal(hungerGuideDue(hungry(25), 50), false);
});

test("前からあるヒントの保存を読め、まだ見ていない人には 1 回出る。ヒントの記録も残る", () => {
  const old = JSON.stringify({ v: TIP_RULES.version, data: ["move", "bumpOff"] });
  const storage = memoryStorage({ [SAVE_KEYS.tips]: old });
  const s = hungry(30);
  const kit = guideKit(storage, s);
  assert.equal(kit.see(s), true);
  assert.deepEqual(JSON.parse(storage.data[SAVE_KEYS.tips]).data, ["move", "bumpOff", "hunger"]);
  assert.equal(guideKit(storage, s).see(s), false);
  assert.ok(!("hunger" in TIPS));
});

test("食べ物の有無で、窓の文とボタンが変わる", () => {
  const bread = ITEMS.find((i) => i.id === "bread");
  assert.deepEqual(heldFood({ ...hungry(30), inventory: ["herb", "honeycake", "bread"] }), { name: bread?.name, amount: bread?.amount });
  assert.equal(heldFood({ ...hungry(30), inventory: ["herb", "honeycake"] })?.name, "蜜餅");
  assert.equal(heldFood({ ...hungry(30), inventory: ["herb"] }), null);
  /** @type {boolean[]} */
  const closed = [];
  const dialog = createHungerGuideDialog((open) => closed.push(open));
  const el = /** @type {any} */ (dialog.element);
  const food = { name: "保存パン", amount: 50 };
  dialog.update({ food });
  assert.deepEqual(hungerGuideLines({ food }), [T.body, T.empty, "持っている食べ物: 保存パン（満腹度 +50）"]);
  assert.equal(el.querySelectorAll().length, 2);
  for (const b of el.querySelectorAll()) b.click();
  assert.deepEqual(closed, [true, false]);
  dialog.update({ food: null });
  assert.equal(hungerGuideLines({ food: null })[2], T.noFood);
  assert.equal(el.querySelectorAll().length, 1);
  assert.match(el.textContent, /わかった/);
  dialog.update(null);
  assert.equal(el.style.display, "none");
  assert.match(T.empty, new RegExp(`${SATIETY.starveDamage}`));
});

test("窓が出ている間は、決定と閉じるだけを受け、ほかの操作は盤面に届かない。枠の外を押しても閉じる", () => {
  const s = hungry(30);
  const view = { ...openView(), hungerGuide: { food: null }, naming: null, achievementSummaryOpen: false };
  /** @type {any[]} */
  const got = [];
  const closed = { isOpen: () => false };
  const input = createInputRouter(/** @type {any} */ ({ state: () => s, view, clicks: { stop: () => false }, expeditions: closed, closeHunger: (/** @type {boolean} */ open) => got.push(open), dispatch: () => got.push("moved") }));
  for (const type of ["move", "wait", "inventory", "confirm", "close"]) input(/** @type {any} */ ({ type, dir: "e" }));
  assert.deepEqual(got, [true, false]);
  assert.equal(closesOutside(s, view, { expeditions: false, registering: false, overlay: false }), true);
});

test("自動移動の 1 歩で窓が出たら、そこで止まる", () => {
  let state = { ...hungry(30), seen: new Array(28).fill(1) };
  let steps = 0;
  const clicks = createClicks(/** @type {any} */ ({
    state: () => state, canAct: () => true, aiming: () => false, face() {}, select() {}, notice() {}, screen: { menu: { isOpen: () => false, close() {} }, popup: { isOpen: () => false, close() {} } },
    dispatch: (/** @type {any} */ a) => { state = /** @type {any} */ (reduce(state, a)); steps++; clicks.stop(); },
  }));
  clicks.board({ x: 5, y: 2 }, 0, 0);
  assert.equal(steps, 1);
  assert.equal(clicks.walking(), false);
});

test("段階は、最大が 80 でもほかの値でも、10% ちょうど・5% ちょうどでは進まず、切ると進む。0 は限界", () => {
  for (const max of [80, 100, 60, 70, 130, 33]) {
    for (let n = 0; n <= max; n++) {
      const want = n === 0 ? 3 : n / max < 0.05 ? 2 : n / max < 0.1 ? 1 : 0;
      assert.equal(hungerStage(n, max), want, `${n}/${max}`);
    }
  }
  assert.deepEqual([8, 7, 4, 3, 1, 0].map((n) => hungerStage(n, 80)), [0, 1, 1, 2, 2, 3]);
});

test("心の声は、段階が変わったときと、その後は 12 ターンに 1 回まで。同じ文は続かず、名前が入る", () => {
  for (const satiety of [7, 3, 0]) for (const alone of [false, true]) {
    let s = hungry(20);
    if (alone) s.allies = [];
    let { memory } = stepMind(null, s);
    /** @type {{ turn: number, voice: string }[]} */
    const said = [];
    for (let i = 0; i < 400; i++) {
      s = later(s, satiety);
      const step = stepMind(memory, s);
      assert.equal(step.rose, i === 0);
      if (step.voice) said.push({ turn: s.turn, voice: step.voice });
      memory = step.memory;
    }
    assert.equal(said[0].turn, 1);
    said.forEach(({ turn, voice }, i) => {
      assert.ok(voice.startsWith("……") && !/[{}]|undefined/.test(voice), voice);
      if (i > 0) assert.equal(turn - said[i - 1].turn, HUNGER_RHYTHM.voice);
      if (i > 0) assert.notEqual(voice, said[i - 1].voice);
    });
    assert.ok(new Set(said.map((v) => v.voice)).size >= (alone ? 4 : 6));
    if (alone) assert.ok(!said.some(({ voice }) => voice.includes("モコリ")));
    else assert.ok(said.some(({ voice }) => voice.includes(unitName(s, s.allies[0]))));
  }
});

test("文は各段階 6 つ以上あり、仲間がいないときの文には {仲間} がない。系統の文は、その系統の仲間だけに出る", () => {
  for (const stage of [1, 2, 3]) {
    assert.ok(HUNGER_VOICES.ally[stage].length >= 6);
    assert.ok(HUNGER_VOICES.alone[stage].length >= 2);
    assert.ok(HUNGER_VOICES.alone[stage].every((l) => !l.includes(ALLY_SLOT)));
  }
  assert.ok(HUNGER_VOICES.recover.every((l) => !l.includes(ALLY_SLOT)));
  for (const id of Object.keys(HUNGER_VOICES.lineage)) assert.ok(LINEAGES.some((l) => l.id === id), id);
  const heard = (/** @type {string} */ species) => {
    let s = hungry(3);
    s.allies[0].species = species;
    let { memory } = stepMind(null, s);
    let out = "";
    for (let i = 0; i < 600; i++) { s = later(s, 3); const step = stepMind(memory, s); out += step.voice ?? ""; memory = step.memory; }
    return out;
  };
  assert.match(heard("tsuchikure"), /煮込めば、あるいは/);
  assert.doesNotMatch(heard("mokori"), /煮込めば/);
});

test("食べて 10% 以上に戻ると、我に返る文が 1 回だけ出る。途中から見ても段階は正しい", () => {
  const s = hungry(3);
  const loaded = stepMind(null, JSON.parse(JSON.stringify(s)));
  assert.deepEqual([loaded.stage, loaded.voice, loaded.rose], [2, null, false], "再開しただけでは騒がない");
  const back = stepMind(loaded.memory, later(s, 53));
  assert.ok(HUNGER_VOICES.recover.map(voiceLine).includes(back.voice ?? ""));
  assert.equal(back.stage, 0);
  assert.equal(stepMind(back.memory, later(s, 53, 2)).voice, null);
  assert.equal(stepMind(back.memory, later(s, 53, 40)).voice, null);
  assert.equal(stepMind(loaded.memory, { ...s, turn: -1 }).voice, null, "やり直しで戻った");
});

test("幻と反応は「誘惑」からで、落ち着いていないときは出ない。ときどき出て、いる仲間だけを選ぶ", () => {
  const run = (/** @type {number} */ satiety, /** @type {boolean} */ quiet, alone = false) => {
    let s = hungry(satiety);
    if (alone) s.allies = [];
    let { memory } = stepMind(null, s);
    const out = { phantoms: 0, reactions: 0 };
    for (let i = 0; i < 400; i++) {
      s = later(s, satiety);
      const step = stepMind(memory, s, quiet);
      if (step.phantom !== null) { out.phantoms++; assert.equal(step.phantom, 100); assert.equal(step.voice, null); }
      if (step.reaction) { out.reactions++; assert.ok(HUNGER_REACTIONS.includes(step.reaction.text)); assert.ok(step.voice); }
      memory = step.memory;
    }
    return out;
  };
  for (const n of [3, 0]) { const { phantoms, reactions } = run(n, true); assert.ok(phantoms > 20 && phantoms < 60 && reactions > 5 && reactions < 33, `${phantoms} ${reactions}`); }
  for (const args of /** @type {[number, boolean, boolean?][]} */ ([[7, true], [3, false], [3, true, true]])) assert.deepEqual(run(...args), { phantoms: 0, reactions: 0 });
});

/** 演出の係 @param {GameState} first @param {string} [quality] */
function mindKit(first, quality = "normal") {
  const view = { ...openView(), quality };
  /** @type {string[]} */
  const played = [];
  const kit = { state: first, view, played, see(/** @type {GameState} */ s) { kit.state = s; mind.update(); return view.mind; } };
  const mind = createHungerMind({ state: () => kit.state, view, busy: () => false, play: (name) => played.push(name) });
  mind.update();
  return kit;
}

test("敵が見えている間と窓が開いている間は幻が出ず、見えない敵なら出る", () => {
  const shows = (/** @type {string[]} */ rows, /** @type {object} */ open = {}) => {
    let s = hungry(3, rows);
    const kit = mindKit(s);
    Object.assign(kit.view, open);
    let n = 0;
    for (let i = 0; i < 60; i++) { s = later(s, 3); const m = kit.see(s); if (m.quiet && m.show) n++; }
    return n;
  };
  assert.equal(shows(FOE), 0);
  assert.equal(shows(CALM, { skillAim: 0 }), 0);
  assert.equal(shows(CALM, { mapOpen: true }), 0);
  assert.ok(shows(CALM) > 0);
  assert.ok(shows(HIDDEN) > 0);
  const s = hungry(3);
  const kit = mindKit(s);
  assert.equal(kit.see(s).quiet, true);
  kit.view.aiming = 0;
  assert.equal(kit.see(s).quiet, false, "同じ盤面でも、選び始めたら取りやめる");
});

test("音は、段階が上がったときに腹の音、限界では心の声と同じ回数だけ心音。警告と重ねず、OFF なら鳴らさない", () => {
  const s = hungry(8);
  const kit = mindKit(s);
  kit.see(later(s, 7));
  kit.see(later(s, 3, 2));
  assert.deepEqual(kit.played, ["hunger", "hunger"]);
  kit.see({ ...later(s, 0, 3), events: [{ kind: "hunger", level: "starving" }] });
  assert.deepEqual(kit.played, ["hunger", "hunger", "heartbeat"]);
  for (let i = 4; i <= 27; i++) kit.see(later(s, 0, i));
  assert.equal(kit.played.filter((n) => n === "heartbeat").length, 3);
  kit.see(later(s, 50, 28));
  assert.equal(kit.played.length, 5);
  const off = mindKit(s, "off");
  off.see(later(s, 7));
  assert.deepEqual([off.played, off.view.mind.voices.length], [[], 1], "OFF でも文は出る");
});

test("心の声は、大事な知らせより後回しになり、state のログには入らない", () => {
  const s = hungry(8);
  const kit = mindKit(s);
  const full = { ...later(s, 7), log: ["a", "b", "モコリを倒した！", "d", "e"], logged: 5 };
  const { voices } = kit.see(full);
  assert.equal(voices[0].at, 0, "欄がいっぱいのターンは、ふつうの行の上");
  assert.equal(logCount(full), 5);
  const rows = logRows(["x", "モコリを倒した！"], 2, [{ at: 12, turn: 3, text: "……" }], { dropped: 10, turn: 3 });
  assert.deepEqual(rows.map((r) => [r.text, r.fresh, r.voice ?? false]), [["x", true, false], ["モコリを倒した！", true, false], ["……", true, true]]);
  assert.deepEqual(latestRows(rows, 2).rows.map((r) => r.text), ["x", "モコリを倒した！"]);
  assert.deepEqual(latestRows(rows.slice(1), 2).rows.map((r) => r.text), ["モコリを倒した！", "……"]);
  assert.equal(logRows(["x"], 1, [{ at: 3, turn: 1, text: "古い" }], { dropped: 10, turn: 3 }).length, 1, "捨てた行と一緒に消える");
});

test("演出を見ても見なくても、同じシードと操作なら、冒険の結果と乱数の状態は同じ", () => {
  const freeze = (/** @type {any} */ v) => { if (v && typeof v === "object" && !Object.isFrozen(v)) { Object.freeze(v); Object.values(v).forEach(freeze); } return v; };
  const play = (/** @type {boolean} */ watch) => {
    let s = settle(createGame(11));
    s = { ...s, player: { ...s.player, satiety: 9 }, allies: fromAscii(CALM).allies.map((a) => ({ ...a, x: s.player.x, y: s.player.y + 1 })) };
    const kit = watch ? mindKit(s) : null;
    let voices = 0;
    const dirs = /** @type {const} */ (["e", "s", "w", "n", "se", "nw"]);
    for (let i = 0; i < 150 && s.status === "playing"; i++) {
      s = reduce(watch ? freeze(s) : s, i % 5 === 4 ? { type: "wait" } : { type: "move", dir: dirs[(i * 7) % 6] });
      s = settle(s);
      voices = Math.max(voices, kit?.see(s)?.voices.length ?? 0);
    }
    return { s, voices };
  };
  const [a, b] = [play(true), play(false)];
  assert.ok(a.voices > 1);
  assert.deepEqual(a.s, b.s);
});

test("幻は 0.4 秒だけ肉に見え、戻ってから震えて汗を出して終わる", () => {
  const show = { id: 5, text: null };
  const kinds = [0, P.wait, P.wait + P.meat - 1, P.wait + P.meat, P.wait + P.meat + P.sweat].map((ms) => { const f = mindFrame(show, ms); return f && typeof f === "object" ? f.kind : f; });
  assert.deepEqual(kinds, [null, "meat", "meat", "shiver", "done"]);
  assert.equal(P.meat, 400);
  assert.deepEqual(mindFrame({ id: 5, text: "！？" }, P.bubbleWait), { kind: "bubble", id: 5, text: "！？" });
});

test("にじみは段階ごとに濃くなり、軽量・動きを減らす・HP の危険では薄く止まり、OFF では出ない", () => {
  const how = { quality: "normal", reduced: false, danger: false };
  const [a, b, c, d] = [0, 1, 2, 3].map((n) => veilLook(n, how).opacity);
  assert.ok(a === 0 && b > 0 && c > b && d > c);
  for (const o of [{ quality: "light" }, { reduced: true }, { danger: true }]) assert.deepEqual(veilLook(3, { ...how, ...o }), { opacity: d * HUNGER_VEIL.dim, pulse: false });
  assert.equal(veilLook(3, { ...how, quality: "off" }).opacity, 0);
});

test("開発時は ?satiety= で満腹度を指定でき、記録には残さない", () => {
  const start = readStart("?satiety=7&seed=3");
  assert.equal(start.debug, true);
  assert.equal(start.newGame(3).player.satiety, 7);
  assert.equal(readStart("?satiety=999").newGame(3).player.satiety, SATIETY.max);
  assert.equal(readStart("").debug, false);
});
