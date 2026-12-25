// 実績画面（GD 239 章）: 並び順、まだのもののごほうびを明かさないこと、短い条件と効果、ON / OFF の保存。配置とキー操作はブラウザで確かめる。
import { afterEach, beforeEach, test } from "node:test";
import assert from "node:assert/strict";
import { departSlots, isPassive, stockLevel, withPerks } from "../src/core/achievements.js";
import { ACHIEVEMENTS, ACHIEVEMENT_STORE, ACHIEVEMENT_TEXT as T, GIFT_COLORS } from "../src/data/achievements.js";
import { dungeonById } from "../src/data/dungeons.js";
import { createAchievements, createAchievementStore } from "../src/input/achievements.js";
import { achievementGroups, passiveRows } from "../src/ui/achievements.js";
import { createAchievementView } from "../src/ui/achievement-view.js";
import { El, installDom, removeDom } from "./fake-dom.js";
import { fromAscii } from "./helpers.js";

beforeEach(installDom);
afterEach(removeDom);

const ALL = ACHIEVEMENTS.map((a) => a.id);
const none = { cleared: false, topAlly: false, topTeam: false, nushi: 0, fuse: 0, heroMax: false, allyMax: false };

/** 保存つきの実績画面。押すと保存して描き直す @param {readonly string[]} done */
function screen(done) {
  const data = new Map([[ACHIEVEMENT_STORE.key, JSON.stringify({ v: ACHIEVEMENT_STORE.version, data: { done } })]]);
  const storage = { getItem: (/** @type {string} */ key) => data.get(key) ?? null, setItem: (/** @type {string} */ key, /** @type {string} */ value) => data.set(key, value) };
  const open = () => createAchievements({ store: createAchievementStore(storage), records: none, enabled: true });
  const flow = open();
  const view = createAchievementView({ onToggle: (id) => { flow.toggle(id); draw(); }, onTitles() {}, select() {} });
  const draw = () => view.update({ done: flow.done(), off: flow.off(), titles: flow.titles() });
  draw();
  const root = /** @type {El} */ (/** @type {unknown} */ (view.element));
  return { view, flow, open, root, find: (/** @type {(el: El) => boolean} */ test) => root.all().filter(test) };
}
/** 折り返しの印を除いた文字 @param {El} el */
const textOf = (el) => el.textContent.replace(/[\u200b\u2060]/g, "").replaceAll("\u00a0", " ");
const headings = (/** @type {El} */ root) => root.all().filter((el) => /** @type {any} */ (el).className === "ach-heading ach-heading-name").map(textOf);

test("まだのものが先、達成済みがあとに、定義の順で並ぶ", () => {
  const done = ["bossMonsters1", "firstClear", "firstRecruit"]; // 達成した順は、並びに関係しない
  const groups = achievementGroups(done);
  assert.deepEqual(groups.map((g) => [g.done, g.title]), [[false, `あと ${ALL.length - 3} つ`], [true, "達成済み"]]);
  assert.deepEqual(groups[0].rows.map((r) => r.id), ALL.filter((id) => !done.includes(id)));
  assert.deepEqual(groups[1].rows.map((r) => r.id), ["firstRecruit", "firstClear", "bossMonsters1"]);
});

test("0 件と全部達成のときは、空の見出しを出さない。効果も称号もなければ 1 行だけ", () => {
  const empty = screen([]), full = screen(ALL);
  assert.deepEqual(headings(empty.root), [`あと ${ALL.length} つ`]);
  assert.deepEqual(headings(full.root), ["達成済み"]);
  assert.ok(textOf(empty.root).includes(T.noEffects));
  assert.ok(!textOf(empty.root).includes(T.passives));
  assert.ok(!textOf(full.root).includes(T.noEffects));
  assert.ok(textOf(screen(["firstRecruit"]).root).includes("見習いテイマー"), "称号だけのとき");
});

test("まだのもののごほうびは、行にも開いた全文にも出ない", () => {
  const all = new Map(achievementGroups(ALL)[0].rows.map((r) => [r.id, r]));
  const locked = achievementGroups([])[0].rows;
  assert.deepEqual(locked.map((r) => r.id), ALL);
  assert.equal(ALL.length, 33);
  for (const row of locked) {
    const a = ACHIEVEMENTS.find((x) => x.id === row.id), got = all.get(row.id);
    assert.ok(a && got?.gifts?.length && got.full.reward, row.id);
    const item = screen([]).find((el) => el.dataset.achievement === "locked" && el.all().some((e) => e.dataset.row === row.id))[0];
    assert.deepEqual([row.gifts, row.full], [null, { condition: T.condition(a.condition) }], row.id);
    assert.ok(textOf(item).includes(T.hidden));
    for (const secret of [...got.gifts.map((g) => g.text), got.full.reward, a.note]) assert.ok(!textOf(item).includes(secret), `${row.id}: ${secret}`);
  }
});

