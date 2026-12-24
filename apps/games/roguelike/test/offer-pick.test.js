// 仲間の申し出（GD 231 章）: Esc では閉じない、番号キーとボタンが同じ並び、出た直後の待ち、比較と合成からの戻り、途中セーブ。
import assert from "node:assert/strict";
import { afterEach, beforeEach, test } from "node:test";
import { reduce } from "../src/core/reduce.js";
import { isSavedGame } from "../src/core/save.js";
import { bossAllyId } from "../src/data/boss-allies.js";
import { FUSE } from "../src/data/fuse.js";
import { OPEN_GUARD_MS } from "../src/data/view.js";
import { createCommands } from "../src/input/commands.js";
import { offerChoices } from "../src/input/offer-pick.js";
import { createOpenGuard } from "../src/input/open-guard.js";
import { createInputRouter } from "../src/input/router.js";
import { createOfferDialog } from "../src/ui/offer.js";
import { ButtonEl, installDom, removeDom } from "./fake-dom.js";
import { fromAscii } from "./helpers.js";

/** @typedef {import("../src/core/reduce.js").GameState} GameState */

beforeEach(installDom);
afterEach(removeDom);

const ESC = { type: "close" }, ENTER = { type: "confirm" };
const slot = (/** @type {number} */ index) => ({ type: "slot", index });
const offerOf = (/** @type {string} */ species) => ({ species, level: 1, ivs: { hp: 8, atk: 8, def: 8, spd: 8, luk: 8 }, skills: [], shiny: false, x: 5, y: 1 });

/** 申し出が来ている @param {string} party 仲間 @param {string[]} [waiting] 続けて待っている申し出 @returns {GameState} */
function offered(party = "", waiting = []) {
  const s = fromAscii(["########", `#@${party.padEnd(5, ".")}#`, "#......#", "########"], { rooms: [{ x: 1, y: 1, w: 6, h: 2 }] });
  return { ...s, offer: offerOf("karatoge"), ...(waiting.length > 0 ? { offerQueue: waiting.map(offerOf) } : {}) };
}
const bossOffered = () => /** @type {GameState} */ ({ ...offered("M"), offer: null, status: "cleared", bossOffer: offerOf(bossAllyId("ooguro")) });

/** main.js と同じつなぎ方で、入力と申し出の窓を動かす @param {GameState} first */
function play(first) {
  let state = first, time = 0;
  const at = { holding: false, flashes: 0, paused: 0 };
  const view = /** @type {any} */ ({
    started: true, naming: null, help: null, pause: null, levelUp: null, levelAllot: null, foot: null, aiming: null, skillAim: null, equipPick: null, givePick: null, fuse: null, sheet: null, compare: null,
    soundOpen: false, dexOpen: false, mapOpen: false, inventoryOpen: false, alliesOpen: false, turning: false, facing: "e",
  });
  const dialog = createOfferDialog({ onAnswer: (choice) => commands.offerPick.choose(choice) });
  const redraw = () => {
    dialog.update(state, at.holding || Boolean(view.compare || view.fuse));
    commands.offerPick.update();
  };
  const ctx = /** @type {any} */ ({
    state: () => state, view, redraw, select() {}, closeMenus() {}, clicks: { stop: () => false }, order: { active: () => false }, expeditions: { isOpen: () => false }, closeCheer: () => false, closeSign: () => false,
    dispatch(/** @type {any} */ a) { const next = reduce(state, a); if (next !== state) { state = next; redraw(); } },
    screen: { holding: () => at.holding, dexBack: () => false, menu: { isOpen: () => false }, popup: { isOpen: () => false } }, pause: { open: () => { at.paused++; } },
    guard: createOpenGuard(() => time), holding: () => at.holding, flashOffer: () => { at.flashes++; }, openGuide(/** @type {number | null} */ page) { view.help = page; redraw(); },
  });
  const commands = ctx.commands = createCommands(ctx);
  const route = createInputRouter(ctx);
  const root = /** @type {any} */ (dialog.element);
  redraw();
  return {
    at, view, commands, redraw, state: () => state, input: (/** @type {any} */ i) => route(i), wait: () => { time += OPEN_GUARD_MS; },
    shown: () => root.style.display === "flex", buttons: () => /** @type {ButtonEl[]} */ (root.querySelectorAll()), labels: () => root.querySelectorAll().map((/** @type {any} */ b) => b.textContent),
  };
}

test("Esc では申し出が残り、state もターンも変わらず、メニューも開かない。枠だけ光る。大ボスも同じ", () => {
  for (const s of [offered("M"), bossOffered()]) {
    const g = play(s);
    g.input(ESC);
    g.wait();
    g.input(ESC);
    assert.equal(g.state(), s);
    assert.deepEqual([g.shown(), g.view.pause, g.at.paused, g.at.flashes], [true, null, 0, 2]);
  }
});

