// 主人公が名乗る称号（GD 221 章）: 選び方・保存・壊れた保存・バナーと一覧の中身。
import { test } from "node:test";
import assert from "node:assert/strict";
import { ACHIEVEMENTS, ACHIEVEMENT_STORE } from "../src/data/achievements.js";
import { ACHIEVEMENT_CHEER } from "../src/data/achievement-look.js";
import { TITLE_BADGE, WEAR_BUTTON } from "../src/data/hero-title.js";
import { createAchievements, createAchievementStore } from "../src/input/achievements.js";
import { createExpeditionFlow, createExpeditionStore } from "../src/input/expeditions.js";
import { createTitleList, titleRows } from "../src/ui/title-list.js";
import { cheerRow, runAchievementSummary } from "../src/ui/achievements.js";
import { NO_CHEER, addCheers, cheerPending, lastCheer, stepCheers } from "../src/ui/achievement-queue.js";
import { playerSheet } from "../src/ui/sheet-text.js";
import { reduce } from "../src/core/reduce.js";
import { installDom, removeDom } from "./fake-dom.js";
import { fromAscii } from "./helpers.js";

const none = { cleared: false, topAlly: false, topTeam: false, nushi: 0, fuse: 0, heroMax: false, allyMax: false };
const titled = ACHIEVEMENTS.filter((a) => a.heroTitle);
/** @param {unknown} saved 保存されている達成状態 */
function memory(saved) {
  const data = new Map([[ACHIEVEMENT_STORE.key, JSON.stringify({ v: ACHIEVEMENT_STORE.version, data: saved })]]);
  return { getItem: (/** @type {string} */ key) => data.get(key) ?? null, setItem: (/** @type {string} */ key, /** @type {string} */ value) => data.set(key, value) };
}
/** @param {ReturnType<typeof memory>} storage */
const open = (storage, enabled = true) => createAchievements({ store: createAchievementStore(storage), records: none, enabled });
const room = () => fromAscii(["######", "#@M..#", "######"]);
/** @param {ReturnType<typeof open>} flow */
const shown = (flow) => flow.equip(room()).heroTitle;

test("手に入れた称号と「称号なし」だけを名乗れ、読み込み直しても残る", () => {
  const storage = memory({ done: ["firstRecruit", "secondFloor"] });
  assert.equal(shown(open(storage)), "探索者", "選んでいなければ、定義順で最後のもの");
  const flow = open(storage);
  for (const id of ["heroMax", "firstClear", "unknown", ""]) assert.equal(flow.wear(id), false, id);
  assert.equal(shown(open(storage)), "探索者", "断られたら何も変わらない");
  assert.equal(flow.wear("firstRecruit"), true);
  assert.deepEqual([shown(flow), shown(open(storage))], ["見習いテイマー", "見習いテイマー"]);
  assert.equal(flow.wear(null), true);
  assert.deepEqual([shown(flow), shown(open(storage)), open(storage).titles().worn], [undefined, undefined, null]);
  assert.equal(open(storage, false).wear("firstRecruit"), false, "開発用の冒険では変えない");
});

test("一度も選んでいなければ新しい称号に替わり、一度選んだあとは替わらない", () => {
  const joined = { ...room(), events: /** @type {any} */ ([{ kind: "floor", floor: 2 }]) };
  assert.equal(open(memory({ done: ["firstRecruit"] })).check(joined).heroTitle, "探索者");
  for (const [id, title] of /** @type {const} */ ([["firstRecruit", "見習いテイマー"], [null, undefined]])) {
    const storage = memory({ done: ["firstRecruit"] }), flow = open(storage);
    flow.wear(id);
    const next = flow.check(joined);
    assert.ok(flow.done().includes("secondFloor"));
    assert.deepEqual([next.heroTitle, shown(open(storage))], [title, title]);
  }
});

test("名乗っても称号だけが変わり、ターンと、そのあとの冒険の結果は変わらない", () => {
  const flow = open(memory({ done: ["firstRecruit", "secondFloor"] })), before = flow.equip(room());
  assert.equal(flow.titled(before), before, "名乗らなければ同じ state");
  flow.wear("firstRecruit");
  const after = flow.titled(before);
  assert.deepEqual({ ...after, heroTitle: before.heroTitle }, before);
  assert.equal(after.heroTitle, "見習いテイマー");
  const [a, b] = [before, after].map((s) => reduce(s, { type: "wait" }));
  assert.deepEqual({ ...b, heroTitle: a.heroTitle }, a);
});

