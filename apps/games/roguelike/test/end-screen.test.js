// 終了画面と「今回獲得した実績」、冒険の記録（GD 261 章）。見え方の実寸はブラウザで確認する
import { after, before, test } from "node:test";
import assert from "node:assert/strict";
import { finalParty } from "../src/core/final-party.js";
import { END_TEXT, RUN_TEXT } from "../src/data/ending.js";
import { EXPEDITION_TEXT } from "../src/data/expeditions.js";
import { createEnding } from "../src/input/ending.js";
import { createInputRouter } from "../src/input/router.js";
import { ignoreHeldEscape } from "../src/input/pause.js";
import { createScreens } from "../src/ui/screens.js";
import { recordList, runDetails, runHeading, runRecords, scoreList } from "../src/ui/records.js";
import { El, installDom, removeDom, seen } from "./fake-dom.js";
import { fromAscii } from "./helpers.js";

const globals = /** @type {any} */ (globalThis), kept = globals.ResizeObserver;
before(() => { installDom(); globals.ResizeObserver = class { observe() {} disconnect() {} }; globals.matchMedia = () => ({ matches: true, addEventListener() {} }); });
after(() => { removeDom(); globals.ResizeObserver = kept; });

/** @typedef {import("../src/core/reduce.js").GameState} GameState */
const base = () => /** @type {GameState} */ ({ ...fromAscii(["#######", "#@MU..#", "#.....#", "#######"]), adventureId: "run-1", turn: 100 });
/** 生き残り 1 体と、倒れた 1 体 @param {Partial<GameState>} more @returns {GameState} */
function over(more) {
  const s = base(), [gone, left] = s.allies;
  return { ...s, allies: [left], lost: [{ ...gone, down: { floor: s.floor, turn: 95, boss: false } }], ...more };
}
const rowNotes = [{ name: "初踏破", reward: null }];

/** 本物の振り分け・終わりの係・画面をつなぐ @param {GameState} state @param {{ summary?: boolean, canRegister?: boolean }} [options] */
function play(state, { summary = true, canRegister = false } = {}) {
  const log = /** @type {string[]} */ ([]);
  const view = /** @type {any} */ ({ started: true, retry: false, runTime: null, highScores: [], lastRank: -1, soundOpen: false, dexOpen: false, titleMenu: null, help: null, naming: null, pause: null, mapOpen: false, achievementSummary: null });
  let asked = false;
  const ending = createEnding({ view, state: () => state, setState: (s) => { state = s; log.push("やり直し"); }, save() {}, redraw: () => draw(), clock: { seconds: () => null, finish: () => null }, scores: null });
  const handlers = { onConfirm: () => route({ type: "confirm" }), onRetry: () => ending.retry(), onGiveUp: () => ending.giveUp(), onExpedition: () => { log.push("選ぶ画面"); }, titles: () => ({ owned: [], worn: null, missing: 0 }), onWear() {} };
  const screens = createScreens(/** @type {any} */ (handlers));
  const progress = () => /** @type {any} */ ({ panel: null, current: null, clearNotice: "", canRegister: canRegister && !asked });
  const draw = () => { if (view.started && state.status !== "playing") screens.update(state, view, false, progress()); };
  const route = createInputRouter(/** @type {any} */ ({ view, state: () => state, ending, title: { confirm: () => { log.push("タイトル"); view.started = false; } }, clicks: { stop: () => false }, select() {}, redraw: draw, screen: { holding: () => false, summaryMove: screens.summaryMove }, pause: { input() {} },
    expeditions: { isOpen: () => false, askRegistration: () => { if (!canRegister || asked) return false; asked = true; log.push("選ぶ画面"); draw(); return true; } } }));
  ending.ended();
  if (summary && !view.retry) view.achievementSummary = rowNotes;
  draw();
  const element = /** @type {El} */ (/** @type {any} */ (screens.element));
  const [end, prizes] = element.children;
  const button = (/** @type {string} */ text) => { const b = element.querySelectorAll().find((x) => x.textContent.includes(text)); assert.ok(b, text); return b; };
  return { log, view, element, end, prizes, route, button, state: () => state, text: () => seen(end.textContent) };
}