test("番号キーは、出ているボタンと同じ順。合成が出るとき・出ないとき・満員・大ボス", () => {
  const maxed = offered("M");
  maxed.allies[0].fuse = FUSE.max;
  const cases = /** @type {[GameState, string[]][]} */ ([
    [offered("M"), ["accept", "fuse", "decline"]], [offered(), ["accept", "decline"]], [maxed, ["accept", "decline"]],
    [offered("MUK"), ["replace", "fuse", "decline"]], [bossOffered(), ["accept", "decline"]],
  ]);
  const words = /** @type {Record<string, string>} */ ({ accept: "加える", replace: "入れ替える", fuse: "合成する", decline: "断る" });
  for (const [s, choices] of cases) {
    assert.deepEqual(offerChoices(s), choices);
    const labels = play(s).labels();
    assert.equal(labels.length, choices.length);
    choices.forEach((c, i) => assert.ok(labels[i].startsWith(`${i + 1}. ${words[c]}`), labels[i]));
    assert.ok(!labels.join().includes("Esc"));
    choices.forEach((_, i) => {
      const [byKey, byButton] = [play(s), play(s)];
      byKey.wait();
      byButton.wait();
      byKey.input(slot(i));
      byButton.buttons()[i].click();
      assert.deepEqual([byKey.state(), byKey.view.compare, byKey.view.fuse], [byButton.state(), byButton.view.compare, byButton.view.fuse]);
      assert.ok(byKey.state() !== s || byKey.view.compare || byKey.view.fuse, `${choices[i]} が選べる`);
    });
    const none = play(s);
    none.wait();
    none.input(slot(choices.length));
    assert.deepEqual([none.state(), none.shown()], [s, true], "ない番号では何も起きない");
  }
  const g = play(offered("M"));
  g.wait();
  g.input(ENTER);
  assert.deepEqual([g.state().offer, g.state().allies.length], [null, 2], "Enter は今までどおり加える");
});

test("断ると申し出が消えて次の行動ができ、待っている申し出があればそれが出る", () => {
  const g = play(offered("", ["mokori"]));
  g.wait();
  g.input(slot(1));
  assert.deepEqual([g.state().offer?.species, g.shown()], ["mokori", true]);
  g.wait();
  g.input(slot(1));
  assert.deepEqual([g.state().offer, g.shown(), g.state().allies.length], [null, false, 0]);
  const turn = g.state().turn;
  g.input({ type: "wait" });
  assert.equal(g.state().turn, turn + 1);
});

test("満員のとき、比較と合成の画面から Esc で戻ると申し出が残っている", () => {
  const s = offered("MUK");
  const g = play(s);
  g.wait();
  g.input(slot(0));
  assert.deepEqual([g.view.compare, g.shown()], [{ open: true }, false]);
  g.commands.handleUi({ type: "pick", id: s.allies[0].id });
  assert.ok(g.view.fuse?.plan);
  g.input(ESC);
  g.input(ESC);
  assert.deepEqual([g.view.fuse, g.view.compare, g.shown(), g.state()], [null, null, true, s]);
  g.wait();
  g.input(slot(1));
  g.input(slot(0));
  assert.ok(g.view.fuse?.plan);
  g.input(ESC);
  g.input(ESC);
  assert.deepEqual([g.view.fuse, g.shown(), g.state(), g.at.flashes], [null, true, s, 0]);
  g.wait();
  g.input(slot(0));
  g.commands.handleUi({ type: "giveUp" });
  assert.deepEqual([g.state().offer, g.state().allies.length], [null, 3], "この子をあきらめる");
});

test("出た直後はキーでもボタンでも選ばれず、時間がたてば選べる。続けて出た申し出でも同じ", () => {
  const g = play(offered("M", ["karatoge"])); // 同じ種族が続いても、新しい申し出とみなす
  /** @param {string} name */
  const locked = (name) => {
    const before = g.state();
    for (let i = 0; i < 3; i++) { g.input(slot(i)); g.buttons()[i].click(); }
    g.input(ENTER);
    assert.deepEqual([g.state() === before, g.view.fuse, g.view.compare], [true, null, null], name);
  };
  locked("最初");
  g.wait();
  g.buttons()[2].click();
  assert.equal(g.state().offerQueue?.length ?? 0, 0);
  locked("続けて出た");
  g.wait();
  g.input(slot(2));
  assert.equal(g.state().offer, null);
});

test("大ボスは、倒した演出が終わって出たときから数える。それまでのキーは何もしない", () => {
  const s = bossOffered();
  const g = play(s);
  g.at.holding = true;
  g.redraw();
  g.wait();
  g.input(ENTER);
  g.input(ESC);
  assert.deepEqual([g.state(), g.at.flashes], [s, 0]);
  g.at.holding = false;
  g.redraw();
  g.input(ENTER);
  g.buttons()[0].click();
  assert.equal(g.state(), s, "出た直後");
  g.wait();
  g.input(ENTER);
  assert.deepEqual([g.state().bossOffer, Boolean(g.state().bossMate)], [null, true]);
});

test("「仲間と記録」・設定・遊び方は申し出の上に開け、Esc で閉じると申し出に戻る", () => {
  for (const [type, open] of /** @type {[string, (v: any) => boolean][]} */ ([["dex", (v) => v.titleMenu === "hub"], ["sound", (v) => v.soundOpen], ["help", (v) => v.help !== null]])) {
    const s = offered("M");
    const g = play(s);
    g.input({ type });
    assert.ok(open(g.view), type);
    g.input(ESC);
    assert.deepEqual([open(g.view), g.state(), g.commands.offerPick.front(), g.at.flashes], [false, s, true, 0], type);
  }
});

test("申し出の途中で保存して読み込んでも残り、選んで先へ進める", () => {
  const saved = JSON.parse(JSON.stringify(offered("M", ["mokori"])));
  assert.ok(isSavedGame(saved));
  const g = play(saved);
  g.input(ESC);
  assert.equal(g.state().offer?.species, "karatoge");
  for (const left of ["mokori", undefined]) {
    g.wait();
    g.input(slot(2));
    assert.equal(g.state().offer?.species, left);
  }
  g.input({ type: "wait" });
  assert.equal(g.state().turn, 1);
});

test("階段の確認は、今までどおり Esc で閉じる", () => {
  const g = play({ ...offered("M"), offer: null, stairsPrompt: true });
  g.input(ESC);
  assert.deepEqual([g.state().stairsPrompt, g.at.paused, g.at.flashes], [false, 0, 0]);
});