test("達成済みの行を開くと、説明・条件・ごほうびの全文（ダンジョンの説明も）が読める。もう一度押すと閉じる", () => {
  const { find } = screen(ALL);
  const row = find((el) => el.dataset.row === "firstClear")[0];
  const item = find((el) => el.dataset.achievement === "done" && el.children.includes(row))[0];
  const full = /** @type {any} */ (item.children[1]);
  const a = ACHIEVEMENTS.find((x) => x.id === "firstClear");
  assert.equal(full.hidden, true);
  row.click();
  assert.deepEqual([full.hidden, row.getAttribute("aria-expanded")], [false, "true"]);
  for (const text of [a?.note, a?.condition, dungeonById("hard").name, dungeonById("hard").note]) assert.ok(textOf(full).includes(text ?? "?"), text);
  row.click();
  assert.deepEqual([full.hidden, row.getAttribute("aria-expanded")], [true, "false"]);
});

test("すべての実績に短い条件があり、ごほうびは種類が文で分かる", () => {
  const words = { title: "称号「", passive: "パッシブ「", dungeon: "ダンジョン「", feature: "機能「", monster: "モンスター「" };
  for (const a of ACHIEVEMENTS) {
    assert.ok(a.brief && a.brief.length <= 20 && a.brief.length <= a.condition.length, `${a.id}: ${a.brief}`);
    for (const n of a.brief.match(/\d+/g) ?? []) assert.ok(a.condition.includes(n), `${a.id}: 全文にない数字 ${n}`);
    if (a.goal) assert.ok(a.brief.includes(String(a.goal)), a.id);
  }
  for (const { id, gifts } of achievementGroups(ALL)[0].rows) for (const g of gifts ?? []) assert.ok((g.text.includes(words[g.kind]) || g.text.startsWith("設定に「")) && GIFT_COLORS[g.kind], id);
  assert.equal(new Set(Object.values(GIFT_COLORS)).size, Object.keys(words).length, "種類ごとに色が違う");
});

test("すべてのパッシブに短い効果があり、数字は実際に効く値と同じ", () => {
  assert.deepEqual(ACHIEVEMENTS.filter((a) => a.passive).map((a) => a.id), ACHIEVEMENTS.filter(isPassive).map((a) => a.id));
  const state = fromAscii(["#####", "#@M.#", "#####"]);
  const rows = passiveRows(ALL);
  assert.ok(rows.every((r) => r.name && r.brief));
  const real = (/** @type {string} */ id) => {
    const s = withPerks(state, [id]);
    return /** @type {Record<string, string>} */ ({ topAlly: `${s.allies[0].mastery}倍`, topTeam: `${departSlots([id])}体`, fuseMaster: `+${s.fuseUp}`, fuseExpert: `+${s.fuseUp}`, allyMax: `Lv${stockLevel([id])}` })[id];
  };
  assert.deepEqual(rows.map((r) => [r.id, r.value]), rows.map((r) => [r.id, real(r.id)]));
  assert.deepEqual(passiveRows([]), []);
});

test("ON / OFF を押すと、その効果だけが変わって保存される。文字と状態も変わり、開いた行は残る", () => {
  const { find, open, flow } = screen(ALL);
  const row = find((el) => el.dataset.row === "topTeam")[0];
  row.click();
  const switches = () => find((el) => el.dataset.perk !== undefined);
  const states = () => switches().map((b) => [b.dataset.perk, b.getAttribute("aria-checked"), b.textContent]);
  const before = states();
  assert.deepEqual(before.map(([, on, text]) => [on, text]), Array(5).fill(["true", "ON"]));
  switches().find((b) => b.dataset.perk === "fuseMaster")?.click();
  assert.deepEqual(open().off(), ["fuseMaster"]);
  assert.deepEqual(states(), before.map((s) => (s[0] === "fuseMaster" ? [s[0], "false", "OFF"] : s)));
  assert.deepEqual(flow.done(), ALL);
  assert.equal(find((el) => el.dataset.row === "topTeam")[0].getAttribute("aria-expanded"), "true");
  switches().find((b) => b.dataset.perk === "fuseMaster")?.click();
  assert.deepEqual(open().off(), []);
});

test("最初は一覧のタブ。替えたタブは描き直しても残り、開き直すと最初に戻る", () => {
  const { find, view, root } = screen(["topAlly"]);
  const tab = (/** @type {string} */ id) => find((el) => el.dataset.achTab === id)[0];
  assert.equal(root.dataset.tab, "list");
  assert.equal(textOf(tab("list")), `実績一覧あと ${ALL.length - 1}`);
  tab("effects").click();
  find((el) => el.dataset.perk === "topAlly")[0].click();
  assert.equal(root.dataset.tab, "effects");
  view.reset();
  assert.equal(root.dataset.tab, "list");
  assert.equal(textOf(screen(ALL).find((el) => el.dataset.achTab === "list")[0]), "実績一覧");
});

test("冒険中は見るだけ: ON / OFF は押しても変わらず、称号の「変える」は出ない（GD 252 章）", () => {
  const { flow, find, view } = screen(ALL);
  const switches = () => find((el) => el.getAttribute("role") === "switch");
  const change = () => find((el) => el.dataset.achTitle !== undefined).length;
  assert.equal(change(), 1);
  view.update({ done: flow.done(), off: flow.off(), titles: flow.titles(), viewOnly: true });
  assert.equal(change(), 0);
  assert.ok(switches().length > 0);
  for (const b of switches()) b.click();
  assert.deepEqual(flow.off(), []);
});