test("称号の情報がない・壊れている・存在しない称号の保存でも、達成を失わず今までの付き方になる", () => {
  for (const extra of [{}, { title: "unknown" }, { title: "heroMax" }, { title: 3 }, { title: ["firstRecruit"] }, { title: {} }]) {
    const flow = open(memory({ done: ["firstRecruit", "secondFloor"], ...extra }));
    assert.deepEqual([flow.done(), shown(flow)], [["firstRecruit", "secondFloor"], "探索者"], JSON.stringify(extra));
  }
  assert.equal(shown(open(memory({ done: [], title: "firstRecruit" }))), undefined);
  assert.equal(shown(open(memory({ done: ["gone"], title: null }))), undefined);
});

test("一覧は手に入れた称号と「称号なし」だけで、まだのものは数だけ。名乗っている 1 つに印が付く", () => {
  const flow = open(memory({ done: ["firstRecruit", "secondFloor"] }));
  assert.deepEqual(titleRows(flow.titles()), [{ id: "firstRecruit", title: "見習いテイマー", worn: false }, { id: "secondFloor", title: "探索者", worn: true }, { id: null, title: null, worn: false }]);
  assert.equal(flow.titles().missing, titled.length - 2);
  flow.wear(null);
  assert.deepEqual(titleRows(flow.titles()).filter((r) => r.worn).map((r) => r.id), [null]);
});

test("称号のある達成だけ、バナーと「今回獲得した実績」に称号が付く。名乗ったあとは短く出して閉じる", () => {
  for (const a of ACHIEVEMENTS) {
    assert.deepEqual(cheerRow(a.id)?.title, a.heroTitle ? { id: a.id, title: a.heroTitle } : undefined, a.id);
    assert.deepEqual(runAchievementSummary([a.id])?.[0].title, cheerRow(a.id)?.title);
  }
  const { wornMs } = ACHIEVEMENT_CHEER, view = { blocked: false, ended: false };
  let s = lastCheer(stepCheers(addCheers(NO_CHEER, ["a"]), view, 100), wornMs);
  assert.ok(cheerPending(s));
  s = stepCheers(s, view, wornMs);
  assert.equal(cheerPending(s), false);
  assert.deepEqual(lastCheer(NO_CHEER, wornMs), NO_CHEER);
});

test("称号の一覧は実績画面からだけ開き、選んで名乗れて、閉じると実績画面に戻る", () => {
  const flow = createExpeditionFlow({ store: createExpeditionStore({ getItem: () => null, setItem() {} }), state: room, redraw() {}, enabled: true });
  const kind = () => flow.view().panel?.kind;
  flow.openTitles();
  assert.equal(kind(), undefined, "実績画面からだけ");
  flow.open("achievements"); flow.openTitles();
  assert.equal(kind(), "titles");
  const storage = memory({ done: ["firstRecruit", "secondFloor"] }), titles = open(storage);
  installDom();
  try {
    const rows = createTitleList(titles.titles(), titles.wear, () => {}).elements.filter((el) => el.dataset.heroTitle !== undefined);
    rows[0].click();
  } finally { removeDom(); }
  assert.equal(shown(open(storage)), "見習いテイマー", "選んだ称号が保存される");
  assert.equal(kind(), "titles", "選んでも一覧のまま");
  flow.close();
  assert.equal(kind(), "achievements");
  flow.close();
  assert.equal(kind(), undefined);
});

test("前からの保存データの称号は、読み込んでもそのまま残る", () => {
  for (const [title, name] of /** @type {const} */ ([["firstRecruit", "見習いテイマー"], [null, undefined]])) {
    const data = { done: ["firstRecruit", "secondFloor"], off: [], title }, storage = memory(data);
    const before = storage.getItem(ACHIEVEMENT_STORE.key);
    assert.equal(shown(open(storage)), name);
    assert.deepEqual(JSON.parse(storage.getItem(ACHIEVEMENT_STORE.key) ?? "").data.title, JSON.parse(before ?? "").data.title);
  }
});

test("ステータス画面の見出しは名前と称号を分けて持つ", () => {
  const sheet = playerSheet({ ...room(), heroTitle: "探索者" });
  assert.deepEqual([sheet.title, sheet.heroTitle, playerSheet(room()).heroTitle], ["あなた", "探索者", null]);
});

test("札の文字は背景とのコントラスト比 4.5:1 以上。名乗るボタンは指で押せる大きさ", () => {
  const light = (/** @type {string} */ hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4)).reduce((n, c, i) => n + c * [0.2126, 0.7152, 0.0722][i], 0);
  const [a, b] = [light(TITLE_BADGE.color), light(TITLE_BADGE.background)].sort((x, y) => y - x);
  assert.ok((a + 0.05) / (b + 0.05) >= 4.5);
  assert.ok(Math.min(WEAR_BUTTON.width, WEAR_BUTTON.height) >= 44);
});
