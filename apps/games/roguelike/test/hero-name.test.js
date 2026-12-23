// 主人公の名前と HP バー（GD 58 章）: 名前の整え方、ログ・保存・記録での使われ方、タイトルから始めるまでの流れ。
import { test } from "node:test";
import assert from "node:assert/strict";
import { createGame, reduce } from "../src/core/reduce.js";
import { cleanHeroName, heroName, withHeroName } from "../src/core/hero-name.js";
import { hurtParty } from "../src/core/actions.js";
import { isSavedGame } from "../src/core/save.js";
import { isHighScoreList, scoreEntry } from "../src/core/highscores.js";
import { createHeroNameStore, createTitle } from "../src/input/title.js";
import { expForNext } from "../src/core/progress.js";
import { LEVEL } from "../src/data/rules.js";
import { expPercent, hpBar } from "../src/ui/status-bar.js";
import { playerSheet } from "../src/ui/sheet-text.js";
import { HERO_NAME } from "../src/data/hero-name.js";
import { HP_DANGER_RATIO, TEXT } from "../src/data/view.js";

test("名前は前後の空白・制御文字・キーの案内の印を除き、決まった文字数で切る", () => {
  assert.equal(cleanHeroName("  ギン　\n"), "ギン");
  assert.equal(cleanHeroName("{Enter|x}"), "Enter x");
  assert.equal(cleanHeroName(" 　 "), "");
  assert.equal([...cleanHeroName("🐉".repeat(20))].length, HERO_NAME.max);
});

test("決めた名前でログとステータス画面に出て、行動しても消えない。空なら「あなた」", () => {
  const plain = createGame(3);
  assert.equal(heroName(withHeroName(plain, " ")), "あなた");
  assert.equal("name" in withHeroName(withHeroName(plain, "ギン"), "").player, false);
  const s = reduce(withHeroName(plain, "ギン"), { type: "wait" });
  assert.equal(heroName(s), "ギン");
  assert.equal(playerSheet(s).title, "ギン");
  const draft = structuredClone(s);
  hurtParty(draft, draft.player, 9999);
  assert.equal(draft.log.at(-1), "ギンは力尽きた……");
});

test("名前は途中セーブとハイスコアに残り、名前のない前の記録も読める", () => {
  const plain = createGame(3);
  const s = withHeroName(plain, "ギン");
  assert.ok(isSavedGame(plain) && isSavedGame(JSON.parse(JSON.stringify(s))));
  for (const name of [1, "", "あ".repeat(99)]) assert.equal(isSavedGame({ ...s, player: { ...s.player, name } }), false);
  const [named, old] = [scoreEntry(s, 60), scoreEntry(plain, 60)];
  assert.ok(isHighScoreList([named, old]) && !isHighScoreList([{ ...old, name: 1 }]));
  assert.match(TEXT.highScoreRow(0, named), /ギン$/);
  assert.doesNotMatch(TEXT.highScoreRow(0, old), /undefined|あなた/);
});

/** @param {boolean} resumable */
const setup = (resumable) => {
  let state = createGame(1);
  /** @type {string[]} */
  const calls = [];
  /** @type {Map<string, string>} */
  const kept = new Map();
  const names = createHeroNameStore({ getItem: (k) => kept.get(k) ?? null, setItem: (k, v) => { kept.set(k, v); } });
  /** @type {import("../src/input/title.js").TitleView} */
  const view = { started: false, resumable, naming: null, heroName: null, lastRank: 0, facing: "s" };
  const title = createTitle({
    view, names, state: () => state, setState: (s) => { state = s; }, fresh: () => createGame(2),
    discard: () => calls.push("discard"), keep: () => calls.push("keep"), onBegin: (resumed) => calls.push(`begin ${resumed}`), redraw: () => {},
  });
  return { title, view, calls, names, state: () => state };
};