test("Enter・進むボタン・枠の外・窓の余白のどれでも、1 回で 1 画面だけ進む", () => {
  for (const [name, go] of /** @type {[string, (p: ReturnType<typeof play>, step: number) => void][]} */ ([
    ["Enter", (p) => p.route({ type: "confirm" })],
    ["ボタン", (p, step) => p.button(step === 0 ? "今回獲得した実績へ" : "トップへ戻る").click()],
    ["枠の外", (p) => p.element.click()],
    ["余白", (p, step) => (step === 0 ? p.end : p.prizes).click()],
  ])) {
    const p = play(over({ status: "dead" }));
    go(p, 0);
    assert.deepEqual([p.view.achievementSummaryOpen, p.log, p.end.style.display, p.prizes.style.display], [true, [], "none", "flex"], name);
    go(p, 1);
    assert.deepEqual(p.log, ["タイトル"], name);
    const direct = play(over({ status: "cleared" }), { summary: false });
    if (name === "ボタン") direct.button("タイトルへ").click(); else go(direct, 0);
    assert.deepEqual(direct.log, ["タイトル"], name);
  }
});

test("押しっぱなしの Enter は、冒険中でなければ 1 回だけ数える", () => {
  /** @type {(e: any) => void} */
  let on = () => {};
  let playing = false;
  ignoreHeldEscape(/** @type {any} */ ({ addEventListener: (/** @type {string} */ _, /** @type {(e: any) => void} */ run) => { on = run; } }), () => playing);
  const stopped = (/** @type {string} */ code, /** @type {boolean} */ repeat) => { let hit = false; on({ code, repeat, preventDefault() {}, stopImmediatePropagation() { hit = true; } }); return hit; };
  assert.deepEqual([stopped("Enter", false), stopped("Enter", true), stopped("NumpadEnter", true), stopped("KeyW", true)], [false, true, true, false]);
  playing = true;
  assert.deepEqual([stopped("Enter", true), stopped("Escape", true)], [false, true]);
});

test("連れて帰る仲間を選んでいなければ、帰る前に選ぶ画面を開く。そのボタンだけが決めるボタンになる", () => {
  const p = play(over({ status: "cleared" }), { canRegister: true });
  const kind = (/** @type {string} */ text) => /** @type {any} */ (p.button(text)).className;
  assert.match(kind(EXPEDITION_TEXT.register), /btn-decide/);
  assert.match(kind("今回獲得した実績へ"), /btn-normal/);
  p.element.click();
  assert.deepEqual([p.log, Boolean(p.view.achievementSummaryOpen)], [["選ぶ画面"], false]);
  assert.match(kind("今回獲得した実績へ"), /btn-decide/);
  p.element.click();
  assert.equal(p.view.achievementSummaryOpen, true);
});

test("やり直しを選ぶ間は、枠の外や余白を押しても何も起きない。戻る先と 1 度だけの説明が、離れた 2 つのボタンの間に出る", () => {
  const { checkpoint: _, ...kept } = base();
  const dead = over({ status: "dead", checkpoint: { ...kept, turn: 77 } });
  const p = play(dead);
  p.element.click();
  p.end.click();
  assert.deepEqual([p.view.retry, p.log], [true, []]);
  const foot = p.button("やり直さずに終わる").parent;
  assert.deepEqual(foot?.children.map((c) => /** @type {any} */ (c).className), ["btn btn-decide", "end-retry", "btn btn-danger"]);
  assert.match(seen(foot?.textContent), /1F・Lv 1・ターン 77.*1 度だけ/);
  assert.match(p.text(), /最終パーティー/);
  assert.doesNotMatch(p.text(), /ハイスコア/);
  p.button("最後に触れた").click();
  assert.deepEqual([p.log, p.state().status], [["やり直し"], "playing"]);
  const q = play(dead);
  q.button("やり直さずに終わる").click();
  assert.equal(q.view.retry, false);
  assert.match(q.text(), /ハイスコア/);
  assert.deepEqual(q.log, []);
});