test("名前を聞くのは初めての冒険だけで、次からは同じ名前ですぐ始まる", () => {
  const g = setup(false);
  g.title.confirm();
  assert.deepEqual([g.view.naming, g.view.started], ["first", false]);
  g.title.name(null);
  assert.deepEqual([g.view.naming, g.view.started], [null, false]);
  g.title.confirm();
  g.title.name(" ギン ");
  assert.deepEqual([g.view.naming, g.view.started, heroName(g.state()), g.state().seed, g.names.load()], [null, true, "ギン", 1, "ギン"], "シードは変えない");
  g.title.confirm(); // 終了画面 → タイトル
  assert.equal(g.view.started, false);
  g.title.confirm();
  assert.deepEqual([g.view.naming, g.view.started, heroName(g.state())], [null, true, "ギン"]);
  assert.deepEqual(g.calls, ["begin false", "begin false"]);
});

test("空のまま決めても次からは聞かない。続きからも聞かない", () => {
  const g = setup(true);
  g.title.restart();
  g.title.name(null);
  assert.deepEqual([g.calls, g.view.resumable, g.state().seed], [[], true, 1], "戻れば続きが残る");
  g.title.restart();
  g.title.name("");
  assert.deepEqual([g.calls, g.view.titleMenu, g.state().seed], [[], "restart", 1], "すぐ始まるので、続きが消えることを確かめる");
  g.title.startOver();
  assert.deepEqual([g.calls, g.state().seed, heroName(g.state()), g.names.load()], [["discard", "begin false"], 2, "あなた", ""]);
  g.title.confirm();
  g.title.confirm();
  assert.deepEqual([g.view.naming, g.view.started], [null, true]);
  const go = setup(true);
  go.title.confirm();
  assert.deepEqual([go.view.started, go.view.naming, go.calls], [true, null, ["begin true"]]);
});

test("設定から名前を変えると、途中の冒険の名前も変わって保存され、冒険はやり直しにならない", () => {
  const g = setup(true);
  g.title.confirm();
  g.title.rename();
  assert.equal(g.view.naming, "rename");
  g.title.name("ハク");
  assert.deepEqual([g.view.naming, g.view.started, heroName(g.state()), g.state().seed, g.state().events, g.names.load()], [null, true, "ハク", 1, [], "ハク"]);
  g.title.rename();
  g.title.name(null);
  assert.equal(g.view.heroName, "ハク");
  assert.deepEqual(g.calls, ["begin true", "keep"]);
  const before = setup(false); // タイトルで先に決めておく: 始めるときに聞かない
  before.title.rename();
  before.title.name("ハク");
  assert.deepEqual([before.view.started, before.calls], [false, []]);
  before.title.confirm();
  assert.equal(heroName(before.state()), "ハク");
});

test("HP バーは割合に合わせて縮み、生きている間は 0 にならず、少ないと危険色", () => {
  assert.deepEqual(hpBar(30, 30), { percent: 100, danger: false });
  assert.deepEqual(hpBar(15, 30), { percent: 50, danger: false });
  assert.equal(hpBar(1, 999).percent, 1);
  assert.deepEqual(hpBar(0, 30), { percent: 0, danger: true });
  assert.equal(hpBar(HP_DANGER_RATIO * 100, 100).danger, true);
});

test("EXP のメーター: 今の Lv になったところが 0、次の Lv で満タン。最大 Lv はいつも満タン", () => {
  assert.equal(expPercent(1, 0), 0);
  assert.equal(expPercent(3, expForNext(2)), 0);
  assert.equal(expPercent(3, (expForNext(2) + expForNext(3)) / 2), 50);
  assert.ok(expPercent(3, expForNext(3) - 1) < 100);
  assert.equal(expPercent(LEVEL.maxLevel, expForNext(LEVEL.maxLevel)), 100);
});

test("セーブしてタイトルへ: 保存して戻り、そのまま続きから始められる。終わった冒険では何もしない（GD 90 章）", () => {
  const g = setup(true);
  g.title.leave();
  assert.deepEqual(g.calls, [], "タイトルでは何もしない");
  g.title.confirm();
  const before = g.state();
  g.title.leave();
  assert.deepEqual([g.view.started, g.view.resumable, g.state()], [false, true, { ...before, events: [] }]);
  g.title.confirm();
  assert.deepEqual([g.view.started, g.state().seed, g.state().turn], [true, before.seed, before.turn]);
  assert.deepEqual(g.calls, ["begin true", "keep", "begin true"]);
  g.state().status = "dead";
  g.title.leave();
  assert.equal(g.view.started, true);
});