test("中身: 主人公・生き残り・倒れた仲間のカード。倒れた仲間には札が付く。仲間が 0 体でも、時間がなくても落ちない", () => {
  const p = play(over({ status: "dead" }));
  const cards = p.end.all().filter((e) => /** @type {any} */ (e).className === "end-card");
  assert.deepEqual(cards.map((c) => c.dataset.fallen !== undefined), [false, false, true]);
  assert.ok(seen(cards[2].textContent).includes(END_TEXT.fallen));
  assert.doesNotMatch(p.text(), /ダンジョン時間|飲み込まれていた/);
  assert.match(play(over({ status: "dead", allies: [], lost: [] })).text(), /ゲームオーバー/);
});

test("飲み込まれていた仲間は、終了画面と冒険の記録の両方で札が付き、絵の色は落とさない", () => {
  const s = over({ status: "dead", monsters: fromAscii(["####", "#@m#", "####"]).monsters });
  s.monsters[0].swallowed = { ally: s.allies[0], turns: 2 };
  s.allies = [];
  const lost = { run: "dead", at: 2000, floor: 2, level: 4, turns: 500, time: 9, score: 120, seed: 5, final: finalParty(s) };
  for (const root of [play(s).end, .../** @type {El[]} */ (/** @type {any} */ (runDetails({ won: false, record: lost }))).slice(0, 1)]) {
    const cards = root.all().filter((e) => /** @type {any} */ (e).className === "end-card");
    assert.deepEqual(cards.map((c) => [seen(c.textContent).includes("飲み込まれていた"), c.dataset.fallen !== undefined]), [[false, false], [true, false], [false, true]]);
  }
});

const score = { score: 300, floor: 3, level: 4, kills: 2, recruits: 1, cleared: false, seed: 31 };
test("今回の記録の印は、その順位の行だけに付く。入賞していなければ、どこにも付かない", () => {
  const marks = (/** @type {number} */ rank, n = 3) => /** @type {any} */ (scoreList(Array(n).fill(score), rank)).children.map((/** @type {El} */ r) => [r.dataset.now !== undefined, r.textContent.includes(END_TEXT.now)]);
  const no = [false, false], yes = [true, true];
  assert.deepEqual([marks(1), marks(-1), marks(0, 0)], [[no, yes, no], [no, no, no], [no]]);
});

test("冒険の記録: クリアとゲームオーバーを新しい順に並べ、カードは開いたときに 1 回だけ作る。前のクリア記録は、あるものだけ出す", () => {
  const final = finalParty(over({ status: "dead" }));
  const old = { run: "old", at: 1000, boss: "ooguro", level: 9, turns: 3000, time: null, seed: 3, party: [{ name: "モコリ", equipment: ["dagger"] }], equipment: [] };
  const won = { ...old, run: "new", at: 3000, final };
  const lost = { run: "dead", at: 2000, floor: 2, level: 4, turns: 500, time: 9, score: 120, seed: 5, final };
  assert.deepEqual(runRecords([won, old], [lost]).map((r) => r.record.run), ["new", "dead", "old"]);
  assert.deepEqual(runHeading({ won: false, record: lost }).filter((_, i) => i !== 1), [RUN_TEXT.lost, "通常ダンジョン", "2F", "Lv 4"]);
  const items = /** @type {El[]} */ (/** @type {any} */ (recordList([], [won, old], [lost], /** @type {any} */ ({ bosses: {} }))));
  const [first, , last] = items.filter((e) => /** @type {any} */ (e).className === "run-entry");
  const cards = () => first.all().filter((e) => /** @type {any} */ (e).className === "end-card").length;
  assert.equal(cards(), 0);
  Object.assign(first, { open: true });
  for (let i = 0; i < 2; i++) first.handlers.toggle[0]({});
  assert.equal(cards(), 3);
  assert.equal(last.all().filter((e) => /** @type {any} */ (e).className === "run-party").length, 0);
  const text = runDetails({ won: true, record: old }).map((e) => seen(e.textContent)).join("\n");
  assert.match(text, /モコリ/);
  assert.doesNotMatch(text, /最後の戦い|ランク/);
});
